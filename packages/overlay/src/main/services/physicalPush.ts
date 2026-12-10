import { execFileSync } from 'node:child_process';
/** 物理ボタンで push する対象 */
export interface PendingPush {
  repositoryPath: string;
  branchName: string;
  commitHash: string;
}

// overlay が起動している間だけ保持する。新しいコミットが来たら最新の対象に置き換わる。
let pendingPush: PendingPush | null = null;

export function setPendingPush(push: PendingPush): void {
  pendingPush = push;
}

export function takePendingPush(): PendingPush | null {
  // 取り出しと同時に空にし、同じ待機状態のボタン押下を1回だけ有効にする。
  const push = pendingPush;
  pendingPush = null;
  return push;
}
/** ボタンを押すまでにブランチや HEAD が変わっていないか確認する。 */
export function isPushTargetCurrent(push: PendingPush): boolean {
  try {
    const branchName = execFileSync('git', ['branch', '--show-current'], {
      cwd: push.repositoryPath,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();

    const commitHash = execFileSync('git', ['rev-parse', '--verify', 'HEAD'], {
      cwd: push.repositoryPath,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();

    return branchName === push.branchName && commitHash === push.commitHash;
  } catch {
    // ディレクトリや Git の情報を取得できない場合は push を許可しない。
    return false;
  }
}
