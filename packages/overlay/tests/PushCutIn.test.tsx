// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import PushCutIn from '../src/renderer/effects/PushCutIn/PushCutIn';
import { PUSH_CUT_IN_DURATION_MS } from '../src/renderer/effects/PushCutIn/pushCutInConfig';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('ブランチとコミットの概要を表示し、表示時間後に1回だけ終了する', () => {
  vi.useFakeTimers();
  const onFinish = vi.fn();
  render(
    <PushCutIn
      event={{
        subcommand: 'push',
        success: true,
        commitHash: 'a1b2c3d4e5',
        stats: {
          branchName: 'visual-review',
          commitMessage: 'ログイン画面の入力チェックを追加\n詳細',
          filesChanged: 3,
          linesAdded: 1024,
          linesDeleted: 8,
        },
      }}
      onFinish={onFinish}
    />,
  );

  screen.getByText('visual-review');
  screen.getByText('ログイン画面の入力チェックを追加');
  screen.getByText('a1b2c3d4');
  screen.getByText('追加行');
  screen.getByText('+1,024');
  screen.getByText('削除行');
  screen.getByText('−8');
  screen.getByText('変更ファイル');
  screen.getByText('3');
  act(() => vi.advanceTimersByTime(PUSH_CUT_IN_DURATION_MS - 1));
  expect(onFinish).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(PUSH_CUT_IN_DURATION_MS));
  expect(onFinish).toHaveBeenCalledTimes(1);
});
