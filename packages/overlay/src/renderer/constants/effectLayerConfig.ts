/**
 * 【このファイルの役割】演出の「くり返し」と「重ねがけ」の設定値
 *
 * 数値はコードの中に直接書かず、ここにまとめます（マジックナンバー禁止のルール）。
 */

// 対応表で intervalMs を書かなかったときの、くり返しの間（ミリ秒）
export const DEFAULT_REPEAT_INTERVAL_MS = 200;

// 1回の合図で、同じ演出をくり返せる回数の上限（書きまちがいで何百回も再生しないため）
export const MAX_REPEAT_TIMES = 10;

// 同時に重ねて出せる演出の数の上限。これを超えたら、古いものから消す（連打しても重くならないため）
export const MAX_ACTIVE_EFFECTS = 30;
