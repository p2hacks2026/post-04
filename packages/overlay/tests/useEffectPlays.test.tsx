// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GitCommandEvent } from '@dgit/shared';
import { FLASH_REPEAT_INTERVAL_MS } from '../src/renderer/constants/flashConfig';
import { useEffectPlays } from '../src/renderer/hooks/useEffectPlays';

let deliverEvent: ((event: GitCommandEvent) => void) | undefined;

function Harness() {
  const { activePlays, finishPlay, latestEvent } = useEffectPlays();

  return (
    <div>
      <output data-testid="latest-event">{latestEvent?.subcommand ?? ''}</output>
      {activePlays.map((play) => (
        <button key={play.id} onClick={() => finishPlay(play.id)} data-testid={`play-${play.id}`}>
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
    notifyVisualReviewReady: vi.fn(),
    onVisualReviewEffect: vi.fn(() => () => {}),
    notifyVisualReviewEffectFinished: vi.fn(),
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe('useEffectPlays', () => {
  it('push成功でプリセット回数ぶん演出を順に追加する', () => {
    render(<Harness />);

    act(() => deliverEvent?.(pushEvent(true)));
    expect(screen.getAllByRole('button')).toHaveLength(1);

    act(() => vi.advanceTimersByTime(FLASH_REPEAT_INTERVAL_MS));
    expect(screen.getAllByRole('button')).toHaveLength(2);

    act(() => vi.advanceTimersByTime(FLASH_REPEAT_INTERVAL_MS));
    expect(screen.getAllByRole('button')).toHaveLength(3);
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

  it('アンマウント時に遅延再生タイマーとイベント購読を解除する', () => {
    const { unmount } = render(<Harness />);
    act(() => deliverEvent?.(pushEvent(true)));
    expect(vi.getTimerCount()).toBe(2);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(deliverEvent).toBeUndefined();
  });
});
