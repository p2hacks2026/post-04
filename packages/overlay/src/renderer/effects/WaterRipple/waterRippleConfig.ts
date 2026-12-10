/**
 * 【このファイルの役割】水の波紋の演出（WaterRipple）の「調整用の数値」をまとめる場所
 *
 * チームのルールで、時間や色などの数値をコードの中に直接書くこと（マジックナンバー）は禁止です。
 * 波紋の見た目や動きを変えたいときは、このファイルの数値だけを変えます。
 *
 * 名前は UPPER_SNAKE_CASE（全部大文字 + アンダーバー）にします。
 */

// ───── 水面の計算 ─────

// 計算のマス目1つの大きさ（px）。小さいほど細かい波になるが、重くなる
export const WATER_RIPPLE_CELL_PX = 3;

// 1秒に何回、水面を計算するか（多いほど波が速く広がる）
export const WATER_RIPPLE_STEPS_PER_SEC = 100;

// 1フレームで計算する回数の上限（重くて画面の書きかえが遅れたときに、計算がたまりすぎないように）
export const WATER_RIPPLE_MAX_STEPS_PER_FRAME = 8;

// 1回の計算ごとに揺れを弱める割合（1 に近いほど長く残る）
export const WATER_RIPPLE_DAMPING = 0.996;

// マス目1つ分の細かいざらつきを消す強さ（大きいと波がぼやける）
export const WATER_RIPPLE_SMOOTHING = 0.02;

// 画面の端で揺れを吸い取る幅（px）。端ではね返った波が戻ってこないように
export const WATER_RIPPLE_EDGE_FADE_PX = 60;

// ───── 落ちる場所 ─────

// 水滴が落ちる場所を、画面の真ん中からどれだけずらすか（画面の大きさに対する割合。0 = いつも真ん中）
export const WATER_RIPPLE_IMPACT_JITTER_RATIO = 0.1;

// ───── 水滴 ─────

// 最初に落ちる大きな水滴の大きさ（半径 px）と強さ
export const WATER_RIPPLE_MAIN_DROP_RADIUS_PX = 30;
export const WATER_RIPPLE_MAIN_DROP_STRENGTH = 0.5;

// 跳ね返った滴が、同じ場所にもう一度落ちるまでの時間（ミリ秒）と、その大きさ・強さ
export const WATER_RIPPLE_REBOUND_DELAY_MS = 380;
export const WATER_RIPPLE_REBOUND_RADIUS_PX = 16;
export const WATER_RIPPLE_REBOUND_STRENGTH = 0.25;

// まわりに飛び散って落ちる、小さな滴の数
export const WATER_RIPPLE_SPLASH_COUNT = 4;

// 小さな滴が落ちる場所（最初の水滴からの距離 px）
export const WATER_RIPPLE_SPLASH_DISTANCE_MIN_PX = 50;
export const WATER_RIPPLE_SPLASH_DISTANCE_MAX_PX = 150;

// 小さな滴が落ちるまでの時間（ミリ秒）
export const WATER_RIPPLE_SPLASH_DELAY_MIN_MS = 250;
export const WATER_RIPPLE_SPLASH_DELAY_MAX_MS = 800;

// 小さな滴の大きさ（半径 px）と強さ
export const WATER_RIPPLE_SPLASH_RADIUS_MIN_PX = 9;
export const WATER_RIPPLE_SPLASH_RADIUS_MAX_PX = 14;
export const WATER_RIPPLE_SPLASH_STRENGTH_MIN = 0.06;
export const WATER_RIPPLE_SPLASH_STRENGTH_MAX = 0.12;

// ───── 見た目（光の当たり方） ─────

// 水面の傾きを、どれだけ強く明暗に出すか
export const WATER_RIPPLE_SLOPE = 70;

// 光が来る向き（度）。0 = 右から、90 = 下から、-135 = 左上から
export const WATER_RIPPLE_LIGHT_ANGLE_DEG = -135;

// 光の高さ（大きいほど真上から当たり、明暗がやわらかくなる）
export const WATER_RIPPLE_LIGHT_HEIGHT = 0.9;

// 明るい所の濃さ
export const WATER_RIPPLE_HIGHLIGHT = 1.0;

// キラッと光る所の濃さと、その鋭さ（大きいほど小さく鋭く光る）
export const WATER_RIPPLE_SPECULAR = 0.9;
export const WATER_RIPPLE_SHININESS = 70;

// 暗い所の濃さ
export const WATER_RIPPLE_SHADOW = 0.35;

// 明るい所の色（赤・緑・青をそれぞれ 0 〜 1 で書く。ほんのり水色）
export const WATER_RIPPLE_COLOR_RGB: [number, number, number] = [0.86, 0.95, 1.0];

// ───── 時間 ─────

// 演出全体の長さ（ミリ秒）
export const WATER_RIPPLE_DURATION_MS = 4000;

// 最後に消えていくのにかかる時間（ミリ秒）。全体の長さに含まれる
export const WATER_RIPPLE_FADE_OUT_MS = 1000;

// ───── その他 ─────

// 高解像度の画面で、canvas の細かさをどこまで上げるか（上げすぎると重くなる）
export const WATER_RIPPLE_MAX_PIXEL_RATIO = 2;

// 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const WATER_RIPPLE_REPEAT_INTERVAL_MS = 600;
