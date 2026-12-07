// 画面（renderer）に安全に公開する API をここで定義する
import { contextBridge } from 'electron';

// 今後、main からのイベント受信などをここに追加する
const overlayApi = {};

export type OverlayApi = typeof overlayApi;

contextBridge.exposeInMainWorld('overlayApi', overlayApi);
