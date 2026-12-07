/**
 * 【このファイルの役割】キーボードの入力を見張る（テスト用：エンターでフラッシュ）
 *
 * 「uiohook-napi」というライブラリを使って、どのアプリで押されたキーでも受け取ります。
 * エンターが押されたら、画面に「フラッシュして」という合図を送ります。
 *
 * ▼ なぜ Electron の globalShortcut を使わないのか
 *   globalShortcut でエンターを登録すると、エンターが Electron に「取られて」しまい、
 *   他のアプリで改行できなくなります。uiohook はキーを横から「見るだけ」なので安全です。
 *
 * ▼ Mac の注意
 *   他のアプリのキー入力を見るには「アクセシビリティ」の許可が必要です。
 *   （システム設定 → プライバシーとセキュリティ → アクセシビリティ → Electron をオン）
 *
 * ▼ services/ フォルダについて
 *   パソコン側で動き続ける機能（キー入力、WebSocket、シリアル通信など）を置く場所です。
 *   start〜 と stop〜 の2つの関数を用意して、index.ts から呼ぶ形にそろえています。
 */
import { systemPreferences } from 'electron';
import { uIOhook, UiohookKey } from 'uiohook-napi';
import { IPC_CHANNELS } from '../ipc/channels';
import { sendToOverlay } from '../window';

// 見張りが動いているかどうか（2回 start したり、動いていないのに stop したりしないため）
let isHookRunning = false;

// キー入力の見張りを始める（index.ts から起動時に呼ばれる）
export function startKeyboardHook(): void {
  if (isHookRunning) return;

  // Mac では、アクセシビリティの許可があるか調べる。
  // 引数に true を渡すと、許可がまだのときに設定画面へ案内するダイアログが出る
  if (process.platform === 'darwin' && !systemPreferences.isTrustedAccessibilityClient(true)) {
    console.warn(
      '[keyboardHook] アクセシビリティの許可がありません。許可してから再起動してください',
    );
    return;
  }

  // キーが押されるたびに、この中が実行される
  uIOhook.on('keydown', (event) => {
    // event.keycode は押されたキーの番号。エンター（テンキーのエンターも）かどうかを調べる
    const isEnterKey =
      event.keycode === UiohookKey.Enter || event.keycode === UiohookKey.NumpadEnter;
    if (isEnterKey) {
      // 画面へ「フラッシュして」と送る → preload.ts の onFlash が受け取る
      sendToOverlay(IPC_CHANNELS.FLASH_TRIGGER);
    }
  });

  // try-catch で囲んでおくと、見張りの開始に失敗してもアプリ全体は落ちない
  try {
    uIOhook.start();
    isHookRunning = true;
  } catch (error) {
    console.error('[keyboardHook] キー入力の見張りを開始できませんでした', error);
  }
}

// キー入力の見張りを止める（index.ts から、アプリが終わるときに呼ばれる）
export function stopKeyboardHook(): void {
  if (!isHookRunning) return;
  uIOhook.stop();
  isHookRunning = false;
}
