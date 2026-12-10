/**
 * 【このファイルの役割】演出サーバー（WebSocket）の設定値をまとめる場所
 *
 * dgit（CLI）は、コマンドが終わるたびにここへ結果を送ってきます。
 * CLI 側の送り先（packages/cli/src/effectConfig.ts の EFFECT_SERVER_URL）と
 * 同じ場所にしておかないと届かないので、変えるときは両方そろえてください。
 *
 * 名前は UPPER_SNAKE_CASE にします（チームのルール）。
 */

// 待ち受ける場所。127.0.0.1 は「この PC の中だけ」という意味（外からはつながらない）
export const EFFECT_SERVER_HOST = '127.0.0.1';

// 待ち受けるポート番号（CLI の初期値 ws://127.0.0.1:17394 に合わせている）
export const EFFECT_SERVER_PORT = 17394;
