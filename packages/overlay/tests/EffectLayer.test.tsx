// @vitest-environment jsdom
import assert from 'node:assert/strict';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  EFFECT_SOUND_FADE_OUT_MS,
  EFFECT_SOUND_MASTER_VOLUME,
  EFFECT_SOUNDS,
} from '../src/renderer/constants/effectSounds';
import EffectLayer from '../src/renderer/effects/EffectLayer';

const event = {
  subcommand: 'push' as const,
  success: true,
  stats: { linesAdded: 0, linesDeleted: 0, filesChanged: 0 },
};

describe('EffectLayer', () => {
  const firstPlay = { id: 1, name: 'ScreenFlash', event } as const;
  const originalScreenFlashSound = EFFECT_SOUNDS.ScreenFlash;
  const screenFlashSound = { src: EFFECT_SOUNDS.GlassShatter.src, volume: 1 };

  beforeEach(() => {
    EFFECT_SOUNDS.ScreenFlash = screenFlashSound;
    vi.useFakeTimers();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    EFFECT_SOUNDS.ScreenFlash = originalScreenFlashSound;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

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

  it('StrictMode と再描画でも、同じ演出の音を再生IDごとに1回だけ鳴らす', () => {
    const secondPlay = { ...firstPlay, id: 2 };
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    const { rerender } = render(
      <StrictMode>
        <EffectLayer activePlays={[firstPlay]} onFinish={vi.fn()} />
      </StrictMode>,
    );

    act(() => vi.runOnlyPendingTimers());
    expect(play).toHaveBeenCalledTimes(1);
    const firstAudio = play.mock.contexts[0];
    assert(firstAudio instanceof HTMLAudioElement);
    expect(firstAudio.src).toMatch(/\/GlassShatter\.wav(?:\?|$)/);
    expect(firstAudio.volume).toBeCloseTo(EFFECT_SOUND_MASTER_VOLUME * screenFlashSound.volume);

    rerender(
      <StrictMode>
        <EffectLayer activePlays={[firstPlay, secondPlay]} onFinish={vi.fn()} />
      </StrictMode>,
    );
    act(() => vi.runOnlyPendingTimers());
    expect(play).toHaveBeenCalledTimes(2);
    expect(play.mock.contexts[1]).not.toBe(firstAudio);

    rerender(
      <StrictMode>
        <EffectLayer activePlays={[secondPlay]} onFinish={vi.fn()} />
      </StrictMode>,
    );
    act(() => vi.runOnlyPendingTimers());
    expect(play).toHaveBeenCalledTimes(2);
    expect(pause.mock.contexts).toEqual([firstAudio]);
    expect(firstAudio.hasAttribute('src')).toBe(false);
  });

  it.each([{ muted: true }, { volume: 0 }])('消音設定 %o でも演出を描画する', (settings) => {
    EFFECT_SOUNDS.ScreenFlash = { ...screenFlashSound, ...settings };
    const { container } = render(<EffectLayer activePlays={[firstPlay]} onFinish={vi.fn()} />);

    act(() => vi.runOnlyPendingTimers());

    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(container.querySelector('.screen-flash')).not.toBeNull();
  });

  it('効果音を指定時間だけ遅らせ、待ち時間中に終了した分は取り消す', () => {
    EFFECT_SOUNDS.ScreenFlash = { ...screenFlashSound, delayMs: 100 };
    const { rerender } = render(
      <EffectLayer activePlays={[firstPlay, { ...firstPlay, id: 2 }]} onFinish={vi.fn()} />,
    );

    act(() => vi.advanceTimersByTime(99));
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();

    fireEvent.animationEnd(document.querySelectorAll('.screen-flash')[1]);
    rerender(<EffectLayer activePlays={[firstPlay]} onFinish={vi.fn()} />);
    act(() => vi.advanceTimersByTime(1));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
  });

  it('映像の終了後、対応する音だけを1秒かけてフェードアウトする', async () => {
    const secondPlay = { ...firstPlay, id: 2 };
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    const onFinish = vi.fn();
    const { container, rerender } = render(
      <EffectLayer activePlays={[firstPlay, secondPlay]} onFinish={onFinish} />,
    );
    await act(async () => vi.runOnlyPendingTimersAsync());
    const [firstAudio, secondAudio] = play.mock.contexts;
    assert(firstAudio instanceof HTMLAudioElement && secondAudio instanceof HTMLAudioElement);
    Object.defineProperty(firstAudio, 'paused', { value: false });
    Object.defineProperty(firstAudio, 'duration', { value: 5 });
    const originalVolume = firstAudio.volume;

    fireEvent.animationEnd(container.querySelectorAll('.screen-flash')[0]);
    expect(onFinish).toHaveBeenCalledExactlyOnceWith(firstPlay.id);
    rerender(<EffectLayer activePlays={[secondPlay]} onFinish={onFinish} />);
    expect(container.querySelectorAll('.screen-flash')).toHaveLength(1);
    expect(pause).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(EFFECT_SOUND_FADE_OUT_MS / 2));
    expect(firstAudio.volume).toBeCloseTo(originalVolume / 2);
    expect(secondAudio.volume).toBe(originalVolume);

    act(() => vi.advanceTimersByTime(EFFECT_SOUND_FADE_OUT_MS / 2));
    expect(firstAudio.volume).toBe(0);
    expect(firstAudio.hasAttribute('src')).toBe(false);
    expect(pause.mock.contexts).toEqual([firstAudio]);
  });

  it.each([
    { duration: 0.5, isInterrupted: false },
    { duration: 5, isInterrupted: true },
  ])('残り $duration 秒の音を終端またはレイヤーの破棄で停止する', async (settings) => {
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    const { container, rerender, unmount } = render(
      <EffectLayer activePlays={[firstPlay]} onFinish={vi.fn()} />,
    );
    await act(async () => vi.runOnlyPendingTimersAsync());
    const audio = play.mock.contexts[0];
    assert(audio instanceof HTMLAudioElement);
    Object.defineProperty(audio, 'paused', { value: false });
    Object.defineProperty(audio, 'duration', { value: settings.duration });

    fireEvent.animationEnd(container.querySelector('.screen-flash')!);
    rerender(<EffectLayer activePlays={[]} onFinish={vi.fn()} />);
    act(() => vi.advanceTimersByTime(250));
    expect(pause).not.toHaveBeenCalled();

    if (settings.isInterrupted) unmount();
    else act(() => vi.advanceTimersByTime(250));

    expect(pause.mock.contexts).toEqual([audio]);
    expect(audio.hasAttribute('src')).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('効果音が先に終了した場合は、映像の終了後にフェードを予約しない', async () => {
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    const { container } = render(<EffectLayer activePlays={[firstPlay]} onFinish={vi.fn()} />);
    await act(async () => vi.runOnlyPendingTimersAsync());
    const audio = play.mock.contexts[0];
    assert(audio instanceof HTMLAudioElement);

    fireEvent(audio, new Event('ended'));
    fireEvent.animationEnd(container.querySelector('.screen-flash')!);

    expect(audio.hasAttribute('src')).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('音の再生に失敗しても演出を終了できる', async () => {
    const error = new Error('効果音を読み込めない');
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(error);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onFinish = vi.fn();
    const { container } = render(<EffectLayer activePlays={[firstPlay]} onFinish={onFinish} />);

    await act(async () => vi.runOnlyPendingTimersAsync());
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ScreenFlash'), error);

    fireEvent.animationEnd(container.querySelector('.screen-flash')!);
    expect(onFinish).toHaveBeenCalledExactlyOnceWith(firstPlay.id);
  });
});
