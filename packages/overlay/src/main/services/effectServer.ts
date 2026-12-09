/**
 * 【このファイルの役割】dgit（CLI）から届く結果を受け取る WebSocket サーバー
 *
 * dgit は git のコマンドが終わるたびに、結果を JSON にして送ってきます。
 * （形は packages/shared/types.ts の GitCommandEvent）
 *
 *   例：{ "subcommand": "commit", "success": true, "hasCreatedCommit": true, "stats": { ... } }
 *
 * このファイルはそれを受け取って、そのまま画面（React）へ渡します。
 * 「どのイベントで演出を出すか」は画面側（constants/effectRules.ts の対応表）で決めます。
 *
 * ▼ services/ フォルダについて
 *   パソコン側で動き続ける機能（WebSocket、シリアル通信など）を置く場所です。
 *   start〜 と stop〜 の2つの関数を用意して、index.ts から呼ぶ形にそろえています。
 */
import { WebSocketServer, type RawData } from 'ws';
import type { GitCommandEvent } from '@dgit/shared';
import { EFFECT_SERVER_HOST, EFFECT_SERVER_PORT } from '../constants/effectServerConfig';
import { IPC_CHANNELS } from '../ipc/channels';
import { sendToOverlay } from '../window';

// 動いているサーバー（止まっているときは null）
let server: WebSocketServer | null = null;

// サーバーを起動して、dgit からの接続を待つ（index.ts から起動時に呼ばれる）
export function startEffectServer(): void {
  if (server) return;

  server = new WebSocketServer({ host: EFFECT_SERVER_HOST, port: EFFECT_SERVER_PORT });

  // dgit がつないできたとき
  server.on('connection', (socket) => {
    // dgit からメッセージ（JSON）が届いたとき
    socket.on('message', (data) => {
      const event = parseGitCommandEvent(data);
      if (event) {
        // 画面へ送る → preload.ts の onGitCommand が受け取る
        sendToOverlay(IPC_CHANNELS.GIT_COMMAND_EVENT, event);
      }
    });
  });

  // ポートがすでに使われている、などで起動できなかったとき。
  // ここで受け止めておかないとアプリ全体が落ちるので、メッセージを出すだけにする
  server.on('error', (error) => {
    console.error('[effectServer] 演出サーバーを起動できませんでした', error);
  });

  server.on('listening', () => {
    console.log(`[effectServer] ws://${EFFECT_SERVER_HOST}:${EFFECT_SERVER_PORT} で待っています`);
  });
}

// サーバーを止める（index.ts から、アプリが終わるときに呼ばれる）
export function stopEffectServer(): void {
  server?.close();
  server = null;
}

/**
 * 届いたデータを GitCommandEvent として読む。
 * 読めない・形がおかしいときは null を返す（そのデータは無視する）。
 *
 * TypeScript の型はビルドのときしかチェックされないので、
 * 外から届いたデータは、ここで最低限の形（subcommand・success・stats）を自分で確かめる。
 */
function parseGitCommandEvent(data: RawData): GitCommandEvent | null {
  try {
    const value: unknown = JSON.parse(data.toString());
    const isGitCommandEvent =
      typeof value === 'object' &&
      value !== null &&
      'subcommand' in value &&
      typeof value.subcommand === 'string' &&
      'success' in value &&
      typeof value.success === 'boolean' &&
      // stats（行数などの入れ物）も、オブジェクトとして入っているか確かめる。
      // 無いまま画面に渡すと、event.stats.〜 を読む対応表の行でエラーになるため
      'stats' in value &&
      typeof value.stats === 'object' &&
      value.stats !== null; // typeof null も 'object' になるので、null は別に除く
    return isGitCommandEvent ? (value as GitCommandEvent) : null;
  } catch {
    console.warn('[effectServer] JSON として読めないデータが届いたので無視しました');
    return null;
  }
}
