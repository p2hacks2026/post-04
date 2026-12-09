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
import { desktopCapturer, screen } from 'electron';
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

    // PNG より JPEG のほうが小さくて速く渡せる
    const jpeg = source.thumbnail.toJPEG(SCREEN_CAPTURE_JPEG_QUALITY);
    return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
  } catch (error) {
    console.error('[screenCapture] 画面を撮れませんでした', error);
    return null;
  }
}
