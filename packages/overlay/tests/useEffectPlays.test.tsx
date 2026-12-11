// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GitCommandEvent } from '@dgit/shared';
import { EFFECT_RULES } from '../src/renderer/constants/effectRules';
import { PUSH_LOGO_REPEAT_INTERVAL_MS } from '../src/renderer/effects/PushLogo/pushLogoConfig';
import { FLASH_REPEAT_INTERVAL_MS } from '../src/renderer/effects/ScreenFlash/flashConfig';
import { useEffectPlays } from '../src/renderer/hooks/useEffectPlays';

let deliverEvent: ((event: GitCommandEvent) => void) | undefined;

function Harness({ replaceOnEvent = false }: { replaceOnEvent?: boolean }) {
  const { activePlays, finishPlay, latestEvent, resetPlays } = useEffectPlays({ replaceOnEvent });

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

    const logos = screen.getAllByRole('button', { name: 'PushLogo' });
    expect(logos.map((logo) => logo.getAttribute('data-commit'))).toEqual([
      null,
      'test: overlay 側で引き継ぐ',
      null,
    ]);
  });

  it('push成功でプリセットの演出を追加する', () => {
    render(<Harness />);

    act(() => deliverEvent?.(pushEvent(true)));
    expect(screen.getAllByRole('button')).toHaveLength(1);

    act(() => vi.advanceTimersByTime(PUSH_LOGO_REPEAT_INTERVAL_MS));
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByTestId('latest-event').textContent).toBe('push');
  });

  it('push失敗では演出を追加せず、最後のイベントは更新する', () => {
    render(<Harness />);

    act(() => deliverEvent?.(pushEvent(false)));

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByTestId('latest-event').textContent).toBe('push');
  });

  it('終了通知で該当する演出だけを一覧から削除する', () => {
    render(<Harness />);
    act(() => deliverEvent?.(pushEvent(true)));

    fireEvent.click(screen.getByTestId('play-1'));

    expect(screen.queryByTestId('play-1')).toBeNull();
  });

  it('push成功は遅延再生を予約しない', () => {
    const { unmount } = render(<Harness />);
    act(() => deliverEvent?.(pushEvent(true)));
    expect(vi.getTimerCount()).toBe(0);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(deliverEvent).toBeUndefined();
  });

  it('手動レビューで次のコマンドを選ぶか停止すると、再生中の演出と遅延予約を消す', () => {
    EFFECT_RULES.push({
      description: 'レビュー用の繰り返し',
      when: (event) => event.subcommand === 'push' && event.success,
      effects: ['TRIPLE_FLASH'],
    });
    try {
      render(<Harness replaceOnEvent />);

      act(() => deliverEvent?.(pushEvent(true)));
      expect(screen.getByRole('button', { name: 'ScreenFlash' })).toBeTruthy();
      expect(vi.getTimerCount()).toBe(2);

      act(() => deliverEvent?.(pushEvent(false)));
      expect(vi.getTimerCount()).toBe(0);
      expect(screen.queryByRole('button', { name: 'ScreenFlash' })).toBeNull();

      act(() => deliverEvent?.(pushEvent(true)));
      fireEvent.click(screen.getByRole('button', { name: '停止' }));
      act(() => vi.advanceTimersByTime(FLASH_REPEAT_INTERVAL_MS * 3));
      expect(vi.getTimerCount()).toBe(0);
      expect(screen.queryByRole('button', { name: 'ScreenFlash' })).toBeNull();
    } finally {
      EFFECT_RULES.pop();
    }
  });
});
