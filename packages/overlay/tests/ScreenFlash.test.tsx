// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FLASH_COLOR,
  FLASH_DURATION_MS,
  FLASH_MAX_OPACITY,
} from '../src/renderer/effects/ScreenFlash/flashConfig';
import ScreenFlash from '../src/renderer/effects/ScreenFlash/ScreenFlash';

const event = {
  subcommand: 'push' as const,
  success: true,
  stats: { linesAdded: 0, linesDeleted: 0, filesChanged: 0 },
};

afterEach(cleanup);

describe('ScreenFlash', () => {
  it('設定した色、再生時間、最大不透明度を描画に反映する', () => {
    const { container } = render(<ScreenFlash event={event} onFinish={vi.fn()} />);
    const flash = container.querySelector<HTMLElement>('.screen-flash')!;
    const referenceStyle = document.createElement('div').style;
    referenceStyle.backgroundColor = FLASH_COLOR;

    expect(flash.style.backgroundColor).toBe(referenceStyle.backgroundColor);
    expect(flash.style.animationDuration).toBe(`${FLASH_DURATION_MS}ms`);
    expect(flash.style.getPropertyValue('--flash-max-opacity')).toBe(String(FLASH_MAX_OPACITY));
  });

  it('アニメーションが終了したときに完了を1回通知する', () => {
    const onFinish = vi.fn();
    const { container } = render(<ScreenFlash event={event} onFinish={onFinish} />);
    const flash = container.querySelector('.screen-flash')!;

    expect(onFinish).not.toHaveBeenCalled();
    fireEvent.animationEnd(flash);
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
