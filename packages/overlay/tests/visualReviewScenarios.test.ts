import { describe, expect, it } from 'vitest';
import type { GitSubcommand } from '@dgit/shared';
import { VISUAL_REVIEW_SCENARIOS } from '../src/main/services/visualReviewScenarios';

describe('目視レビューのシナリオ', () => {
  it('すべてのサブコマンドを成功ケースで一度ずつ再生し、push 失敗も含む', () => {
    const successSubcommands = VISUAL_REVIEW_SCENARIOS.filter(
      (scenario) => scenario.event.success,
    ).map((scenario) => scenario.event.subcommand);
    const expectedSubcommands: GitSubcommand[] = [
      'init',
      'add',
      'commit',
      'push',
      'pull',
      'merge',
      'checkout',
      'switch',
      'status',
      'pr',
      'other',
    ];

    expect(successSubcommands).toEqual(expectedSubcommands);
    expect(VISUAL_REVIEW_SCENARIOS.at(-1)?.event).toMatchObject({
      subcommand: 'push',
      success: false,
    });
  });

  it('レビュー用イベントに実リポジトリの push 対象を含めない', () => {
    for (const scenario of VISUAL_REVIEW_SCENARIOS) {
      expect(scenario.event.repositoryPath).toBeUndefined();
      expect(scenario.event.commitHash).toBeUndefined();
    }
  });
});
