// エントリ：アプリの起動と終了だけを書く。中身は各ファイルに分ける
import { app, BrowserWindow } from 'electron';
import { createOverlayWindow } from './window';
import { registerIpcHandlers } from './ipc';
import { startKeyboardHook, stopKeyboardHook } from './services/keyboardHook';

app.whenReady().then(() => {
  registerIpcHandlers();
  createOverlayWindow();

  // 今後ここで services/ を起動する（例：WebSocket サーバー、シリアル通信）
  startKeyboardHook();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createOverlayWindow();
  });
});

app.on('will-quit', () => {
  stopKeyboardHook();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
