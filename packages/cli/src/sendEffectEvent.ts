import WebSocket from 'ws';
import type { GitCommandEvent } from '@dgit/shared';
import { EFFECT_SERVER_URL, EFFECT_TIMEOUT_MS } from './effectConfig.js';

export function sendEffectEvent(event: GitCommandEvent): void {
  //exportで他のファイルからimportして呼び出せるようにする
  let socket: WebSocket;

  try {
    socket = new WebSocket(EFFECT_SERVER_URL, {
      handshakeTimeout: EFFECT_TIMEOUT_MS,
    });
  } catch {
    return;
  }

  socket.on('open', () => {
    //接続できたら送信して閉じる
    try {
      socket.send(JSON.stringify(event), () => socket.close());
    } catch {
      socket.terminate();
    }
  });

  socket.on('error', () => {
    // 演出サーバーに接続できなくても、Git の結果には影響させない
  });

  const timeout = setTimeout(() => {
    socket.terminate();
  }, EFFECT_TIMEOUT_MS);

  socket.on('close', () => {
    //閉じたらタイマーを解除，node.jsを終了
    clearTimeout(timeout);
  });
}
