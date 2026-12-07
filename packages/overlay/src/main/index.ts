/**
 * 【このファイルの役割】アプリの入り口（main プロセスのスタート地点）
 *
 * Electron アプリを起動すると、いちばん最初にこのファイルが動きます。
 * ここには「起動したら何をするか」「終わるときに何をするか」の順番だけを書き、
 * 細かい中身は window.ts や services/ などの別ファイルに分けています。
 *
 * 起動の流れ：
 *   1. IPC（画面とのやり取り）を登録する      → ipc/index.ts
 *   2. 透明なオーバーレイウィンドウを作る      → window.ts
 *   3. キー入力の見張りを始める（テスト用）   → services/keyboardHook.ts
 */
import { app, BrowserWindow } from 'electron';
import { createOverlayWindow } from './window';
import { registerIpcHandlers } from './ipc';
import { startKeyboardHook, stopKeyboardHook } from './services/keyboardHook';

// app.whenReady() は「Electron の準備ができたら」という意味。
// 準備ができる前にウィンドウを作るとエラーになるので、必ずこの中で作る
app.whenReady().then(() => {
  registerIpcHandlers();
  createOverlayWindow();

  // services/ の機能はここで起動する
  // （今後、WebSocket サーバーやシリアル通信もここに足していく）
  startKeyboardHook();

  // Mac で Dock のアイコンを押したとき、ウィンドウが無ければ作り直す
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createOverlayWindow();
  });
});

// アプリが終わる直前に呼ばれる。キー入力の見張りをきちんと止めておく
app.on('will-quit', () => {
  stopKeyboardHook();
});

// ウィンドウが全部閉じたらアプリを終わらせる
// （Mac は「ウィンドウを閉じてもアプリは残る」のがふつうなので終わらせない）
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
