// キーボードの入力を、他のアプリのじゃまをせずに見張る（テスト用：エンターでフラッシュ）
import { systemPreferences } from 'electron';
import { uIOhook, UiohookKey } from 'uiohook-napi';
import { IPC_CHANNELS } from '../ipc/channels';
import { sendToOverlay } from '../window';

let isHookRunning = false;

export function startKeyboardHook(): void {
  if (isHookRunning) return;

  // Mac では「アクセシビリティ」の許可がないとキー入力を受け取れない。
  // true を渡すと、許可がまだのときに設定画面へ案内するダイアログが出る
  if (process.platform === 'darwin' && !systemPreferences.isTrustedAccessibilityClient(true)) {
    console.warn(
      '[keyboardHook] アクセシビリティの許可がありません。許可してから再起動してください',
    );
    return;
  }

  uIOhook.on('keydown', (event) => {
    const isEnterKey =
      event.keycode === UiohookKey.Enter || event.keycode === UiohookKey.NumpadEnter;
    if (isEnterKey) {
      sendToOverlay(IPC_CHANNELS.FLASH_TRIGGER);
    }
  });

  try {
    uIOhook.start();
    isHookRunning = true;
  } catch (error) {
    // 演出側の失敗でアプリ全体が落ちないようにする
    console.error('[keyboardHook] キー入力の見張りを開始できませんでした', error);
  }
}

export function stopKeyboardHook(): void {
  if (!isHookRunning) return;
  uIOhook.stop();
  isHookRunning = false;
}
