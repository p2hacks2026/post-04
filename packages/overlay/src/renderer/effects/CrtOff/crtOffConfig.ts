/**
 * 【このファイルの役割】CrtOff（ブラウン管テレビが消えるような暗転）の色・時間・形の設定
 *
 * 数値はすべてここにまとめます。CrtOff.tsx には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 */

// ---- 時間（ミリ秒） ----

/** 画面が上下からつぶれて、横1本の光る線になるまでの時間 */
export const CRT_SQUASH_MS = 1000;

/** 横の線が左右から縮んで、光る点になるまでの時間 */
export const CRT_SHRINK_MS = 1000;

/** 光る点が消えるまでの時間 */
export const CRT_DOT_FADE_MS = 300;

/** 点が消えたあと、真っ暗のまま止めておく時間 */
export const CRT_HOLD_MS = 1000;

/** 真っ暗から、元の画面へ戻る時間 */
export const CRT_RETURN_MS = 1500;

// ---- 形 ----

/** 横の線の太さ（画面の高さを 1 としたときの割合。0.005 = 0.5%） */
export const CRT_LINE_THICKNESS = 0.001;

/** 光る点の幅（画面の横幅を 1 としたときの割合） */
export const CRT_DOT_SIZE = 0.001;

// ---- 色・明るさ ----

/** 画面が消えたあとの色 */
export const CRT_BACKGROUND_COLOR = '#000';

/** つぶれながら白く光る色 */
export const CRT_GLOW_COLOR = '#fff';

/** つぶれ終わったときの明るさ（1 = そのまま、3 = 3倍まぶしく） */
export const CRT_BRIGHTNESS = 3;

/** 線と点のまわりにぼんやり出る光の大きさ（px） */
export const CRT_GLOW_BLUR_PX = 8;

/**
 * 画面を撮れなかったとき（Mac の画面収録の許可が無いときなど）に、写真の代わりに使う色
 * この色の板がつぶれて、線 → 点になる
 */
export const CRT_FALLBACK_COLOR = '#333';

// ---- くり返し ----

/** 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const CRT_REPEAT_INTERVAL_MS = 1600;
