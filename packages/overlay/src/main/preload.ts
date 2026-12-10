/**
 * 【このファイルの役割】main と画面（React）をつなぐ「窓口」
 *
 * 安全のため、画面（React）からは Electron や Node.js の機能を直接使えません。
 * そこでこのファイルで「画面に使わせてよい機能」だけを選び、
 * window.overlayApi という名前で画面に渡しています。
 *
 * 画面側からはこう使います：
 *   window.overlayApi.onGitCommand((event) => { ... });
 *
 * 新しい合図を足すときは、onGitCommand をまねして関数を1つ足します。
 * 型（OverlayApi）は自動で更新されるので、画面側でも補完が効きます。
 *
 * ※ このファイルは画面が読み込まれる「直前」に動きます。
 */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { GitCommandEvent } from '@dgit/shared';
import type { EffectName } from '../renderer/effects/effectRegistry';
import type { VisualReviewRequest } from './services/visualReviewScenarios';
import { IPC_CHANNELS } from './ipc/channels';

// 画面に渡す機能をまとめた箱
const overlayApi = {
  /**
   * dgit（CLI）から git コマンドの結果が届くたびに、callback を呼ぶ。
   *
   * @param callback 結果が届いたときに実行したい処理。届いた結果（event）を受け取れる
   * @returns 受け取りをやめるための関数。
   *          React では画面が消えるときにこれを呼んで後片付けする
   *          （呼ばないと、同じ合図を二重に受け取ってしまうことがある）
   */
  onGitCommand: (callback: (event: GitCommandEvent) => void): (() => void) => {
    // 1つ目の引数は Electron が付ける情報なので使わない（_ で始めると「使わない」の意味）
    const listener = (_ipcEvent: IpcRendererEvent, event: GitCommandEvent) => callback(event);
    // 'git:command-event' という名前のメッセージを待ち受ける
    ipcRenderer.on(IPC_CHANNELS.GIT_COMMAND_EVENT, listener);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.GIT_COMMAND_EVENT, listener);
    };
  },
  /**
   * いまの画面を main に撮ってもらう（画面揺れの演出 ScreenShake が使う）
   *
   * @returns 撮った画面の写真（<img src> にそのまま入れられる data URL）。撮れなかったときは null
   */
  captureScreen: (): Promise<string | null> => ipcRenderer.invoke(IPC_CHANNELS.SCREEN_CAPTURE),
  /** 目視レビュー時だけ、React の受信準備が終わったことを main に知らせる。 */
  notifyVisualReviewReady: (): void => {
    ipcRenderer.send(IPC_CHANNELS.VISUAL_REVIEW_READY);
  },
  onVisualReviewEffect: (callback: (name: EffectName | null) => void): (() => void) => {
    const listener = (_event: IpcRendererEvent, name: EffectName | null) => callback(name);
    ipcRenderer.on(IPC_CHANNELS.VISUAL_REVIEW_PLAY_EFFECT, listener);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.VISUAL_REVIEW_PLAY_EFFECT, listener);
  },
  notifyVisualReviewEffectFinished: (): void => {
    ipcRenderer.send(IPC_CHANNELS.VISUAL_REVIEW_EFFECT_FINISHED);
  },
  previewVisualReview: (request: VisualReviewRequest): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.VISUAL_REVIEW_PREVIEW, request),
};

// 箱の「型」を外に出す。renderer/env.d.ts がこれを使って window.overlayApi の型を決める
export type OverlayApi = typeof overlayApi;

// 画面の window.overlayApi として公開する
contextBridge.exposeInMainWorld('overlayApi', overlayApi);
