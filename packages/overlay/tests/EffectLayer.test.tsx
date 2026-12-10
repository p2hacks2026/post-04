// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import EffectLayer from '../src/renderer/effects/EffectLayer';

const event = {
  subcommand: 'push' as const,
  success: true,
  stats: { linesAdded: 0, linesDeleted: 0, filesChanged: 0 },
};

describe('EffectLayer', () => {
  it('再生中のフラッシュを描画し、アニメーション終了を親へ通知する', () => {
    const onFinish = vi.fn();
    render(
      <EffectLayer
        activePlays={[
          { id: 1, name: 'ScreenFlash', event },
          { id: 2, name: 'ScreenFlash', event },
        ]}
        onFinish={onFinish}
      />,
    );
    const flashes = document.querySelectorAll('.screen-flash');

    expect(flashes).toHaveLength(2);
    fireEvent.animationEnd(flashes[0]);

    expect(onFinish).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('再生対象がない場合は何も描画しない', () => {
    const { container } = render(<EffectLayer activePlays={[]} onFinish={vi.fn()} />);

    expect(container.childElementCount).toBe(0);
  });
});
