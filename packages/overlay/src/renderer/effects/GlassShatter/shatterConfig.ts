/**
 * 【このファイルの役割】GlassShatter（画面が割れる演出）の色・時間・形の設定
 *
 * 数値はすべてここにまとめます。GlassShatter.tsx には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 */

// ---- 色 ----

/** ガラス（割れる前の板と、破片）の色。半透明にすると下の画面が少し透けて見える */
export const SHATTER_GLASS_COLOR = '#000';

/** 破片のふち（光って見える線）の色 */
export const SHATTER_EDGE_COLOR = 'rgba(255, 255, 255, 0.7)';

/** ヒビの線の色 */
export const SHATTER_CRACK_COLOR = 'rgba(255, 255, 255, 0.85)';

/** ヒビの線のまわりにぼんやり出る光の色 */
export const SHATTER_CRACK_GLOW_COLOR = '#bfe9ff';

// ---- 時間 ----

/** 割れる直前に、ヒビの入ったガラスを見せておく時間（ミリ秒） */
export const SHATTER_CRACK_MS = 500;

/** 演出全体の最長時間（ミリ秒）。破片が残っていても、この時間で終わる */
export const SHATTER_DURATION_MS = 2200;

/** 最後のこの時間（ミリ秒）で、破片をだんだん透明にする */
export const SHATTER_FADE_MS = 400;

// ---- ヒビの形 ----

/** 割れる場所が画面の中心からどれだけずれてよいか（0 = 必ず中心、0.4 = 画面の 40% の範囲） */
export const SHATTER_CENTER_JITTER = 0.1;

/** 割れる場所から伸びるヒビの本数 */
export const SHATTER_CRACK_COUNT = 20;

/** ヒビ1本の長さのめやす（px） */
export const SHATTER_CRACK_LENGTH = 700;

/** ヒビの線の太さ（px） */
export const SHATTER_CRACK_WIDTH = 1.3;

/** ヒビの線のまわりの光のぼかし具合（px） */
export const SHATTER_CRACK_GLOW_BLUR = 8;

/**
 * ヒビが割れる場所から外へ伸びきるまでの時間（ミリ秒）
 * SHATTER_CRACK_MS より短くする（残りの時間は、伸びきったヒビをそのまま見せる）
 */
export const SHATTER_CRACK_GROW_MS = 250;

/** ヒビの途中から枝分かれする確率（ヒビが1回伸びるごと。0 = 枝分かれしない） */
export const SHATTER_BRANCH_CHANCE = 0.06;

/** 枝分かれしたヒビの長さのめやす（px） */
export const SHATTER_BRANCH_LENGTH = 90;

/**
 * クモの巣のように、となりのヒビどうしを横につなぐヒビの位置（割れる場所からの距離。px）
 * 空の配列 [] にすると、横のヒビは出ない
 */
export const SHATTER_WEB_RADII = [45, 110, 200, 330, 500];

/** 横のヒビを、となりのヒビとのすき間ごとに入れる確率（1 = 全部つなぐ） */
export const SHATTER_WEB_CHANCE = 0.7;

/** 横のヒビのギザギザの大きさ（px） */
export const SHATTER_WEB_ROUGHNESS = 4;

/** 割れる場所に出る、白い衝撃の光の大きさ（半径。px） */
export const SHATTER_IMPACT_RADIUS = 60;

/** 衝撃の光の色 */
export const SHATTER_IMPACT_COLOR = 'rgba(255, 255, 255, 0.85)';

// ---- 破片の形 ----

/** 割れる場所を中心に、ガラスを何方向に切るか（ピザの切り分け数） */
export const SHATTER_SLICES = 16;

/**
 * 割れる場所から外へ向かって、何 px ごとに切るか（輪切りの位置）
 * いちばん外側は画面のすみまで自動で足すので、ここには書かない
 */
export const SHATTER_RING_RADII = [50, 120, 220, 380, 700];

// ---- 破片の動き（60fps で 1 コマあたりの値） ----

/** 破片が外へ飛ぶ速さの最小と最大（px / コマ） */
export const SHATTER_SPEED_MIN = 2;
export const SHATTER_SPEED_MAX = 9;

/** 割れた瞬間に、破片を少し上へはね上げる強さ（px / コマ） */
export const SHATTER_LIFT = 5;

/** 重力（下へ引っぱる強さ。px / コマ²） */
export const SHATTER_GRAVITY = 1.3;

/** 破片がくるくる回る速さの最大（ラジアン / コマ） */
export const SHATTER_SPIN = 0.2;

// ---- くり返し ----

/** 何回か続けて割るときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const SHATTER_REPEAT_INTERVAL_MS = 700;
