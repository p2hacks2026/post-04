import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const overlayDirectory = join(repositoryRoot, 'packages', 'overlay');
const requireFromOverlay = createRequire(join(overlayDirectory, 'package.json'));
const args = process.argv.slice(2);

if (
  args.length !== 0 &&
  !(args.length === 1 && args[0] === '--all') &&
  !(args.length === 2 && args[0] === '--effect' && args[1] && !args[1].startsWith('-'))
) {
  console.error('使い方: npm run review:overlay -- [--all | --effect エフェクト名]');
  process.exit(1);
}

try {
  const electronPath = requireFromOverlay('electron');
  const electronEnvironment = { ...process.env, DGIT_VISUAL_REVIEW: '1' };
  delete electronEnvironment.DGIT_VISUAL_REVIEW_EFFECT;
  delete electronEnvironment.DGIT_VISUAL_REVIEW_ALL;
  if (args[0] === '--effect') electronEnvironment.DGIT_VISUAL_REVIEW_EFFECT = args[1];
  if (args[0] === '--all') electronEnvironment.DGIT_VISUAL_REVIEW_ALL = '1';
  // IDE 等が設定した値を引き継ぐと Electron が GUI ではなく Node として起動する。
  delete electronEnvironment.ELECTRON_RUN_AS_NODE;
  const electronProcess = spawn(electronPath, ['.'], {
    cwd: overlayDirectory,
    env: electronEnvironment,
    stdio: 'inherit',
  });

  electronProcess.on('error', (error) => {
    console.error('[visualReview] Electron を起動できません:', error);
    process.exitCode = 1;
  });
  electronProcess.on('close', (exitCode) => {
    process.exitCode = exitCode ?? 1;
  });
} catch (error) {
  console.error('[visualReview] Electron の場所を取得できません:', error);
  process.exitCode = 1;
}
