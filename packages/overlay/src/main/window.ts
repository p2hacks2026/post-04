// 透明なオーバーレイウィンドウを作る
import { BrowserWindow, screen } from 'electron';
import { join } from 'node:path';

let overlayWindow: BrowserWindow | null = null;

export function createOverlayWindow(): BrowserWindow {
  // 画面全体を覆うサイズにする
  const { bounds } = screen.getPrimaryDisplay();

  overlayWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      // Electron 推奨のセキュリティ設定
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // 下のアプリを普通に操作できるよう、クリックを透過させる
  overlayWindow.setIgnoreMouseEvents(true, { forward: true });
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');

  overlayWindow.once('ready-to-show', () => overlayWindow?.showInactive());
  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });

  // 開発時は Vite のサーバー、ビルド後はファイルを読み込む
  const devServerUrl = process.env['ELECTRON_RENDERER_URL'];
  if (devServerUrl) {
    overlayWindow.loadURL(devServerUrl);
  } else {
    overlayWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  return overlayWindow;
}

export function getOverlayWindow(): BrowserWindow | null {
  return overlayWindow;
}

// 画面（renderer）へメッセージを送る。ウィンドウがまだ無いときは何もしない
export function sendToOverlay(channel: string, ...args: unknown[]): void {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  overlayWindow.webContents.send(channel, ...args);
}
