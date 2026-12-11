// 四辺発光エフェクトの設定値

// 演出時間（1500ms = 1.5秒）
export const EDGE_GLOW_DURATION_MS = 1500;

// 光の強さ（1.0 = 100%）
export const EDGE_GLOW_INTENSITY = 1.0;

// 光の広がり（画面の高さの35%）
export const EDGE_GLOW_WIDTH_RATIO = 0.35;

// 演出中に変化する色相の範囲
export const EDGE_GLOW_HUE_SHIFT = 160;

// 上・右・下・左それぞれの色相の差
// 四辺で異なる色を表示して虹色を表現する
export const EDGE_GLOW_HUE_OFFSETS = [0, 85, 180, 270] as const;

// 光の彩度
export const EDGE_GLOW_SATURATION = 95;

// 光の明度
export const EDGE_GLOW_LIGHTNESS = 62;

// 演出を繰り返す場合の間隔（ミリ秒）
export const EDGE_GLOW_REPEAT_INTERVAL_MS = 100;
