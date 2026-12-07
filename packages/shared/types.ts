/** dgit が検知・演出対象とする Git サブコマンド（対象外はすべて 'other' に集約） */
export type GitSubcommand =
  | 'init'
  | 'add'
  | 'commit'
  | 'push'
  | 'pull'
  | 'merge'
  | 'checkout'
  | 'switch'
  | 'status'
  | 'other';

/** Git 操作から取得した統計情報 */
export interface GitOperationStats {
  linesAdded: number;
  linesDeleted: number;
  filesChanged: number;
  branchName?: string;
  commitMessage?: string;
}

/** CLI → Electron へ送信するイベントデータ */
export interface GitCommandEvent {
  subcommand: GitSubcommand;
  success: boolean;
  stats: GitOperationStats;
}
