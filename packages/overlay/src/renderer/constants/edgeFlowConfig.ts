// 外枠を流れる光のエフェクト設定

// 演出時間（1500ms = 1.5秒）
export const EDGE_FLOW_DURATION_MS = 1500;

// 光の強さ（1.0 = 100%）
export const EDGE_FLOW_INTENSITY = 1.0;

// 光の広がり（画面の高さの35%）
export const EDGE_FLOW_WIDTH_RATIO = 0.35;

// 演出中に画面の外枠を何周するか
export const EDGE_FLOW_ROTATIONS = 1.2;

// 残光を構成する光の数
export const EDGE_FLOW_PARTICLE_COUNT = 60;

// 残光を構成する光の間隔
// 数値を大きくすると残光が長くなる
export const EDGE_FLOW_PARTICLE_SPACING = 9;

// 隣り合う光の色相の差
export const EDGE_FLOW_HUE_STEP = 4;

// 演出中に変化する色相の範囲
export const EDGE_FLOW_HUE_SHIFT = 160;

// 光の彩度と明度
export const EDGE_FLOW_SATURATION = 95;
export const EDGE_FLOW_LIGHTNESS = 62;

// 光1つあたりの不透明度の係数
export const EDGE_FLOW_PARTICLE_OPACITY = 0.16;

// 描画時の基準画面サイズ
export const EDGE_FLOW_BASE_WIDTH = 960;
export const EDGE_FLOW_BASE_HEIGHT = 540;

// 演出を繰り返す場合の間隔（ミリ秒）
export const EDGE_FLOW_REPEAT_INTERVAL_MS = 100;
