// 円形スポットライトの演出設定

// 演出時間（2100ms = 2.1秒）
export const FLOOR_LIGHTS_DURATION_MS = 2100;

// ライトの数
export const FLOOR_LIGHTS_COUNT = 6;

// 光の強さ（0.8 = 80%）
export const FLOOR_LIGHTS_INTENSITY = 0.8;

// 円の直径（画面の高さの40%）
export const FLOOR_LIGHTS_SIZE_RATIO = 0.4;

// ライトの基本的な移動速度
export const FLOOR_LIGHTS_CYCLES = 1.15;

// 横方向の移動範囲
export const FLOOR_LIGHTS_HORIZONTAL_RANGE = 0.42;

// 縦方向の移動範囲
export const FLOOR_LIGHTS_VERTICAL_RANGE = 0.39;

// ライトごとの色相
// 赤・黄色・緑・水色・青・紫
export const FLOOR_LIGHTS_HUES = [0, 55, 125, 185, 245, 305] as const;

// 演出中に変化する色相の範囲
export const FLOOR_LIGHTS_HUE_SHIFT = 35;

// 光の彩度と明度
export const FLOOR_LIGHTS_SATURATION = 95;
export const FLOOR_LIGHTS_LIGHTNESS = 65;

// 描画時の基準画面サイズ
export const FLOOR_LIGHTS_BASE_WIDTH = 960;
export const FLOOR_LIGHTS_BASE_HEIGHT = 540;

// 演出を繰り返す場合の間隔（ミリ秒）
export const FLOOR_LIGHTS_REPEAT_INTERVAL_MS = 100;
