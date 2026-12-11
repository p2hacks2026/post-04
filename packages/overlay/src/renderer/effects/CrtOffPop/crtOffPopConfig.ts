/**
 * 【このファイルの役割】CrtOffPop（ブラウン管が消えて、最後に「ぷっちゅん」と弾ける暗転）の色・時間・形の設定
 *
 * CrtOff（いずみさん作）をもとにした別の演出です。CrtOff の設定（CrtOff/crtOffConfig.ts）とは別に持っています。
 * 数値はすべてここにまとめます。CrtOffPop.tsx と crtOffPopFlare.ts には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 * （お試し：project-files の prototypes/crt-off-pop.html の「パチスロ風」と同じ値）
 */

// ---- 時間（ミリ秒） ----

/** 画面が上下からつぶれて、横1本の光る線になるまでの時間（CrtOff は 1000） */
export const CRT_POP_SQUASH_MS = 140;

/** 横の線が左右から縮んで、光る点になるまでの時間（CrtOff は 1000） */
export const CRT_POP_SHRINK_MS = 90;

/** 点がキュッと小さく・まぶしくなる時間（ぷっ） */
export const CRT_POP_CHARGE_MS = 60;

/** 弾けてから光が消えるまでの時間（ちゅん） */
export const CRT_POP_BURST_MS = 700;

/** 弾けてから、点そのものが消えるまでの時間（光は CRT_POP_BURST_MS かけて消える） */
export const CRT_POP_DOT_VANISH_MS = 60;

/** 光が消えたあと、真っ暗のまま止めておく時間 */
export const CRT_POP_HOLD_MS = 1600;

/** 真っ暗から、元の画面へ戻る時間 */
export const CRT_POP_RETURN_MS = 900;

/**
 * 演出が始まってから弾けるまでの時間（自動で計算。ここは書き換えない）
 * あとでほかの演出（NeonRing など）を弾ける瞬間に合わせたいときに使う
 * ※ 画面を撮り終わってから動き出すので、effectRules.ts の steps で合わせると少し早くずれることがある
 */
export const CRT_POP_AT_MS = CRT_POP_SQUASH_MS + CRT_POP_SHRINK_MS + CRT_POP_CHARGE_MS;

// ---- 形（つぶれるところ。CrtOff と同じ値） ----

/** 横の線の太さ（画面の高さを 1 としたときの割合） */
export const CRT_POP_LINE_THICKNESS = 0.001;

/** 光る点の幅（画面の横幅を 1 としたときの割合） */
export const CRT_POP_DOT_SIZE = 0.001;

/** ためている間の点の大きさ（px） */
export const CRT_POP_DOT_PX = 3;

// ---- 色・明るさ（つぶれるところ。CrtOff と同じ値） ----

/** 画面が消えたあとの色 */
export const CRT_POP_BACKGROUND_COLOR = '#000';

/** つぶれながら白く光る色 */
export const CRT_POP_GLOW_COLOR = '#fff';

/** つぶれ終わったときの明るさ（1 = そのまま、3 = 3倍まぶしく） */
export const CRT_POP_BRIGHTNESS = 3;

/** 線と点のまわりにぼんやり出る光の大きさ（px） */
export const CRT_POP_GLOW_BLUR_PX = 8;

/** ためている間に、点のまわりの光が何倍に広がるか */
export const CRT_POP_DOT_GLOW_SCALE = 2.2;

/** 線と点のまわりの光の広がり（ぼかしの大きさに対する割合） */
export const CRT_POP_GLOW_SPREAD_RATIO = 0.5;

/** 横の線の太さの最低値（px）。細すぎると見えないため */
export const CRT_POP_LINE_MIN_PX = 2;

/** 横1本の線になるまでの時間のうち、線が光り始めるところ（0〜1） */
export const CRT_POP_SPARK_FADE_IN_START_RATIO = 0.6;

/** 画面を撮れなかったとき（Mac の画面収録の許可が無いときなど）に、写真の代わりに使う色 */
export const CRT_POP_FALLBACK_COLOR = '#333';

// ---- 弾ける光（横一線のピンクの光 ＋ 中心の青白い光 ＋ 放射状の光の筋 ＋ 画面を照らす青いもや） ----

/** 横一線の光の太さ（px） */
export const CRT_POP_FLARE_LINE_PX = 4;

/** 横一線の光の色 */
export const CRT_POP_FLARE_LINE_COLOR = '#ec9cff';

/** 画面全体を照らす青いもやの色 */
export const CRT_POP_HAZE_COLOR = '#1f4fe0';

/** 青いもやの広がり（中心からの半径 px） */
export const CRT_POP_HAZE_RADIUS_PX = 900;

/** 放射状の光の筋の色（中心の光のふちの色にも使う） */
export const CRT_POP_RAY_COLOR = '#8fc4ff';

/** 放射状の光の筋の数 */
export const CRT_POP_RAY_COUNT = 16;

/** 光の筋のいちばん長いときの長さ（px）。1本ずつ 40〜100% の長さでばらつく */
export const CRT_POP_RAY_LENGTH_PX = 560;

/** 光の筋のぼかし（px）。大きいほどふんわりする */
export const CRT_POP_RAY_BLUR_PX = 7;

/** 中心の青白い光のまぶしさ（0〜1） */
export const CRT_POP_CORE_STRENGTH = 1;

/** 中心の青白い光の大きさ（半径 px） */
export const CRT_POP_CORE_RADIUS_PX = 130;

// ---- 弾ける光の動き（弾ける時間 CRT_POP_BURST_MS を 0〜1 としたときの割合） ----

/** パッと広がり終わるところ（0〜1） */
export const CRT_POP_FLARE_GROW_END_RATIO = 0.12;

/** 横一線が端まで伸び終わるところ（0〜1） */
export const CRT_POP_FLARE_LINE_GROW_END_RATIO = 0.1;

/** ここから消え始める（0〜1） */
export const CRT_POP_FLARE_FADE_START_RATIO = 0.25;

/** 消え方のカーブの強さ（1 で一定の速さ、大きいほど最初に早く暗くなる） */
export const CRT_POP_FLARE_FADE_POWER = 1.6;

/** 広がり方のカーブの強さ（大きいほど最初にパッと広がる） */
export const CRT_POP_FLARE_EASE_POWER = 3;

// ---- 弾ける光の細かい形 ----

/** 光の筋の根元・横一線のまん中・中心の光に使う白 */
export const CRT_POP_FLARE_WHITE_COLOR = '#ffffff';

/** 青いもやの最初の大きさ（いちばん広がったときに対する割合） */
export const CRT_POP_HAZE_MIN_RADIUS_RATIO = 0.5;

/** 青いもやの濃さの変わり方 [中心からの位置（0〜1）, 濃さ] */
export const CRT_POP_HAZE_STOPS: readonly (readonly [number, number])[] = [
  [0, 0.8],
  [0.4, 0.4],
  [1, 0.08],
];

/** 光の筋の向きのばらつき（ラジアン） */
export const CRT_POP_RAY_ANGLE_JITTER = 0.35;

/** 光の筋のいちばん短いときの長さ（CRT_POP_RAY_LENGTH_PX に対する割合） */
export const CRT_POP_RAY_MIN_LENGTH_RATIO = 0.4;

/** 光の筋の太さ（角度）の最小と、ばらつきの幅 */
export const CRT_POP_RAY_MIN_SPREAD = 0.02;
export const CRT_POP_RAY_SPREAD_RANGE = 0.05;

/** 光の筋のいちばん暗いときの明るさ（0〜1）。1本ずつここから 1 までばらつく */
export const CRT_POP_RAY_MIN_ALPHA = 0.35;

/** 光の筋の根元（白）の濃さ */
export const CRT_POP_RAY_ROOT_ALPHA = 0.55;

/** 光の筋が白から CRT_POP_RAY_COLOR に変わる位置（0〜1）と、そこでの濃さ */
export const CRT_POP_RAY_COLOR_STOP = 0.2;
export const CRT_POP_RAY_COLOR_ALPHA = 0.35;

/** 横一線が画面の端からはみ出す長さ（px）。端で光が切れて見えないように */
export const CRT_POP_FLARE_LINE_OVERSHOOT_PX = 40;

/** 消えていく間に、横一線がどれだけ細くなるか（0〜1） */
export const CRT_POP_FLARE_LINE_THIN_RATIO = 0.6;

/** 横一線を重ねる 3 枚 [太さの倍率, 濃さ]（外側のにじみ → 芯） */
export const CRT_POP_FLARE_LINE_LAYERS: readonly (readonly [number, number])[] = [
  [8, 0.18],
  [3, 0.45],
  [1, 1],
];

/** 横一線の両はしの、うすくなり始める位置（0〜1）と、そこでの濃さの割合 */
export const CRT_POP_FLARE_LINE_EDGE_STOP = 0.15;
export const CRT_POP_FLARE_LINE_EDGE_ALPHA = 0.8;

/** 横一線のまん中の白い部分の半分の幅（線の長さを 1 としたときの割合） */
export const CRT_POP_FLARE_LINE_WHITE_HALF_WIDTH = 0.05;

/** 中心の光の最初の大きさ（いちばん広がったときに対する割合） */
export const CRT_POP_CORE_MIN_RADIUS_RATIO = 0.4;

/** 中心の光の、白い部分が終わる位置（0〜1）と濃さの割合 */
export const CRT_POP_CORE_WHITE_STOP = 0.12;
export const CRT_POP_CORE_WHITE_ALPHA = 0.85;

/** 中心の光の、CRT_POP_RAY_COLOR に変わる位置（0〜1）と濃さの割合 */
export const CRT_POP_CORE_EDGE_STOP = 0.35;
export const CRT_POP_CORE_EDGE_ALPHA = 0.4;

// ---- くり返し ----

/** 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const CRT_POP_REPEAT_INTERVAL_MS = 3600;
