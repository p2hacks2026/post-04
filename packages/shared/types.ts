/** dgit が識別・演出対象とする操作（対象外はすべて 'other' に集約） */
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
  | 'pr'
  | 'other';

/** dgit が実行結果に付ける統計情報 */
export interface GitOperationStats {
  /** 作成されたコミットに含まれるコードファイルの追加行数．それ以外は 0・ */
  linesAdded: number;
  /** 作成されたコミットに含まれるコードファイルの削除行数．それ以外は 0． */
  linesDeleted: number;
  /** 作成されたコミットで変更されたコードファイル数．それ以外は 0．*/
  filesChanged: number;
  /** 現在のローカルブランチ名．ブランチ名を取得できない場合は省略． */
  branchName?: string;
  /** 作成されたコミットのメッセージ．取得できない場合は省略．*/
  commitMessage?: string;
  /** 直近 24 時間に，Git 設定のメールアドレスで作成したコミット数． */
  recentCommitCount?: number;
}

/** CLI → Electron へ送信するイベントデータ */
export interface GitCommandEvent {
  /** dgit が識別した操作。`dgit pr create` は `pr`、対象外は `other`．*/
  subcommand: GitSubcommand;
  /** 実行した git または gh の終了コードが 0 なら true。dry-run でも true になり得る．*/
  success: boolean;
  /** 操作に付随する統計とメタデータ．コミットを作らない場合，行数とファイル数は 0．*/
  stats: GitOperationStats;
  /** commit の前後で HEAD が変わったか．commit 以外では省略． */
  hasCreatedCommit?: boolean;
  /** コミットした Git リポジトリのルートディレクトリ。実際にコミットを作成した場合だけ設定する。 */
  repositoryPath?: string;
  /** 作成したコミットのハッシュ。ボタン押下前に別のコミットへ変わっていないか確認するために使う。 */
  commitHash?: string;
}
