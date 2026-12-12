/**
 * 【このファイルの役割】Meteors（虹色の尾の流れ星が流れる演出）の数値をまとめる場所
 *
 * 見た目は Magic UI の Meteors をもとにしています（MIT）。
 * https://magicui.design/docs/components/meteors
 * 原作は小さなカードの背景用なので、画面全体で見えるように大きく・速くしています。
 *
 * 1本ずつ少しずつ遅れて流れ始め、全部が流れきったら演出が終わります。
 * 背景は透明で光を足すだけなので、ほかの演出と重ねても邪魔をしません。
 */

// ── 本数と向き ──

// 1回の演出で流れる本数
export const METEORS_COUNT = 12;

// 流れる向き（度）。数学の角度で、0 が右、90 が上。215 は「右上から左下へ」
export const METEORS_ANGLE_DEG = 215;

// ── 時間 ──

// 流れ始めの遅れ（ミリ秒）。1本ずつ、この範囲でランダムに遅れて流れ始める
export const METEORS_DELAY_MIN_MS = 0;
export const METEORS_DELAY_MAX_MS = 1000;

// 1本が流れきるまでの時間（ミリ秒）
export const METEORS_DURATION_MIN_MS = 900;
export const METEORS_DURATION_MAX_MS = 1600;

// 演出全体の長さ（ミリ秒）。いちばん遅く始まって、いちばん長く流れる1本が終わるまで
export const METEORS_TOTAL_MS = METEORS_DELAY_MAX_MS + METEORS_DURATION_MAX_MS;

// 道のりのどこから消え始めるか（0 〜 1）。原作と同じ 70%
export const METEORS_FADE_START_RATIO = 0.7;

// 出始めのどこまでで、ふわっと現れるか（0 〜 1）。いきなり現れないようにする
export const METEORS_FADE_IN_RATIO = 0.08;

// ── 大きさ ──

// 原作（Magic UI）からの大きさの倍率。画面全体で見えるように大きくしている
export const METEORS_SCALE = 2.5;

// 流れる距離（px、倍率をかける前）。原作は 500px
export const METEORS_TRAVEL_MIN_PX = 500;
export const METEORS_TRAVEL_MAX_PX = 700;

// 尾の長さ（px、倍率をかける前）。原作は 50px。1本ずつ、この倍率の範囲でばらつかせる
export const METEORS_TAIL_PX = 50;
export const METEORS_TAIL_MIN_RATIO = 0.8;
export const METEORS_TAIL_MAX_RATIO = 1.3;

// 尾の太さ（倍率 1 あたりの px）。細すぎて消えないように、最小は 1px
export const METEORS_TAIL_WIDTH_PX = 0.6;

// 頭の半径（px）と、倍率がかかったときに大きくなる割合
export const METEORS_HEAD_RADIUS_PX = 1;
export const METEORS_HEAD_SCALE_RATE = 0.7;

// 頭のまわりのぼんやりした光の半径（倍率 1 あたりの px）
export const METEORS_GLOW_RADIUS_PX = 4;

// ── 出る場所 ──

// 出始めの高さ（画面の上から何割か）。少しだけ画面の上の外からも出す
export const METEORS_START_Y_MIN_RATIO = -0.05;
export const METEORS_START_Y_MAX_RATIO = 0.35;

// 流れてくる側（左下へ流れるなら右側）に、画面の外へはみ出して出す幅（画面の横幅の何割か）
export const METEORS_START_X_MARGIN_RATIO = 0.3;

// ── 色（尾が虹色） ──

// 頭の色（r,g,b）。頭は白く光らせる
export const METEORS_HEAD_RGB = '255,255,255';

// 虹の鮮やかさ（0 〜 1）と明るさ（0 〜 1）。少し淡めにして、ほかの演出とも合わせやすくする
export const METEORS_RAINBOW_SATURATION = 1;
export const METEORS_RAINBOW_LIGHTNESS = 0.68;

// 尾の頭側から先までで、色相を何度ぶん回すか（360 で虹1周）
export const METEORS_RAINBOW_HUE_SPAN_DEG = 300;

// 尾のグラデーションの色の数（多いほどなめらか）
export const METEORS_RAINBOW_STOPS = 7;

// 尾の濃さ（頭側。尾の先に向かって 0 になる）
export const METEORS_TAIL_OPACITY = 0.9;

// 頭のまわりの光の濃さ
export const METEORS_GLOW_OPACITY = 0.45;

// ── そのほか ──

// 画面の細かさ（devicePixelRatio）の上限。上げるときれいになるが重くなる
export const METEORS_MAX_PIXEL_RATIO = 2;

// 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const METEORS_REPEAT_INTERVAL_MS = 500;
