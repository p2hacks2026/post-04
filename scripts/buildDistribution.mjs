import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, copyFile, cp, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Arch, build, Platform } from 'electron-builder';

const root = fileURLToPath(new URL('..', import.meta.url));
const overlay = join(root, 'packages', 'overlay');
const installer = join(overlay, 'installer');
const dist = join(overlay, 'dist');
const cliPackage = join(root, 'packages', 'cli');
const requireFromCli = createRequire(join(cliPackage, 'package.json'));
const requireFromOverlay = createRequire(join(overlay, 'package.json'));
const target = process.argv[2];
const isWindows = target === 'win';
const isMac = target === 'mac';
const isLinux = target === 'linux';

if (
  !(isWindows && process.platform === 'win32' && process.arch === 'x64') &&
  !(isMac && process.platform === 'darwin' && ['arm64', 'x64'].includes(process.arch)) &&
  !(isLinux && process.platform === 'linux' && process.arch === 'x64')
) {
  throw new Error(
    'Use npm run dist:win on Windows x64, npm run dist:mac on macOS, or npm run dist:linux on Linux x64 with native Node.js.',
  );
}

const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error(`Start this build through npm run dist:${target}.`);
execFileSync(process.execPath, [npmCli, 'run', 'build:overlay'], { cwd: root, stdio: 'inherit' });

const cli = join(dist, 'resources', 'cli');
const bin = join(dist, 'resources', 'bin');
await mkdir(cli, { recursive: true });
await mkdir(bin, { recursive: true });
await cp(join(cliPackage, 'dist'), cli, { recursive: true });
await writeFile(join(cli, 'package.json'), '{"type":"module"}\n');
const wsPackageDir = dirname(requireFromCli.resolve('ws/package.json'));

// Use the native build runner's Node.js, with its accompanying license.
const nodeDirectory = dirname(process.execPath);
const nodeLicense = join(isWindows ? nodeDirectory : dirname(nodeDirectory), 'LICENSE');
if (!existsSync(nodeLicense)) {
  throw new Error(
    `Node.js LICENSE not found at ${nodeLicense}. Use the official Node.js distribution.`,
  );
}
await copyFile(nodeLicense, join(cli, 'LICENSE.node.txt'));
const nodeBinary = join(cli, isWindows ? 'node.exe' : 'node');
await copyFile(process.execPath, nodeBinary);

const command = isWindows ? 'dgit.cmd' : 'dgit';
await copyFile(join(installer, command), join(bin, command));
const pkgScripts = join(dist, 'pkg-scripts');
if (isMac) {
  await mkdir(pkgScripts, { recursive: true });
  await copyFile(join(installer, 'postinstall'), join(pkgScripts, 'postinstall'));
  await chmod(join(pkgScripts, 'postinstall'), 0o755);
}
if (!isWindows) {
  await chmod(join(bin, command), 0o755);
  await chmod(nodeBinary, 0o755);
}

// Reuse the Electron version installed by the locked workspace dependencies.
requireFromOverlay('electron');
const electronPackage = requireFromOverlay('electron/package.json');
const electronDist = join(dirname(requireFromOverlay.resolve('electron/package.json')), 'dist');
const platform = isWindows ? Platform.WINDOWS : isMac ? Platform.MAC : Platform.LINUX;
const packageTarget = isWindows ? 'nsis' : isMac ? 'pkg' : 'tar.gz';
const arch = process.arch === 'arm64' ? Arch.arm64 : Arch.x64;
const macSigningProvided = process.env.CSC_LINK || process.env.CSC_NAME;

await build({
  projectDir: overlay,
  targets: platform.createTarget(packageTarget, arch),
  publish: 'never',
  config: {
    appId: 'jp.p2hacks.post04.dgit',
    productName: 'dgit Overlay',
    electronVersion: electronPackage.version,
    electronDist,
    directories: { output: 'dist/release', buildResources: 'installer' },
    files: ['out/**'],
    asarUnpack: ['**/*.node'],
    // serialport ships prebuilt Node-API bindings for the supported targets.
    npmRebuild: false,
    extraResources: [
      { from: 'dist/resources/cli', to: 'cli', filter: ['**/*', '!node_modules/**'] },
      { from: wsPackageDir, to: 'cli/node_modules/ws' },
      { from: 'dist/resources/bin', to: 'bin' },
      { from: 'src/renderer/fonts', to: 'licenses/fonts', filter: ['*.txt'] },
      ...(isLinux ? [{ from: 'installer/icon.png', to: 'icon.png' }] : []),
    ],
    artifactName: 'dgit-overlay-${version}-${os}-${arch}.${ext}',
    afterPack: ({ appOutDir, packager }) => {
      const resources = isMac
        ? join(appOutDir, `${packager.appInfo.productFilename}.app`, 'Contents', 'Resources')
        : join(appOutDir, 'resources');
      const packagedCli = join(resources, 'cli');
      // Resolve ws from the shipped CLI, outside Electron's ASAR and the source workspace.
      const checkWs = `
        import { createRequire } from 'node:module';
        const [entry, expected] = process.argv.slice(1);
        const resolved = createRequire(entry).resolve('ws');
        if (resolved !== expected) throw new Error('Unexpected ws path: ' + resolved);
        await import('ws');
      `;
      execFileSync(
        join(packagedCli, isWindows ? 'node.exe' : 'node'),
        [
          '--input-type=module',
          '-e',
          checkWs,
          join(packagedCli, 'index.js'),
          join(packagedCli, 'node_modules', 'ws', 'index.js'),
        ],
        { cwd: packagedCli, stdio: 'inherit' },
      );
    },
    nsis: {
      oneClick: true,
      perMachine: false,
      include: join(installer, 'installer.nsh'),
      shortcutName: 'dgit Overlay',
    },
    linux: { executableName: 'dgit-overlay' },
    mac: macSigningProvided ? {} : { identity: '-', hardenedRuntime: false },
    pkg: {
      installLocation: '/Applications',
      isRelocatable: false,
      allowAnywhere: false,
      allowCurrentUserHome: false,
      scripts: pkgScripts,
      mustClose: ['jp.p2hacks.post04.dgit'],
    },
  },
});
