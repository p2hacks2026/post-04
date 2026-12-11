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
 *   3. dgit からの結果を受け取るサーバーを起動 → services/effectServer.ts
 *   4. Arduino のシリアルポートを開く      → services/serialBridge.ts
 */
import { app, BrowserWindow, Menu, Tray } from 'electron';
import { delimiter } from 'node:path';
import { createOverlayWindow } from './window';
import { registerIpcHandlers } from './ipc';
import { startEffectServer, stopEffectServer } from './services/effectServer';
import { startSerialBridge, stopSerialBridge } from './services/serialBridge';
import { startVisualReview, stopVisualReview } from './services/visualReview';
import { isVisualReview } from './constants/visualReviewConfig';

let tray: Tray | undefined;

if (app.isPackaged && process.platform === 'darwin') {
  // Finder から起動したときも、物理ボタンから Homebrew の Git を呼び出せるようにする。
  process.env.PATH = [
    '/opt/homebrew/bin',
    '/usr/local/bin',
    process.env.PATH ?? '/usr/bin:/bin',
  ].join(delimiter);
}

// app.whenReady() は「Electron の準備ができたら」という意味。
// 準備ができる前にウィンドウを作るとエラーになるので、必ずこの中で作る
app.whenReady().then(() => {
  if (isVisualReview && !startVisualReview()) {
    app.exit(1);
    return;
  }
  registerIpcHandlers();
  createOverlayWindow();

  // CLI の結果を受け取るサーバーと、Arduino とのシリアル通信を開始する。
  if (!isVisualReview) {
    startEffectServer();
    startSerialBridge();
    if (app.isPackaged && process.platform === 'win32') {
      void app
        .getFileIcon(process.execPath, { size: 'small' })
        .then((icon) => {
          tray = new Tray(icon);
          tray.setToolTip('dgit Overlay');
          tray.setContextMenu(Menu.buildFromTemplate([{ label: '終了', role: 'quit' }]));
        })
        .catch((error: unknown) =>
          console.error('[overlay] 通知領域にアイコンを表示できません', error),
        );
    }
  }

  // Mac で Dock のアイコンを押したとき、ウィンドウが無ければ作り直す
  if (!isVisualReview) {
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createOverlayWindow();
    });
  }
});

// アプリ終了時は WebSocket とシリアルポートを閉じる。
app.on('will-quit', () => {
  tray?.destroy();
  stopVisualReview();
  stopEffectServer();
  stopSerialBridge();
});

// ウィンドウが全部閉じたらアプリを終わらせる
// （Mac は「ウィンドウを閉じてもアプリは残る」のがふつうなので終わらせない）
app.on('window-all-closed', () => {
  if (isVisualReview || process.platform !== 'darwin') app.quit();
});
