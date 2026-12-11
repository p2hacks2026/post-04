/**
 * 【このファイルの役割】透明なオーバーレイウィンドウを作る・画面へメッセージを送る
 *
 * このアプリの「画面」は、パソコンの画面全体を覆う透明なウィンドウです。
 *   - 背景が透明なので、ふだんは何も見えない
 *   - クリックは下のアプリに通るので、作業のじゃまにならない
 *   - いつも一番手前に出ているので、演出が他のアプリに隠れない
 *
 * ほかのファイルからは、次の関数を使います。
 *   - createOverlayWindow() … ウィンドウを作る（index.ts から呼ぶ）
 *   - sendToOverlay()       … 画面（React）へ「演出を出して」などのメッセージを送る
 */
import { BrowserWindow, screen } from 'electron';
import { join } from 'node:path';
import {
  VISUAL_REVIEW_BACKGROUND_COLOR,
  VISUAL_REVIEW_HEIGHT,
  VISUAL_REVIEW_WIDTH,
  isVisualReview,
  isVisualReviewFullscreen,
  isVisualReviewGui,
} from './constants/visualReviewConfig';

// 作ったウィンドウをここに覚えておく（まだ無いときは null）
let overlayWindow: BrowserWindow | null = null;

export function createOverlayWindow(): BrowserWindow {
  const windowedReview = isVisualReview && !isVisualReviewFullscreen;
  // メインのディスプレイの位置と大きさを調べる（画面全体を覆うため）
  const { bounds } = screen.getPrimaryDisplay();

  overlayWindow = new BrowserWindow({
    ...(windowedReview
      ? {
          width: VISUAL_REVIEW_WIDTH,
          height: VISUAL_REVIEW_HEIGHT,
          center: true,
          backgroundColor: VISUAL_REVIEW_BACKGROUND_COLOR,
        }
      : {
          // 位置と大きさを、ディスプレイとぴったり同じにする
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height,
          transparent: true, // 背景を透明にする
          frame: false, // タイトルバーや枠を消す
          hasShadow: false, // ウィンドウの影を消す
          resizable: false, // 大きさを変えられないようにする
          skipTaskbar: true, // タスクバー（Windows）に出さない
          alwaysOnTop: true, // いつも一番手前に出す
          // Mac では、ふつうのウィンドウはメニューバーに重ならないよう、自動で下にずらされる
          // （その分、画面の下がはみ出して見切れる）。これを止めて、画面全体をぴったり覆えるようにする
          enableLargerThanScreen: true,
        }),
    show: false, // 準備ができるまでは表示しない（ちらつき防止）
    webPreferences: {
      // 画面が読み込まれる前に動く「窓口」ファイル（preload.ts をビルドしたもの）
      preload: join(__dirname, '../preload/preload.js'),
      // ↓ Electron 推奨のセキュリティ設定。画面から Node.js を直接使えないようにする
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // クリックを下のアプリに通す（これが無いと、透明でもクリックが効かなくなる）
  if (!windowedReview) {
    overlayWindow.setIgnoreMouseEvents(true, { forward: true });
    // どのデスクトップ（Mac の操作スペース）でも、全画面のアプリの上でも表示する
    overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    // 'screen-saver' はとても高い位置。ほとんどのウィンドウより手前に出る
    overlayWindow.setAlwaysOnTop(true, 'screen-saver');
    // 手前に出す高さを決めたあとで、もう一度ディスプレイとぴったり同じ位置・大きさにする
    // （作った時点ではメニューバーの下にずらされていることがあるため。上の enableLargerThanScreen と2段構え）
    overlayWindow.setBounds(bounds);
  }

  // 準備ができたら表示する。showInactive は「フォーカスを奪わずに表示」
  // （ふつうの show だと、今使っているアプリから入力先が移ってしまう）
  overlayWindow.once('ready-to-show', () => {
    if (windowedReview) overlayWindow?.show();
    else overlayWindow?.showInactive();
  });

  // ウィンドウが閉じたら、覚えていたものを消しておく
  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });

  // 画面（React）を読み込む
  //   - 開発中（npm run dev:overlay）：Vite の開発サーバーの URL が入っているのでそれを開く
  //     → コードを保存するとすぐ画面に反映される
  //   - ビルド後：作られた HTML ファイルを開く
  const query: Record<string, string> = {};
  if (isVisualReview) query.visualReview = '1';
  if (isVisualReviewFullscreen) query.visualReviewFullscreen = '1';
  if (isVisualReviewGui) query.visualReviewGui = '1';
  loadOverlayRenderer(overlayWindow, query);

  return overlayWindow;
}

export function loadOverlayRenderer(window: BrowserWindow, query: Record<string, string>): void {
  const devServerUrl = process.env['ELECTRON_RENDERER_URL'];
  if (devServerUrl) {
    const url = new URL(devServerUrl);
    for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);
    void window.loadURL(url.toString());
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'), { query });
  }
}

// 作ったウィンドウを取り出す（無いときは null）
export function getOverlayWindow(): BrowserWindow | null {
  return overlayWindow;
}

/**
 * 画面（React）へメッセージを送る。
 *
 * @param channel メッセージの名前。ipc/channels.ts の IPC_CHANNELS から選ぶ
 * @param args    一緒に送りたいデータ（なくてもよい）
 *
 * 例：sendToOverlay(IPC_CHANNELS.GIT_COMMAND_EVENT, event);
 *
 * ウィンドウがまだ無い・もう閉じているときは、何もしない（エラーにしない）。
 */
export function sendToOverlay(channel: string, ...args: unknown[]): void {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  overlayWindow.webContents.send(channel, ...args);
}
