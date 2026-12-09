/**
 * 【このファイルの役割】「画面から main に頼みごとをする」処理を登録する場所
 *
 * IPC には2つの向きがあります。
 *   - main → 画面：sendToOverlay() で送る（dgit の結果を画面へ渡すのはこちら。services/effectServer.ts）
 *   - 画面 → main：ここで ipcMain.handle() を登録して、答えを返す
 *
 * 今あるもの：
 *   - 'screen:capture' … いまの画面を撮って返す（画面揺れの演出 ScreenShake が使う）
 *
 * 書き方の例（アプリのバージョンを画面に教える場合）：
 *   ipcMain.handle('app:get-version', () => app.getVersion());
 *   → preload.ts にも getVersion: () => ipcRenderer.invoke('app:get-version') を足す
 *
 * index.ts から、アプリ起動時に1回だけ呼ばれます。
 */
import { ipcMain } from 'electron';
import { captureScreen } from '../services/screenCapture';
import { IPC_CHANNELS } from './channels';

export function registerIpcHandlers(): void {
  // いまの画面を撮って、写真（data URL）を返す。撮れなかったときは null
  ipcMain.handle(IPC_CHANNELS.SCREEN_CAPTURE, () => captureScreen());
}
