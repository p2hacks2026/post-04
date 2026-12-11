/**
 * 【このファイルの役割】StarryMeteors（瞬く星空に白い流れ星が流れる演出）の数値をまとめる場所
 *
 * 流れ星の動きは effects/Meteors（Kouske さん作、Magic UI の Meteors がもと）と同じ作りで、
 * そこに「瞬く星」を足し、尾を白ベースにして、本数と出る範囲を広げています。
 * 元の Meteors はそのまま残しています（こちらは別の演出です）。
 *
 * 星は演出の始めにふわっと現れ、流れ星と一緒に消えます。
 * 背景は透明で光を足すだけなので、ほかの演出と重ねても邪魔をしません。
 */

// ── 流れ星：本数と向き ──

// 1回の演出で流れる本数（元の Meteors は 12）
export const STARRY_METEORS_COUNT = 30;

// 流れる向き（度）。数学の角度で、0 が右、90 が上。215 は「右上から左下へ」
export const STARRY_METEORS_ANGLE_DEG = 215;

// ── 流れ星：時間 ──

// 流れ始めの遅れ（ミリ秒）。1本ずつ、この範囲でランダムに遅れて流れ始める
export const STARRY_METEORS_DELAY_MIN_MS = 0;
export const STARRY_METEORS_DELAY_MAX_MS = 1000;

// 1本が流れきるまでの時間（ミリ秒）
export const STARRY_METEORS_DURATION_MIN_MS = 900;
export const STARRY_METEORS_DURATION_MAX_MS = 1600;

// 演出全体の長さ（ミリ秒）。いちばん遅く始まって、いちばん長く流れる1本が終わるまで
export const STARRY_METEORS_TOTAL_MS = STARRY_METEORS_DELAY_MAX_MS + STARRY_METEORS_DURATION_MAX_MS;

// 道のりのどこから消え始めるか（0 〜 1）
export const STARRY_METEORS_FADE_START_RATIO = 0.7;

// 出始めのどこまでで、ふわっと現れるか（0 〜 1）
export const STARRY_METEORS_FADE_IN_RATIO = 0.08;

// 尾は、ふわっと現れるあいだの何倍の時間で本来の長さになるか
export const STARRY_METEORS_TAIL_GROW_RATE = 2;

// ── 流れ星：大きさ ──

// 大きさの倍率（元の Meteors と同じ）
export const STARRY_METEORS_SCALE = 2.5;

// 流れる距離（px、倍率をかける前）
export const STARRY_METEORS_TRAVEL_MIN_PX = 500;
export const STARRY_METEORS_TRAVEL_MAX_PX = 700;

// 尾の長さ（px、倍率をかける前）。1本ずつ、この倍率の範囲でばらつかせる
export const STARRY_METEORS_TAIL_PX = 50;
export const STARRY_METEORS_TAIL_MIN_RATIO = 0.8;
export const STARRY_METEORS_TAIL_MAX_RATIO = 1.3;

// 尾の太さ（倍率 1 あたりの px）と、細すぎて消えないための最小（px）
export const STARRY_METEORS_TAIL_WIDTH_PX = 0.6;
export const STARRY_METEORS_MIN_TAIL_WIDTH_PX = 1;

// 頭の半径（px）と、倍率がかかったときに大きくなる割合
export const STARRY_METEORS_HEAD_RADIUS_PX = 1;
export const STARRY_METEORS_HEAD_SCALE_RATE = 0.7;

// 頭のまわりのぼんやりした光の半径（倍率 1 あたりの px）
export const STARRY_METEORS_GLOW_RADIUS_PX = 4;

// ── 流れ星：出る場所 ──

// 出始めの高さ（画面の上から何割か）。元の Meteors は 0.35 までだったので、画面の下の方にも出るよう広げている
export const STARRY_METEORS_START_Y_MIN_RATIO = -0.05;
export const STARRY_METEORS_START_Y_MAX_RATIO = 0.8;

// 流れてくる側（左下へ流れるなら右側）に、画面の外へはみ出して出す幅（画面の横幅の何割か）
export const STARRY_METEORS_START_X_MARGIN_RATIO = 0.3;

// ── 流れ星：色（白ベース） ──

// 頭の色（r,g,b）
export const STARRY_METEORS_HEAD_RGB = '255,255,255';

// 尾の色の並び（頭側 → 尾の先）。白から、ほんのり青白くなりながら消える
export const STARRY_METEORS_TAIL_RGBS = ['255,255,255', '235,242,255', '220,232,255'];

// 尾の濃さ（頭側。尾の先に向かって 0 になる）
export const STARRY_METEORS_TAIL_OPACITY = 0.9;

// 頭のまわりの光の濃さ
export const STARRY_METEORS_GLOW_OPACITY = 0.45;

// ── 瞬く星 ──

// 星の数（画面が STARS_REFERENCE_WIDTH_PX × STARS_REFERENCE_HEIGHT_PX のとき。画面の広さに合わせて増減）
export const STARS_COUNT = 220;
export const STARS_REFERENCE_WIDTH_PX = 1920;
export const STARS_REFERENCE_HEIGHT_PX = 1080;

// ふつうの星の半径（px）
export const STARS_RADIUS_MIN_PX = 0.5;
export const STARS_RADIUS_MAX_PX = 1.3;

// 明るい星（十字に光る星）の割合（0 〜 1）と半径（px）
export const STARS_BRIGHT_RATIO = 0.06;
export const STARS_BRIGHT_RADIUS_MIN_PX = 1.4;
export const STARS_BRIGHT_RADIUS_MAX_PX = 2.2;

// 明るい星のまわりの光の半径・十字の光の長さ（星の半径の何倍か）と、まわりの光の濃さ
export const STARS_BRIGHT_GLOW_RATE = 4;
export const STARS_BRIGHT_SPIKE_RATE = 6;
export const STARS_BRIGHT_GLOW_OPACITY = 0.35;

// 十字の光の線の太さ（px）と、瞬きで縮んだときの長さの割合（0 〜 1）
export const STARS_BRIGHT_SPIKE_WIDTH_PX = 1;
export const STARS_BRIGHT_SPIKE_MIN_RATIO = 0.5;

// 星の基本の濃さ（0 〜 1）。明るい星はいつも最大
export const STARS_OPACITY_MIN = 0.45;
export const STARS_OPACITY_MAX = 1;

// 瞬きの強さ（0 = 瞬かない、1 = 一瞬消えるくらい）
export const STARS_TWINKLE_DEPTH = 0.6;

// 瞬き1回の周期（ミリ秒）と、星ごとのばらつき（基準の ±何割か）
export const STARS_TWINKLE_PERIOD_MS = 500;
export const STARS_TWINKLE_PERIOD_SPREAD = 0.8;

// 演出の始めに、ふわっと現れる時間・終わりに消えていく時間（ミリ秒）
export const STARS_FADE_IN_MS = 350;
export const STARS_FADE_OUT_MS = 700;

// 星の色（r,g,b）。ほとんど白で、少しだけ青白い星・黄色っぽい星をまぜる
export const STARS_RGBS = [
  '255,255,255',
  '255,255,255',
  '255,255,255',
  '210,225,255',
  '255,240,215',
];

// ── そのほか ──

// 画面の細かさ（devicePixelRatio）の上限。上げるときれいになるが重くなる
export const STARRY_METEORS_MAX_PIXEL_RATIO = 2;

// 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const STARRY_METEORS_REPEAT_INTERVAL_MS = 500;
