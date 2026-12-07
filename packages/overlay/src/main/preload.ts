// 画面（renderer）に安全に公開する API をここで定義する
import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from './ipc/channels';

const overlayApi = {
  // フラッシュの合図が来たら callback を呼ぶ。戻り値の関数を呼ぶと受け取りをやめる
  onFlash: (callback: () => void): (() => void) => {
    const listener = () => callback();
    ipcRenderer.on(IPC_CHANNELS.FLASH_TRIGGER, listener);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.FLASH_TRIGGER, listener);
    };
  },
};

export type OverlayApi = typeof overlayApi;

contextBridge.exposeInMainWorld('overlayApi', overlayApi);
