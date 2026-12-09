import { app, ipcMain, type IpcMainEvent } from 'electron';
import { IPC_CHANNELS } from '../ipc/channels';
import {
  VISUAL_REVIEW_END_DELAY_MS,
  VISUAL_REVIEW_INTERVAL_MS,
  VISUAL_REVIEW_START_DELAY_MS,
} from '../constants/visualReviewConfig';
import { getOverlayWindow, sendToOverlay } from '../window';
import { VISUAL_REVIEW_SCENARIOS } from './visualReviewScenarios';

let replayTimer: ReturnType<typeof setTimeout> | null = null;

function replayAt(index: number): void {
  if (index >= VISUAL_REVIEW_SCENARIOS.length) {
    console.log('[visualReview] 全ケースの再生が終わりました');
    replayTimer = setTimeout(() => app.quit(), VISUAL_REVIEW_END_DELAY_MS);
    return;
  }

  const scenario = VISUAL_REVIEW_SCENARIOS[index];
  console.log(
    `[visualReview] ${index + 1}/${VISUAL_REVIEW_SCENARIOS.length}: ${scenario.event.subcommand} / ${scenario.event.success ? '成功' : '失敗'} — ${scenario.label}`,
  );
  sendToOverlay(IPC_CHANNELS.GIT_COMMAND_EVENT, scenario.event);
  replayTimer = setTimeout(() => replayAt(index + 1), VISUAL_REVIEW_INTERVAL_MS);
}

function onRendererReady(event: IpcMainEvent): void {
  if (event.sender !== getOverlayWindow()?.webContents) return;
  ipcMain.removeListener(IPC_CHANNELS.VISUAL_REVIEW_READY, onRendererReady);
  console.log('[visualReview] 画面の準備ができました。コマンドを順番に再生します');
  replayTimer = setTimeout(() => replayAt(0), VISUAL_REVIEW_START_DELAY_MS);
}

/** React がイベント受信を始めてから、サンプルの Git イベントを順に再生する。 */
export function startVisualReview(): void {
  ipcMain.on(IPC_CHANNELS.VISUAL_REVIEW_READY, onRendererReady);
}

export function stopVisualReview(): void {
  ipcMain.removeListener(IPC_CHANNELS.VISUAL_REVIEW_READY, onRendererReady);
  if (replayTimer) clearTimeout(replayTimer);
  replayTimer = null;
}
