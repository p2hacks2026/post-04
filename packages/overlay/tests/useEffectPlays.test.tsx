// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GitCommandEvent } from '@dgit/shared';
import { VISUAL_REVIEW_SCENARIOS } from '../src/main/services/visualReviewScenarios';
import { EFFECT_RULES } from '../src/renderer/constants/effectRules';
import { EFFECT_REGISTRY } from '../src/renderer/effects/effectRegistry';
import { FLASH_REPEAT_INTERVAL_MS } from '../src/renderer/effects/ScreenFlash/flashConfig';
import { useEffectPlays } from '../src/renderer/hooks/useEffectPlays';

let deliverEvent: ((event: GitCommandEvent) => void) | undefined;

function Harness({
  replaceOnEvent = false,
  onPlaybackIdle,
}: {
  replaceOnEvent?: boolean;
  onPlaybackIdle?: () => void;
}) {
  const { activePlays, finishPlay, latestEvent, resetPlays } = useEffectPlays({
    replaceOnEvent,
    onPlaybackIdle,
  });

  return (
    <div>
      <output data-testid="latest-event">{latestEvent?.subcommand ?? ''}</output>
      {replaceOnEvent && <button onClick={resetPlays}>停止</button>}
      {activePlays.map((play) => (
        <button
          key={play.id}
          onClick={() => finishPlay(play.id)}
          data-testid={`play-${play.id}`}
          data-commit={play.event.stats.commitMessage}
        >
          {play.name}
        </button>
      ))}
    </div>
  );
}

function pushEvent(success: boolean): GitCommandEvent {
  return {
    subcommand: 'push',
    success,
    stats: { linesAdded: 0, linesDeleted: 0, filesChanged: 0 },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
  deliverEvent = undefined;
  window.overlayApi = {
    onGitCommand: (callback) => {
      deliverEvent = callback;
      return () => {
        deliverEvent = undefined;
      };
    },
    captureScreen: vi.fn(async () => null),
    notifyVisualReviewReady: vi.fn(),
    onVisualReviewEffect: vi.fn(() => () => {}),
    notifyVisualReviewEffectFinished: vi.fn(),
    previewVisualReview: vi.fn(async () => {}),
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('useEffectPlays', () => {
  it('同じブランチの成功 push に直前の成功 commit の情報を一度引き継ぐ', () => {
    render(<Harness />);
    const event = pushEvent(true);
    const push = { ...event, stats: { ...event.stats, branchName: 'main' } };
    act(() =>
      deliverEvent?.({
        ...push,
        subcommand: 'commit',
        hasCreatedCommit: true,
        stats: { ...push.stats, commitMessage: 'test: overlay 側で引き継ぐ' },
      }),
    );
    act(() => deliverEvent?.({ ...push, stats: { ...push.stats, branchName: 'other' } }));
    act(() => deliverEvent?.(push));
    act(() => deliverEvent?.(push));

    for (const name of ['PushLogo', 'EdgeGlow']) {
      for (const play of screen.getAllByRole('button', { name })) fireEvent.click(play);
    }
    const cutIns = screen.getAllByRole('button', { name: 'PushCutIn' });
    expect(cutIns.map((cutIn) => cutIn.getAttribute('data-commit'))).toEqual([
      null,
      'test: overlay 側で引き継ぐ',
      null,
    ]);
  });

  it('push は PushLogo と EdgeGlow の両方が終了してから PushCutIn を再生する', () => {
    const onPlaybackIdle = vi.fn();
    render(<Harness onPlaybackIdle={onPlaybackIdle} />);

    act(() => deliverEvent?.(pushEvent(true)));
    expect(screen.getAllByRole('button')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'EdgeGlow' }));
    expect(screen.queryByRole('button', { name: 'PushCutIn' })).toBeNull();
    expect(onPlaybackIdle).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'PushLogo' }));
    expect(screen.getAllByRole('button')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'PushCutIn' }));
    expect(onPlaybackIdle).toHaveBeenCalledOnce();
    expect(screen.getByTestId('latest-event').textContent).toBe('push');
  });

  it('switch は BranchSwitch と MovingSpotlight の両方が終了してから抽選する', () => {
    render(<Harness />);
    const event: GitCommandEvent = { ...pushEvent(true), subcommand: 'switch' };

    act(() => deliverEvent?.(event));
    expect(screen.getAllByRole('button')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'BranchSwitch' }));
    expect(Math.random).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'MovingSpotlight' }));
    expect(Math.random).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'ScreenFlash' })).toBeTruthy();
  });

  it.each(
    VISUAL_REVIEW_SCENARIOS.filter(({ event }) => event.success).map(
      ({ event }) => event.subcommand,
    ),
  )('%s の失敗では演出や抽選を開始しない', (subcommand) => {
    const onPlaybackIdle = vi.fn();
    render(<Harness onPlaybackIdle={onPlaybackIdle} />);

    act(() => deliverEvent?.({ ...pushEvent(false), subcommand }));

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByTestId('latest-event').textContent).toBe(subcommand);
    expect(Math.random).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    expect(onPlaybackIdle).toHaveBeenCalledOnce();
  });

  it('merge は固定演出と追加演出がすべて終わってから次へ進む', () => {
    const onPlaybackIdle = vi.fn();
    render(<Harness onPlaybackIdle={onPlaybackIdle} />);
    act(() => deliverEvent?.({ ...pushEvent(true), subcommand: 'merge' }));
    expect(screen.getAllByRole('button')).toHaveLength(3);
    expect(onPlaybackIdle).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'MagicCircle' }));
    fireEvent.click(screen.getByRole('button', { name: 'Meteors' }));
    expect(screen.queryByRole('button', { name: 'LightRaysStairs' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'ScreenFlash' }));
    fireEvent.click(screen.getByRole('button', { name: 'LightRaysStairs' }));
    expect(onPlaybackIdle).toHaveBeenCalledOnce();
  });

  it('同じコマンドでも、結果を受け取るたびに候補を1つだけ選ぶ', () => {
    render(<Harness />);
    const event: GitCommandEvent = { ...pushEvent(true), subcommand: 'pull' };

    act(() => deliverEvent?.(event));
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'ScreenFlash',
      'Meteors',
    ]);
    for (const play of screen.getAllByRole('button')) fireEvent.click(play);
    expect(screen.queryAllByRole('button')).toHaveLength(0);

    vi.mocked(Math.random).mockReturnValueOnce(0.99);
    act(() => deliverEvent?.(event));
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'ScreenFlash',
      'MovingSpotlight',
    ]);
  });

  it('status 成功時は EdgeGlow と StarryMeteors に1種類を重ねる', () => {
    render(<Harness />);
    act(() => deliverEvent?.({ ...pushEvent(true), subcommand: 'status' }));
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'ScreenFlash',
      'EdgeGlow',
      'StarryMeteors',
    ]);
  });

  it('other は除外対象を含まない異なる3種類を同時に再生する', () => {
    render(<Harness replaceOnEvent />);
    const sampled = new Set<string | null>();
    const excluded = new Set([
      'Blackout',
      'CrtOff',
      'CrtOffPop',
      'BranchSwitch',
      'PushLogo',
      'PushCutIn',
      'LedTicker',
    ]);
    const candidates = Object.keys(EFFECT_REGISTRY).filter((name) => !excluded.has(name));
    const candidateCount = candidates.length;
    for (let index = 0; index < candidateCount; index += 1) {
      vi.mocked(Math.random).mockReturnValue((index + 0.5) / candidateCount);
      act(() => deliverEvent?.({ ...pushEvent(true), subcommand: 'other' }));
      const effects = screen.getAllByTestId(/^play-/).map((button) => button.textContent);
      expect(effects).toHaveLength(3);
      expect(new Set(effects).size).toBe(3);
      effects.forEach((name) => sampled.add(name));
    }
    expect(sampled).toEqual(new Set(candidates));
  });

  it.each([
    ['init', ['WaterRipple', 'LightRaysStairs']],
    ['pr', ['SideCannon', 'MovingSpotlight', 'LightRays']],
    ['commit', ['LedTicker']],
  ] as const)('%s は指定された演出だけを同時再生する', (subcommand, effects) => {
    render(<Harness />);
    act(() => deliverEvent?.({ ...pushEvent(true), subcommand }));
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(effects);
    expect(Math.random).not.toHaveBeenCalled();
  });

  it('checkout 成功時は CrtOff が終了してから1種類を抽選する', () => {
    render(<Harness />);
    act(() => deliverEvent?.({ ...pushEvent(true), subcommand: 'checkout' }));
    expect(screen.getAllByRole('button')).toEqual([screen.getByRole('button', { name: 'CrtOff' })]);
    expect(Math.random).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'CrtOff' }));
    expect(screen.getAllByRole('button')).toEqual([
      screen.getByRole('button', { name: 'ScreenFlash' }),
    ]);
  });

  describe('遅延再生がある場合', () => {
    const commit: GitCommandEvent = { ...pushEvent(true), subcommand: 'commit' };

    beforeEach(() => {
      EFFECT_RULES.push({
        description: 'レビュー用の繰り返し',
        when: (event) => event.subcommand === 'commit' && event.success,
        effects: ['TRIPLE_FLASH'],
      });
    });
    afterEach(() => {
      EFFECT_RULES.pop();
    });

    it('再生中の演出がなくても、予約が残っている間は完了通知しない', () => {
      const onPlaybackIdle = vi.fn();
      render(<Harness onPlaybackIdle={onPlaybackIdle} />);
      act(() => deliverEvent?.(commit));

      for (const play of screen.getAllByRole('button')) fireEvent.click(play);
      expect(screen.queryAllByRole('button')).toHaveLength(0);
      expect(onPlaybackIdle).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(FLASH_REPEAT_INTERVAL_MS));
      fireEvent.click(screen.getByRole('button', { name: 'ScreenFlash' }));
      expect(onPlaybackIdle).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(FLASH_REPEAT_INTERVAL_MS));
      fireEvent.click(screen.getByRole('button', { name: 'ScreenFlash' }));
      expect(onPlaybackIdle).toHaveBeenCalledOnce();
    });

    it('アンマウント時に再生予約を解除する', () => {
      const { unmount } = render(<Harness />);
      act(() => deliverEvent?.(commit));
      expect(vi.getTimerCount()).toBe(2);

      unmount();
      expect(vi.getTimerCount()).toBe(0);
      expect(deliverEvent).toBeUndefined();
    });

    it('手動レビューで次のコマンドを選ぶか停止すると、再生中の演出と遅延予約を消す', () => {
      render(<Harness replaceOnEvent />);

      act(() => deliverEvent?.(commit));
      expect(screen.getByRole('button', { name: 'ScreenFlash' })).toBeTruthy();
      expect(vi.getTimerCount()).toBe(2);

      act(() => deliverEvent?.({ ...commit, success: false }));
      expect(vi.getTimerCount()).toBe(0);
      expect(screen.queryByRole('button', { name: 'ScreenFlash' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'LedTicker' })).toBeNull();

      act(() => deliverEvent?.(commit));
      fireEvent.click(screen.getByRole('button', { name: '停止' }));
      act(() => vi.advanceTimersByTime(FLASH_REPEAT_INTERVAL_MS * 3));
      expect(vi.getTimerCount()).toBe(0);
      expect(screen.queryByRole('button', { name: 'ScreenFlash' })).toBeNull();
    });
  });
});
