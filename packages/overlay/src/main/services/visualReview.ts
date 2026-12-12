import { app, BrowserWindow, ipcMain, type IpcMainEvent } from 'electron';
import { join } from 'node:path';
import { IPC_CHANNELS } from '../ipc/channels';
import {
  VISUAL_REVIEW_COMMAND_TIMEOUT_MS,
  VISUAL_REVIEW_END_DELAY_MS,
  VISUAL_REVIEW_EFFECT_TIMEOUT_MS,
  VISUAL_REVIEW_INTERVAL_MS,
  VISUAL_REVIEW_START_DELAY_MS,
  isVisualReviewGui,
} from '../constants/visualReviewConfig';
import { getOverlayWindow, loadOverlayRenderer, sendToOverlay } from '../window';
import { VISUAL_REVIEW_SCENARIOS } from './visualReviewScenarios';
import { EFFECT_REGISTRY } from '../../renderer/effects/effectRegistry';

let replayTimer: ReturnType<typeof setTimeout> | null = null;
let stopWaitingForEffect: (() => void) | null = null;
let controlsWindow: BrowserWindow | null = null;

type ReviewCase = (typeof VISUAL_REVIEW_SCENARIOS)[number] | { effectName: string };

function waitForPlayback(label: string, timeoutMs: number, onFinish: () => void): void {
  const onEffectFinished = (event: IpcMainEvent) => {
    if (event.sender !== getOverlayWindow()?.webContents) return;
    stopWaitingForEffect?.();
    onFinish();
  };
  ipcMain.on(IPC_CHANNELS.VISUAL_REVIEW_EFFECT_FINISHED, onEffectFinished);
  const timeout = setTimeout(() => {
    console.error(`[visualReview] ${label} の再生完了を確認できませんでした`);
    stopWaitingForEffect?.();
    app.exit(1);
  }, timeoutMs);
  stopWaitingForEffect = () => {
    clearTimeout(timeout);
    ipcMain.removeListener(IPC_CHANNELS.VISUAL_REVIEW_EFFECT_FINISHED, onEffectFinished);
    stopWaitingForEffect = null;
  };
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
    waitForPlayback(reviewCase.effectName, VISUAL_REVIEW_EFFECT_TIMEOUT_MS, scheduleNext);
    sendToOverlay(IPC_CHANNELS.VISUAL_REVIEW_PLAY_EFFECT, reviewCase.effectName);
    return;
  }

  const { event, label } = reviewCase;
  console.log(
    `[visualReview] ${position}: ${event.subcommand} / ${event.success ? '成功' : '失敗'} — ${label}`,
  );
  waitForPlayback(label, VISUAL_REVIEW_COMMAND_TIMEOUT_MS, scheduleNext);
  sendToOverlay(IPC_CHANNELS.GIT_COMMAND_EVENT, event);
}

let onRendererReady: ((event: IpcMainEvent) => void) | null = null;

function openReviewControls(): void {
  const window = new BrowserWindow({
    width: 420,
    height: 345,
    minWidth: 320,
    minHeight: 300,
    title: '演出レビュー',
    backgroundColor: '#101823',
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  controlsWindow = window;
  window.once('ready-to-show', () => window.show());
  window.on('closed', () => {
    controlsWindow = null;
    app.quit();
  });
  loadOverlayRenderer(window, { visualReviewControls: '1' });
}

function preview(request: unknown): void {
  if (request === null) {
    sendToOverlay(IPC_CHANNELS.VISUAL_REVIEW_PLAY_EFFECT, null);
    return;
  }
  if (typeof request === 'object' && request !== null) {
    if (
      'effectName' in request &&
      typeof request.effectName === 'string' &&
      Object.hasOwn(EFFECT_REGISTRY, request.effectName)
    ) {
      sendToOverlay(IPC_CHANNELS.VISUAL_REVIEW_PLAY_EFFECT, request.effectName);
      return;
    }
    if (
      'scenarioIndex' in request &&
      typeof request.scenarioIndex === 'number' &&
      Number.isInteger(request.scenarioIndex)
    ) {
      const scenario = VISUAL_REVIEW_SCENARIOS[request.scenarioIndex];
      if (scenario) {
        sendToOverlay(IPC_CHANNELS.GIT_COMMAND_EVENT, scenario.event);
        return;
      }
    }
  }
  throw new Error('再生する演出またはコマンドが見つかりません');
}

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

  if (isVisualReviewGui) {
    ipcMain.handle(IPC_CHANNELS.VISUAL_REVIEW_PREVIEW, (event, request: unknown) => {
      if (event.sender !== controlsWindow?.webContents || !getOverlayWindow()) {
        throw new Error('演出レビューを利用できません');
      }
      preview(request);
    });
  }
  const listener = (event: IpcMainEvent) => {
    if (event.sender !== getOverlayWindow()?.webContents) return;
    ipcMain.removeListener(IPC_CHANNELS.VISUAL_REVIEW_READY, listener);
    onRendererReady = null;
    console.log('[visualReview] 画面の準備ができました');
    if (isVisualReviewGui) openReviewControls();
    else replayTimer = setTimeout(() => replayAt(cases, 0), VISUAL_REVIEW_START_DELAY_MS);
  };
  onRendererReady = listener;
  ipcMain.on(IPC_CHANNELS.VISUAL_REVIEW_READY, listener);
  return true;
}

export function stopVisualReview(): void {
  if (isVisualReviewGui) ipcMain.removeHandler(IPC_CHANNELS.VISUAL_REVIEW_PREVIEW);
  if (onRendererReady) ipcMain.removeListener(IPC_CHANNELS.VISUAL_REVIEW_READY, onRendererReady);
  onRendererReady = null;
  stopWaitingForEffect?.();
  if (replayTimer) clearTimeout(replayTimer);
  replayTimer = null;
}
