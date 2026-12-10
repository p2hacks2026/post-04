/**
 * 【このファイルの役割】パソコンの画面を1枚撮る（スクリーンショット）
 *
 * 画面揺れの演出（renderer/effects/ScreenShake）で使います。
 * オーバーレイは透明な窓なので、下にあるデスクトップやほかのアプリを直接は動かせません。
 * そこで「いまの画面を撮る → その写真をオーバーレイに貼って揺らす」ことで、画面が揺れて見えるようにしています。
 *
 * ▼ Mac の場合
 *   初めて撮るときに「画面収録」の許可を求められます。
 *   システム設定 → プライバシーとセキュリティ → 画面収録とシステムオーディオ録音 で、
 *   開発中は「Electron」をオンにしてください（オンにしたあと、アプリの再起動が必要）。
 *   許可が無いと、ほかのアプリの窓が写らず、壁紙だけの写真になります。
 */
import { desktopCapturer, screen, type Rectangle } from 'electron';
import { getOverlayWindow } from '../window';
import { SCREEN_CAPTURE_JPEG_QUALITY } from '../constants/screenCaptureConfig';

/**
 * オーバーレイが出ているディスプレイ（メインのディスプレイ）を撮って、
 * 画面にそのまま <img src> として渡せる形（data URL）で返す。撮れなかったときは null
 */
export async function captureScreen(): Promise<string | null> {
  const display = screen.getPrimaryDisplay();
  // 高解像度の画面（Retina）でもぼやけないように、実際の画素数で撮る
  const thumbnailSize = {
    width: Math.round(display.size.width * display.scaleFactor),
    height: Math.round(display.size.height * display.scaleFactor),
  };

  try {
    const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize });
    // メインのディスプレイを探す（見つからなければ最初の画面を使う）
    const source =
      sources.find((item) => item.display_id === String(display.id)) ?? sources[0] ?? null;
    if (!source || source.thumbnail.isEmpty()) return null;

    // 撮った画面から、オーバーレイのウィンドウが重なっている部分だけを切り出す
    // （ウィンドウがディスプレイとずれていても、写真と本物の画面がぴったり重なるようにするため）
    const image = source.thumbnail.crop(overlayAreaOnDisplay(display.bounds, display.scaleFactor));

    // PNG より JPEG のほうが小さくて速く渡せる
    const jpeg = image.toJPEG(SCREEN_CAPTURE_JPEG_QUALITY);
    return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
  } catch (error) {
    console.error('[screenCapture] 画面を撮れませんでした', error);
    return null;
  }
}

/**
 * オーバーレイのウィンドウが、撮った写真のどこに当たるか（写真の画素の位置と大きさ）
 * ウィンドウが無いときは、ディスプレイ全体を返す
 */
function overlayAreaOnDisplay(displayBounds: Rectangle, scaleFactor: number): Rectangle {
  const windowBounds = getOverlayWindow()?.getBounds() ?? displayBounds;
  // ディスプレイからはみ出している部分は切り取れないので、ディスプレイの内側におさめる
  const left = Math.max(windowBounds.x, displayBounds.x);
  const top = Math.max(windowBounds.y, displayBounds.y);
  const right = Math.min(
    windowBounds.x + windowBounds.width,
    displayBounds.x + displayBounds.width,
  );
  const bottom = Math.min(
    windowBounds.y + windowBounds.height,
    displayBounds.y + displayBounds.height,
  );
  return {
    x: Math.round((left - displayBounds.x) * scaleFactor),
    y: Math.round((top - displayBounds.y) * scaleFactor),
    width: Math.round((right - left) * scaleFactor),
    height: Math.round((bottom - top) * scaleFactor),
  };
}
