/**
 * 【このファイルの役割】Blackout（暗転の演出）の色・時間・濃さの設定
 *
 * 数値はすべてここにまとめます。Blackout.tsx には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 */

// ---- 色・濃さ ----

/** 暗転の色（'#000' で真っ黒。'#fff' にすると白くとぶ「ホワイトアウト」になる） */
export const BLACKOUT_COLOR = '#000';

/** いちばん暗いときの濃さ（0 = 透明 〜 1 = 下の画面がまったく見えない） */
export const BLACKOUT_MAX_OPACITY = 1;

// ---- 時間（ミリ秒） ----

/** だんだん暗くなる時間 */
export const BLACKOUT_FADE_IN_MS = 0;

/** 真っ暗のまま止めておく時間 */
export const BLACKOUT_HOLD_MS = 800;

/** だんだん明るく戻る時間 */
export const BLACKOUT_FADE_OUT_MS = 500;

// ---- くり返し ----

/** 何回か続けて暗転するときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const BLACKOUT_REPEAT_INTERVAL_MS = 1600;
