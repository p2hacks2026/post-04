import { describe, expect, it } from 'vitest';
import type { GitCommandEvent } from '@dgit/shared';
import { EFFECT_RULES } from '../src/renderer/constants/effectRules';

function matchedEffects(event: GitCommandEvent): string[] {
  return EFFECT_RULES.filter((rule) => rule.when(event)).flatMap((rule) =>
    ('variants' in rule ? rule.variants : [rule]).flatMap((playback) =>
      ('sequence' in playback ? playback.sequence : [playback]).flatMap((group) =>
        'randomDraw' in group ? [] : (group.effects ?? group.steps.flatMap((step) => step.effects)),
      ),
    ),
  );
}

describe('effectRules', () => {
  const stats = { linesAdded: 0, linesDeleted: 0, filesChanged: 0 };

  it('push 成功時に指定されたプリセットだけを使う', () => {
    expect(matchedEffects({ subcommand: 'push', success: true, stats })).toEqual([
      'SINGLE_PUSH_LOGO',
      'SINGLE_EDGE_GLOW',
      'SINGLE_PUSH_CUT_IN',
    ]);
  });

  it('push 失敗時に push 用演出を選ばない', () => {
    expect(matchedEffects({ subcommand: 'push', success: false, stats })).toEqual([]);
  });

  it('push 以外の成功時に push 用演出を選ばない', () => {
    expect(matchedEffects({ subcommand: 'commit', success: true, stats })).not.toContain(
      'SINGLE_PUSH_LOGO',
    );
  });
});
