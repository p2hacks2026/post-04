/**
 * 【このファイルの役割】LedTicker（電光掲示板の演出）の色・大きさ・速さの設定
 *
 * 数値はすべてここにまとめます。LedTicker.tsx には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 */

// ---- 流す文字 ----

/** コミットメッセージが取れなかったときに流す文字 */
export const LED_FALLBACK_TEXT = 'COMMIT!!';

/** 流す文字の前後に付ける飾り（いらなければ '' にする） */
export const LED_TEXT_DECORATION = '◆';

// ---- 大きさ・形 ----

/** 掲示板の高さ（画面の高さを 1 としたときの割合）。画面の中央に出る */
export const LED_BOARD_HEIGHT_RATIO = 0.26;

/**
 * 掲示板の縦の LED の数（ドット数）
 * DotGothic16 は 16 ドットで作られたフォントなので、16 の倍数にすると文字がくっきりする
 */
export const LED_ROWS = 16;

/** LED 1つの大きさ（となりの LED との間隔を 1 としたときの割合）。小さくすると、すき間が広がる */
export const LED_DOT_SIZE_RATIO = 0.78;

/** 掲示板の上下の余白（LED の数で数える） */
export const LED_PADDING_DOTS = 1;

// ---- 色 ----

/** 光っている LED の色（電車の掲示板っぽいオレンジ） */
export const LED_ON_COLOR = '#ffa21f';

/** 光っている LED のまわりにぼんやり出る光の色 */
export const LED_GLOW_COLOR = 'rgba(255, 140, 0, 0.9)';

/** 光っている LED の光のぼかし具合（px） */
export const LED_GLOW_BLUR_PX = 10;

/** 消えている LED の色（うっすら見えると、本物の掲示板らしくなる） */
export const LED_OFF_COLOR = 'rgba(255, 140, 0, 0.1)';

/** 掲示板の板の色 */
export const LED_BOARD_COLOR = '#0b0b0b';

/** 掲示板のふち（枠）の色 */
export const LED_FRAME_COLOR = '#3a3a3a';

// ---- 時間・速さ ----

/** 文字が流れる速さ（1 秒間に何ドット進むか） */
export const LED_SCROLL_DOTS_PER_SEC = 40;

/** 掲示板が開く・閉じる時間（ミリ秒） */
export const LED_OPEN_MS = 200;

/** 文字が流れ始めるまで、何も流れていない掲示板を見せる時間（ミリ秒） */
export const LED_START_DELAY_MS = 150;

// ---- くり返し ----

/** 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const LED_REPEAT_INTERVAL_MS = 1000;
