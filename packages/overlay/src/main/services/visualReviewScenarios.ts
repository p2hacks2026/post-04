import type { GitCommandEvent, GitSubcommand } from '@dgit/shared';
import type { EffectName } from '../../renderer/effects/effectRegistry';

export type VisualReviewRequest = { effectName: EffectName } | { scenarioIndex: number } | null;

/** このオブジェクトの型により、新しい GitSubcommand を追加したときはレビュー例の追加も必須になる。 */
const SCENARIO_LABELS = {
  init: 'リポジトリ初期化',
  add: 'ステージング',
  commit: 'コミット',
  push: 'プッシュ成功',
  pull: 'プル',
  merge: 'マージ',
  checkout: 'チェックアウト',
  switch: 'ブランチ切替',
  status: '状態確認',
  pr: 'プルリクエスト作成',
  other: 'その他のコマンド',
} satisfies Record<GitSubcommand, string>;

export interface VisualReviewScenario {
  label: string;
  event: GitCommandEvent;
}

const SUBCOMMANDS = Object.keys(SCENARIO_LABELS) as GitSubcommand[];

export const VISUAL_REVIEW_SCENARIOS: readonly VisualReviewScenario[] = [
  ...SUBCOMMANDS.map((subcommand): VisualReviewScenario => ({
    label: SCENARIO_LABELS[subcommand],
    event: {
      subcommand,
      success: true,
      stats: {
        linesAdded: subcommand === 'push' ? 24 : subcommand === 'commit' ? 20 : 0,
        linesDeleted: subcommand === 'push' ? 8 : subcommand === 'commit' ? 3 : 0,
        filesChanged: subcommand === 'push' ? 3 : subcommand === 'commit' ? 2 : 0,
        branchName: 'visual-review',
        ...(subcommand === 'commit'
          ? { recentCommitCount: 3, commitMessage: 'review: sample commit' }
          : {}),
        ...(subcommand === 'push' ? { commitMessage: 'ログイン画面の入力チェックを追加' } : {}),
      },
      ...(subcommand === 'commit' ? { hasCreatedCommit: true } : {}),
    },
  })),
  {
    label: 'プッシュ失敗',
    event: {
      subcommand: 'push',
      success: false,
      stats: { linesAdded: 0, linesDeleted: 0, filesChanged: 0, branchName: 'visual-review' },
    },
  },
];
