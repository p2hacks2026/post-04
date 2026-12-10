/**
 * 【このファイルの役割】FocusLines（集中線の演出）の色・時間・形の設定
 *
 * 数値はすべてここにまとめます。FocusLines.tsx には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 */

// ---- 色 ----

/** 線の色。半透明にすると下の画面が少し透けて見える */
export const FOCUS_LINES_COLOR = 'rgba(253, 252, 252, 0.85)';

// ---- 時間 ----

/** 演出全体の時間（ミリ秒） */
export const FOCUS_LINES_DURATION_MS = 1000;

/** 最初のこの時間（ミリ秒）で、線がだんだん濃くなる */
export const FOCUS_LINES_FADE_IN_MS = 80;

/** 最後のこの時間（ミリ秒）で、線がだんだん薄くなる */
export const FOCUS_LINES_FADE_OUT_MS = 500;

/**
 * 線の並びを描き直す間隔（ミリ秒）
 * 描き直すたびに線の位置が変わるので、アニメのように線がチラチラ動いて見える
 * 演出全体の時間より長くすると、線は動かない
 */
export const FOCUS_LINES_REDRAW_MS = 60;

// ---- 線の形 ----

/** 線の本数 */
export const FOCUS_LINES_COUNT = 140;

/**
 * 線が始まる位置（画面の中心から、画面のすみまでの距離を 1 としたときの割合）
 * この内側は線が入らない「抜け」になる。MIN と MAX の間でばらつかせる
 */
export const FOCUS_LINES_INNER_MIN = 0.5;
export const FOCUS_LINES_INNER_MAX = 0.8;

/** 線の外側（画面のふち）での太さの最小と最大（px） */
export const FOCUS_LINES_WIDTH_MIN = 2;
export const FOCUS_LINES_WIDTH_MAX = 14;

/** 線の向きのばらつき（0 = きっちり等間隔、1 = 完全にばらばら） */
export const FOCUS_LINES_ANGLE_JITTER = 0.8;

/**
 * 抜けを画面の形に合わせて楕円にするか
 * true = 横長の画面なら横長の楕円、false = まんまるの円
 */
export const FOCUS_LINES_FIT_SCREEN = true;

// ---- くり返し ----

/** 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const FOCUS_LINES_REPEAT_INTERVAL_MS = 400;
