// 花火の打ち上げ時間（ミリ秒）
export const FIREWORKS_LAUNCH_DURATION_MS = 1400;

// 花火が開いてから消えるまでの時間（ミリ秒）
export const FIREWORKS_BURST_DURATION_MS = 2500;

// 花火1発あたりの粒子数
export const FIREWORKS_PARTICLE_COUNT = 80;

// 花火が広がる速度（ピクセル/秒）
export const FIREWORKS_MIN_SPEED = 80;
export const FIREWORKS_MAX_SPEED = 240;

// 粒子にかかる重力
export const FIREWORKS_GRAVITY = 120;

// 打ち上げ弾の大きさ
export const FIREWORKS_ROCKET_SIZE = 3;

// 火花の大きさ
export const FIREWORKS_PARTICLE_SIZE = 2.5;

// 花火の色相（HSL）
export const FIREWORKS_HUES = [
  330, // ネオンピンク
  185, // ネオンブルー
  120, // ネオングリーン
  60, // ネオンイエロー
  280, // ネオンパープル
  25, // ネオンオレンジ
  0, // ネオンレッド
];

// 花火が開く高さ（画面上端からの割合）
export const FIREWORKS_TARGET_HEIGHT_RATIO = 0.35;

// Canvasの最大解像度倍率
export const FIREWORKS_MAX_DPR = 2;

// 光の軌跡の太さ（ピクセル）
export const FIREWORKS_TRAIL_WIDTH = 1.5;

// 光の軌跡の長さを調整する倍率
export const FIREWORKS_TRAIL_LENGTH = 6;

// 光の軌跡の不透明度
export const FIREWORKS_TRAIL_OPACITY = 0.5;

// 花火を繰り返す場合の間隔（ミリ秒）
export const FIREWORKS_REPEAT_INTERVAL_MS = 0;

// 1回の演出で打ち上げる花火の数
export const FIREWORKS_COUNT = 5;

// 花火ごとの打ち上げ開始時間の間隔（ミリ秒）
export const FIREWORKS_LAUNCH_INTERVAL_MS = 200;

// 花火の横方向の位置の範囲（画面幅に対する割合）
export const FIREWORKS_MIN_X_RATIO = 0.15;
export const FIREWORKS_MAX_X_RATIO = 0.85;

// 花火の開花位置の高さの範囲（画面高さに対する割合）
export const FIREWORKS_MIN_Y_RATIO = 0.2;
export const FIREWORKS_MAX_Y_RATIO = 0.55;

// 火花の周囲に広がる光の強さ
export const FIREWORKS_PARTICLE_GLOW = 12;

// 光の軌跡の発光の強さ
export const FIREWORKS_TRAIL_GLOW = 8;

// 単色花火が出現する確率
export const FIREWORKS_SINGLE_COLOR_RATE = 0.3;

// 2色花火が出現する確率
export const FIREWORKS_DUAL_COLOR_RATE = 0.4;

// 2色花火における2色目の色相の差
export const FIREWORKS_SECOND_HUE_OFFSET = 120;

// 色相の最大値
export const FIREWORKS_HUE_RANGE = 360;
