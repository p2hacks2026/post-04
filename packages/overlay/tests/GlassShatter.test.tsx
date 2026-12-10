// @vitest-environment jsdom
import assert from 'node:assert/strict';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import GlassShatter from '../src/renderer/effects/GlassShatter/GlassShatter';
import { SHATTER_DURATION_MS } from '../src/renderer/effects/GlassShatter/shatterConfig';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('最初のフレーム時刻が開始時刻より古くても描画し、終了を1回通知する', () => {
  const event = {
    subcommand: 'push' as const,
    success: true,
    stats: { linesAdded: 0, linesDeleted: 0, filesChanged: 0 },
  };
  const onFinish = vi.fn();
  const createRadialGradient = vi.fn(
    (...args: Parameters<CanvasRenderingContext2D['createRadialGradient']>) => {
      if (args[5] < 0) throw new DOMException('Negative gradient radius', 'IndexSizeError');
      return { addColorStop: vi.fn() };
    },
  );
  const context = {
    createRadialGradient,
    scale: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    clip: vi.fn(),
    restore: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo() {}
      lineTo() {}
    },
  );
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const requestFrame = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  const startTime = 1000;
  const clock = vi.spyOn(performance, 'now').mockReturnValue(startTime);

  render(<GlassShatter event={event} onFinish={onFinish} />);

  const firstFrame = requestFrame.mock.lastCall?.[0];
  assert(firstFrame);
  firstFrame(startTime - 80);
  expect(createRadialGradient.mock.lastCall?.[5]).toBeGreaterThan(0);
  expect(onFinish).not.toHaveBeenCalled();

  const lastFrame = requestFrame.mock.lastCall?.[0];
  assert(lastFrame);
  clock.mockReturnValue(startTime + SHATTER_DURATION_MS);
  lastFrame(startTime + SHATTER_DURATION_MS);

  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(requestFrame).toHaveBeenCalledTimes(2);
});
