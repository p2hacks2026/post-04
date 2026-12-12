// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { VISUAL_REVIEW_SCENARIOS } from '../src/main/services/visualReviewScenarios';
import VisualReviewControls from '../src/renderer/VisualReviewControls';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('選んだエフェクトとコマンドを送信し、停止を要求できる', async () => {
  const previewVisualReview = vi.fn(async () => {});
  vi.stubGlobal('overlayApi', { previewVisualReview });
  render(<VisualReviewControls />);

  fireEvent.change(screen.getByLabelText('エフェクト'), { target: { value: 'GlassShatter' } });
  fireEvent.click(screen.getByRole('button', { name: 'エフェクトを再生' }));
  await screen.findByText('GlassShatter の再生を送信しました');
  expect(previewVisualReview).toHaveBeenLastCalledWith({ effectName: 'GlassShatter' });

  const pushFailure = VISUAL_REVIEW_SCENARIOS.findIndex(
    ({ event }) => event.subcommand === 'push' && !event.success,
  );
  fireEvent.change(screen.getByLabelText('Git コマンドのサンプル'), {
    target: { value: String(pushFailure) },
  });
  fireEvent.click(screen.getByRole('button', { name: 'コマンドを再生' }));
  await screen.findByText('push / 失敗（演出未設定）');
  expect(previewVisualReview).toHaveBeenLastCalledWith({ scenarioIndex: pushFailure });

  fireEvent.click(screen.getByRole('button', { name: '停止' }));
  await screen.findByText('再生を停止しました');
  expect(previewVisualReview).toHaveBeenLastCalledWith(null);
});
