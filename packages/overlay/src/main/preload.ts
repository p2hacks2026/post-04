/**
 * 【このファイルの役割】main と画面（React）をつなぐ「窓口」
 *
 * 安全のため、画面（React）からは Electron や Node.js の機能を直接使えません。
 * そこでこのファイルで「画面に使わせてよい機能」だけを選び、
 * window.overlayApi という名前で画面に渡しています。
 *
 * 画面側からはこう使います：
 *   window.overlayApi.onFlash(() => { ... });
 *
 * 新しい合図を足すときは、onFlash をまねして関数を1つ足します。
 * 型（OverlayApi）は自動で更新されるので、画面側でも補完が効きます。
 *
 * ※ このファイルは画面が読み込まれる「直前」に動きます。
 */
import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from './ipc/channels';

// 画面に渡す機能をまとめた箱
const overlayApi = {
  /**
   * main から「フラッシュして」という合図が来るたびに、callback を呼ぶ。
   *
   * @param callback 合図が来たときに実行したい処理
   * @returns 受け取りをやめるための関数。
   *          React では画面が消えるときにこれを呼んで後片付けする
   *          （呼ばないと、同じ合図を二重に受け取ってしまうことがある）
   */
  onFlash: (callback: () => void): (() => void) => {
    const listener = () => callback();
    // 'effect:flash-trigger' という名前のメッセージを待ち受ける
    ipcRenderer.on(IPC_CHANNELS.FLASH_TRIGGER, listener);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.FLASH_TRIGGER, listener);
    };
  },
};

// 箱の「型」を外に出す。renderer/env.d.ts がこれを使って window.overlayApi の型を決める
export type OverlayApi = typeof overlayApi;

// 画面の window.overlayApi として公開する
contextBridge.exposeInMainWorld('overlayApi', overlayApi);
