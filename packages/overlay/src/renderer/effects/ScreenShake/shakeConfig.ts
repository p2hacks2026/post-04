/**
 * 【このファイルの役割】ScreenShake（画面揺れの演出）の強さ・時間の設定
 *
 * 数値はすべてここにまとめます。ScreenShake.tsx には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 */

// ---- 時間 ----

/** 揺れている時間（ミリ秒）。撮った画面を貼ってから、ここまでで揺れがおさまる */
export const SHAKE_DURATION_MS = 700;

/** 揺れの向きを変える間隔（ミリ秒）。短いほど細かく、ガタガタ揺れる */
export const SHAKE_STEP_MS = 30;

// ---- 強さ ----

/** 横・縦にずれる大きさの最大（px）。揺れ始めがいちばん大きく、だんだん小さくなる */
export const SHAKE_AMPLITUDE_PX = 28;

/** かたむく大きさの最大（度）。0 にすると、かたむかない */
export const SHAKE_ROTATE_DEG = 1.2;

/**
 * 揺れのおさまり方（大きいほど、早くおさまる）
 * 1 = 一定の速さで小さくなる、2 = 最初にぐっと小さくなる
 */
export const SHAKE_DECAY_POWER = 2;

// ---- 見た目 ----

/**
 * 揺れ始めに、撮った画面を少し大きくする割合（1 = そのまま。揺れがおさまると等倍に戻る）
 * 揺れて画面がずれたときに、ふちのすき間が見えにくくなる
 */
export const SHAKE_ZOOM = 1.04;

/** 画面がずれたときに、すき間から見える色 */
export const SHAKE_BACKGROUND_COLOR = '#000';

// ---- くり返し ----

/** 何回か続けて揺らすときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const SHAKE_REPEAT_INTERVAL_MS = 300;
