import { describe, expect, it } from 'vitest';
import type { GitCommandEvent } from '@dgit/shared';
import { EFFECT_RULES } from '../src/renderer/constants/effectRules';

function matchedEffects(event: GitCommandEvent): string[] {
  return EFFECT_RULES.filter((rule) => rule.when(event)).flatMap((rule) => rule.effects ?? []);
}

describe('effectRules', () => {
  const stats = { linesAdded: 0, linesDeleted: 0, filesChanged: 0 };

  it('push 成功時に push 用演出を選ぶ', () => {
    expect(matchedEffects({ subcommand: 'push', success: true, stats })).toContain(
      'SINGLE_PUSH_LOGO',
    );
  });

  it('push 失敗時に push 用演出を選ばない', () => {
    expect(matchedEffects({ subcommand: 'push', success: false, stats })).not.toContain(
      'SINGLE_PUSH_LOGO',
    );
  });

  it('push 以外の成功時に push 用演出を選ばない', () => {
    expect(matchedEffects({ subcommand: 'commit', success: true, stats })).not.toContain(
      'SINGLE_PUSH_LOGO',
    );
  });
});
