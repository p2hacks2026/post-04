import { ReadlineParser, SerialPort } from 'serialport';
import { SERIAL_BAUD_RATE, SERIAL_PORT_PATH } from '../constants/serialConfig';
import { isPushTargetCurrent, takePendingPush } from './physicalPush';
import { runDgitPush } from './dgitRunner';

let serialPort: SerialPort | null = null;

// Arduino の Serial.println / readStringUntil('\n') に合わせた1行ずつの通信。
const READY_COMMAND = 'READY\n';
const PUSHED_COMMAND = 'PUSHED';

/** 指定されたポートを開く。未設定・接続失敗時も overlay の起動は続ける。 */
export function startSerialBridge(): void {
  if (serialPort) return;

  const portPath = SERIAL_PORT_PATH;
  if (!portPath) {
    console.log('[serialBridge] DGIT_SERIAL_PORT が未設定のため接続しません');
    return;
  }

  const port = new SerialPort({
    path: portPath,
    baudRate: SERIAL_BAUD_RATE,
    autoOpen: false,
  });
  serialPort = port;

  // Arduino の出力には状態表示も混ざるため、PUSHED の行だけを処理する。
  const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

  parser.on('data', (line: string) => {
    if (line.trim() !== PUSHED_COMMAND) return;

    console.log('[serialBridge] PUSHED を受信しました');

    // 待機中のコミットを一度だけ取り出し、連打による同じ対象の再実行を防ぐ。
    const push = takePendingPush();
    if (!push) {
      console.log('[serialBridge] push 待機中のコミットがないため無視しました');
      return;
    }

    // 待機中にブランチや HEAD が変わった場合は、別の内容を push しない。
    if (!isPushTargetCurrent(push)) {
      console.warn('[serialBridge] ブランチまたはコミットが変わったため、push を中止しました');
      return;
    }

    console.log('[serialBridge] push 対象:', push);
    runDgitPush(push);
  });

  port.on('error', (error) => {
    console.error('[serialBridge] シリアル通信エラー:', error);
  });

  port.open((error) => {
    if (error) {
      console.error('[serialBridge] ポートを開けません:', error);
      serialPort = null;
      return;
    }

    console.log(`[serialBridge] ${portPath} に接続しました`);
  });
}

/** コミット後に Arduino の待機 LED を点滅させる。 */
export function sendReadyToArduino(): void {
  const port = serialPort;

  if (!port?.isOpen) {
    console.warn('[serialBridge] ポート未接続のため READY を送れません');
    return;
  }

  port.write(READY_COMMAND, (error) => {
    if (error) {
      console.error('[serialBridge] READY の送信に失敗しました:', error);
      return;
    }

    console.log('[serialBridge] READY を送信しました');
  });
}

/** overlay 終了時にポートを解放する。 */
export function stopSerialBridge(): void {
  const port = serialPort;
  serialPort = null;

  if (!port?.isOpen) return;

  port.close((error) => {
    if (error) {
      console.error('[serialBridge] ポートを閉じられません:', error);
    }
  });
}
