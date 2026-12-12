import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { app } from 'electron';
import { spawn } from 'node:child_process';
import type { PendingPush } from './physicalPush';

/** overlay の依存パッケージから CLI 本体の JavaScript ファイルを探す。 */
export function resolveDgitEntryPath(): string {
  if (app.isPackaged) return join(process.resourcesPath, 'cli', 'index.js');

  const overlayPackageJson = join(app.getAppPath(), 'package.json');
  const requireFromOverlay = createRequire(overlayPackageJson);
  const cliPackageJson = requireFromOverlay.resolve('@dgit/cli/package.json');

  return join(dirname(cliPackageJson), 'dist', 'index.js');
}

/** 保存したリポジトリで `dgit push origin <branch>` を起動する。 */
export function runDgitPush(push: PendingPush): void {
  try {
    const cliEntryPath = resolveDgitEntryPath();
    console.log(`[dgitRunner] CLI: ${cliEntryPath}`);

    // npm の Windows 用 .cmd を直接起動せず、Node.js に CLI ファイルを渡す。
    // shell を使わず引数を分け、cwd で対象リポジトリを指定する。
    const runtimeName = process.platform === 'win32' ? 'node.exe' : 'node';
    const node = app.isPackaged ? join(process.resourcesPath, 'cli', runtimeName) : 'node';
    const child = spawn(node, [cliEntryPath, 'push', 'origin', push.branchName], {
      cwd: push.repositoryPath,
      stdio: 'inherit',
    });

    child.on('error', (error) => {
      console.error('[dgitRunner] dgit を起動できません:', error);
    });
  } catch (error) {
    console.error('[dgitRunner] CLI の場所を取得できません:', error);
  }
}
