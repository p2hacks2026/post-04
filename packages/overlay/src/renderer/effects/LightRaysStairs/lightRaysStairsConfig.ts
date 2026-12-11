/**
 * 【このファイルの役割】LightRaysStairs（光へ続く階段の演出）の数値をまとめる場所
 *
 * 光の筋そのものは LightRays（effects/LightRays/）をそのまま使います。
 * 光の色や強さは effects/LightRays/lightRaysConfig.ts で調整してください。
 * ここには、新しく足した「階段」と「雲」の数値だけを書きます。
 *
 * 全体の長さは LightRays と同じ（LIGHT_RAYS_DURATION_MS）です。
 * 光が消えるのに合わせて、階段と雲も消えます。
 *
 * 位置は「画面の左上を 0、右下を 1 とした割合」で書きます。
 */

// ── 時間 ──

// 雲がわき出てくるまでの時間（ミリ秒）
export const STAIRS_CLOUDS_REVEAL_MS = 1400;

// 光が出てから、階段が現れ始めるまでの時間（ミリ秒）
export const STAIRS_DELAY_MS = 300;

// 階段が下から上まで現れきるまでの時間（ミリ秒）
export const STAIRS_RISE_MS = 1900;

// 階段の現れ方の「はじめゆっくり、だんだん速く」の強さ（1 で一定の速さ）
export const STAIRS_RISE_EASE_POWER = 1.4;

// 階段が伸びきったあと、下の段から消え始めるまでの時間（演出の始まりから数えたミリ秒）
export const STAIRS_DISAPPEAR_START_MS = 2500;

// 階段が下から上まで消えきるまでの時間（ミリ秒）
export const STAIRS_DISAPPEAR_MS = 1300;

// 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const LIGHT_RAYS_STAIRS_REPEAT_INTERVAL_MS = 600;

// ── 階段の形 ──

// 階段の行き先（光の中の1点）の位置
export const STAIRS_VANISH_X = 0.5;
export const STAIRS_VANISH_Y = 0.1;

// 階段のいちばん下の位置（1 より大きいと画面の下からはみ出す）
export const STAIRS_BOTTOM_Y = 1.08;

// いちばん下の段の幅の半分（画面の横幅に対する割合）
export const STAIRS_BOTTOM_HALF_WIDTH = 0.3;

// 上に行くほど段が短くなる強さ（1 でふつうの遠近法、大きいほど上が急に短くなる）
export const STAIRS_TAPER = 1.6;

// 段の細かさ（大きいほど段が多い）
export const STAIRS_STEP_DENSITY = 2.2;

// 1段のうち、正面の面（けこみ）の割合。残りが上の面
export const STAIRS_RISER_RATIO = 0.55;

// 上まで現れきったときの段の数（遠い段は光に溶けて見えない）
export const STAIRS_MAX_STEPS = 30;

// 階段の濃さ（0 〜 1）
export const STAIRS_OPACITY = 0.9;

// ── 階段の色（'#rrggbb'） ──

// 段の正面（光を受けたクリーム色）
export const STAIRS_COLOR_FACE = '#f8ebd3';

// 段の上の面（うすいラベンダー）
export const STAIRS_COLOR_TREAD = '#e9def0';

// 段の下のかげ
export const STAIRS_COLOR_SHADOW = '#b7a8cb';

// 段の角のハイライト
export const STAIRS_COLOR_EDGE = '#ffffff';

// ── 雲 ──

// 雲の量（0 でなし、1 でたくさん）
export const STAIRS_CLOUDS_COVERAGE = 0.9;

// うしろの雲の濃さ（0 〜 1）
export const STAIRS_CLOUDS_OPACITY = 0.92;

// 階段の手前にかかる雲の濃さ（0 〜 1）
export const STAIRS_CLOUDS_FRONT_OPACITY = 0.7;

// もこもこの大きさ（大きいほど細かい）
export const STAIRS_CLOUDS_SCALE = 1.8;

// 雲が流れる速さ
export const STAIRS_CLOUDS_DRIFT_SPEED = 0.03;

// 階段のまわりの、雲がない道の広さ（階段の幅の何倍か）
export const STAIRS_CLOUDS_CORRIDOR = 1.15;

// 光のまわりの、雲がない範囲（画面の高さに対する割合）
export const STAIRS_CLOUDS_LIGHT_CLEAR = 0.22;

// まわり（画面のはし）の雲をどれだけ暗くするか（0 〜 1）
export const STAIRS_CLOUDS_EDGE_DARKNESS = 0.7;

// 雲を照らす光の位置。LightRays の 'top-center'（画面の外の上）と同じ場所
export const STAIRS_CLOUDS_LIGHT_X = 0.5;
export const STAIRS_CLOUDS_LIGHT_Y = -0.2;

// ── 雲の色（'#rrggbb'） ──

// 光が当たった面（クリーム）
export const STAIRS_CLOUDS_COLOR_LIT = '#fff4de';

// 中間（ピンク・ピーチ）
export const STAIRS_CLOUDS_COLOR_PINK = '#f3c9c3';

// 左側の影（青っぽい紫）
export const STAIRS_CLOUDS_COLOR_COOL = '#8f97c2';

// 右側の影（赤っぽい紫）
export const STAIRS_CLOUDS_COLOR_WARM = '#b994b6';

// ── 描く細かさ ──

// 画面の細かさ（devicePixelRatio）の上限。雲はぼんやりしているので、少し粗くして軽くしている
export const STAIRS_MAX_PIXEL_RATIO = 1.5;

// 1回に描くピクセル数の上限（大きな画面でも重くならないように。LightRays と同じ）
export const STAIRS_PIXEL_BUDGET = 2_400_000;
