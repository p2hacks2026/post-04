// グリッチ・ノイズ演出の設定値

// 演出全体の時間（800ms = 0.8秒）
export const GLITCH_NOISE_DURATION_MS = 800;

// 描画時の基準となる画面サイズ
// 実際の画面サイズに合わせて拡大・縮小する
export const GLITCH_NOISE_BASE_WIDTH = 960;
export const GLITCH_NOISE_BASE_HEIGHT = 540;

// 横線ノイズの本数
// 数値を大きくするとノイズの密度が高くなる
export const GLITCH_NOISE_LINE_COUNT = 1500;

// ノイズの不透明度（0〜1）
// 背景のコードが見えるように0.35に設定
export const GLITCH_NOISE_OPACITY = 0.35;

// グリッチを表現する横長の帯の本数
export const GLITCH_NOISE_BAND_COUNT = 18;

// グリッチ演出全体の強さ（0〜1）
export const GLITCH_NOISE_STRENGTH = 0.5;

// RGBの色ずれを表現する強さ（0〜1）
export const GLITCH_NOISE_RGB_STRENGTH = 0.6;

// RGBの色ずれを表現するための3色
export const GLITCH_NOISE_RGB_COLORS = ['#ff245c', '#20eeb1', '#4169ff'] as const;

// 演出を繰り返す場合の間隔（ミリ秒）
export const GLITCH_NOISE_REPEAT_INTERVAL_MS = 100;
