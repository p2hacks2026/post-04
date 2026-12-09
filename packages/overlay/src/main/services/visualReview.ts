import { app, ipcMain, type IpcMainEvent } from 'electron';
import { IPC_CHANNELS } from '../ipc/channels';
import {
  VISUAL_REVIEW_END_DELAY_MS,
  VISUAL_REVIEW_EFFECT_TIMEOUT_MS,
  VISUAL_REVIEW_INTERVAL_MS,
  VISUAL_REVIEW_START_DELAY_MS,
} from '../constants/visualReviewConfig';
import { getOverlayWindow, sendToOverlay } from '../window';
import { VISUAL_REVIEW_SCENARIOS } from './visualReviewScenarios';
import { EFFECT_REGISTRY } from '../../renderer/effects/effectRegistry';

let replayTimer: ReturnType<typeof setTimeout> | null = null;
let stopWaitingForEffect: (() => void) | null = null;

type ReviewCase = (typeof VISUAL_REVIEW_SCENARIOS)[number] | { effectName: string };

function playEffect(effectName: string, onFinish: () => void): void {
  const onEffectFinished = (event: IpcMainEvent) => {
    if (event.sender !== getOverlayWindow()?.webContents) return;
    stopWaitingForEffect?.();
    onFinish();
  };
  ipcMain.on(IPC_CHANNELS.VISUAL_REVIEW_EFFECT_FINISHED, onEffectFinished);
  const timeout = setTimeout(() => {
    console.error(`[visualReview] ${effectName} の再生完了を確認できませんでした`);
    stopWaitingForEffect?.();
    app.exit(1);
  }, VISUAL_REVIEW_EFFECT_TIMEOUT_MS);
  stopWaitingForEffect = () => {
    clearTimeout(timeout);
    ipcMain.removeListener(IPC_CHANNELS.VISUAL_REVIEW_EFFECT_FINISHED, onEffectFinished);
    stopWaitingForEffect = null;
  };
  sendToOverlay(IPC_CHANNELS.VISUAL_REVIEW_PLAY_EFFECT, effectName);
}

function replayAt(cases: readonly ReviewCase[], index: number): void {
  replayTimer = null;
  const reviewCase = cases[index];
  const position = `${index + 1}/${cases.length}`;
  const scheduleNext = () => {
    if (index + 1 === cases.length) {
      console.log('[visualReview] 全ケースの再生が終わりました');
      replayTimer = setTimeout(() => app.quit(), VISUAL_REVIEW_END_DELAY_MS);
    } else {
      replayTimer = setTimeout(() => replayAt(cases, index + 1), VISUAL_REVIEW_INTERVAL_MS);
    }
  };

  if ('effectName' in reviewCase) {
    console.log(`[visualReview] ${position}: 単体再生 / ${reviewCase.effectName}`);
    playEffect(reviewCase.effectName, scheduleNext);
    return;
  }

  const { event, label } = reviewCase;
  console.log(
    `[visualReview] ${position}: ${event.subcommand} / ${event.success ? '成功' : '失敗'} — ${label}`,
  );
  sendToOverlay(IPC_CHANNELS.GIT_COMMAND_EVENT, event);
  scheduleNext();
}

let onRendererReady: ((event: IpcMainEvent) => void) | null = null;

/** React の受信準備ができてから、指定されたレビューケースを再生する。 */
export function startVisualReview(): boolean {
  const selectedEffect = process.env.DGIT_VISUAL_REVIEW_EFFECT;
  const effectNames = Object.keys(EFFECT_REGISTRY);
  if (selectedEffect !== undefined && !effectNames.includes(selectedEffect)) {
    console.error(`[visualReview] 未登録のエフェクト: ${selectedEffect}`);
    console.error(`[visualReview] 指定できるエフェクト: ${effectNames.join(', ')}`);
    return false;
  }

  const cases: readonly ReviewCase[] =
    selectedEffect !== undefined
      ? [{ effectName: selectedEffect }]
      : process.env.DGIT_VISUAL_REVIEW_ALL === '1'
        ? [...VISUAL_REVIEW_SCENARIOS, ...effectNames.map((effectName) => ({ effectName }))]
        : VISUAL_REVIEW_SCENARIOS;

  const listener = (event: IpcMainEvent) => {
    if (event.sender !== getOverlayWindow()?.webContents) return;
    ipcMain.removeListener(IPC_CHANNELS.VISUAL_REVIEW_READY, listener);
    onRendererReady = null;
    console.log('[visualReview] 画面の準備ができました');
    replayTimer = setTimeout(() => replayAt(cases, 0), VISUAL_REVIEW_START_DELAY_MS);
  };
  onRendererReady = listener;
  ipcMain.on(IPC_CHANNELS.VISUAL_REVIEW_READY, listener);
  return true;
}

export function stopVisualReview(): void {
  if (onRendererReady) ipcMain.removeListener(IPC_CHANNELS.VISUAL_REVIEW_READY, onRendererReady);
  onRendererReady = null;
  stopWaitingForEffect?.();
  if (replayTimer) clearTimeout(replayTimer);
  replayTimer = null;
}
