/**
 * 【このファイルの役割】BranchSwitch（switch したブランチ名をやかましく出す演出）の文字・色・時間・動きの設定
 *
 * 数値はすべてここにまとめます。BranchSwitch.tsx・BranchSwitch.css には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 */

// ---- 文字 ----

/** 上に小さく出す文字 */
export const BRANCH_SWITCH_LABEL_TEXT = 'SWITCH TO';

/** 最後に右下へドンと出す文字 */
export const BRANCH_SWITCH_GO_TEXT = 'GO!!';

/** ブランチ名が届かなかったときに、代わりに出す文字 */
export const BRANCH_SWITCH_FALLBACK_TEXT = 'NEW BRANCH';

/** 文字の大きさ（画面の横幅を 100 としたときの大きさ） */
export const BRANCH_SWITCH_LABEL_FONT_SIZE_VW = 5.4;
export const BRANCH_SWITCH_NAME_FONT_SIZE_VW = 12.5;
export const BRANCH_SWITCH_GO_FONT_SIZE_VW = 9;

/** ブランチ名の横幅の上限（画面の横幅を 1 としたときの割合）。長い名前は、これに収まるまで小さくする */
export const BRANCH_SWITCH_NAME_MAX_WIDTH_RATIO = 0.72;

// ---- 色 ----

/** 上下の黒い帯の色と、帯のふちの赤い線の色 */
export const BRANCH_SWITCH_BAR_COLOR = '#07070c';
export const BRANCH_SWITCH_BAR_EDGE_COLOR = '#e60012';

/** 画面を暗くする色 */
export const BRANCH_SWITCH_DIM_COLOR = 'rgba(5, 3, 15, 0.55)';

/** 名前が着地したときに、後ろではじけるペンキの色（この順に使う） */
export const BRANCH_SWITCH_SPLASH_COLORS = ['#5b1bd6', '#8a2be2', '#c21cff', '#2a0f6b', '#3d5afe'];

/** GO!! のときに、右下ではじけるペンキの色 */
export const BRANCH_SWITCH_SPLASH_GO_COLORS = ['#ff2e88', '#c21cff', '#c21cff'];

/** 後ろで回る放射状の光の色 */
export const BRANCH_SWITCH_RAY_COLOR = 'rgba(190, 150, 255, 0.45)';

/** 横一直線に走る光のまわりの色 */
export const BRANCH_SWITCH_STREAK_GLOW_COLOR = 'rgba(150, 200, 255, 0.9)';

/** ブランチ名のまわりで脈打つ光の色（弱いとき・強いとき） */
export const BRANCH_SWITCH_NAME_GLOW_WEAK = 'rgba(160, 200, 255, 0.5)';
export const BRANCH_SWITCH_NAME_GLOW_STRONG = 'rgba(170, 140, 255, 1)';

/** 飛び散る火花の色と、そのまわりの光の色 */
export const BRANCH_SWITCH_SPARK_COLOR = '#f3eaff';
export const BRANCH_SWITCH_SPARK_GLOW_COLOR = 'rgba(170, 110, 255, 0.95)';

// ---- 時間（ミリ秒。合図からの時刻） ----

/** 上下の黒い帯が、ガシャンと閉じ終わる時刻 */
export const BRANCH_SWITCH_BARS_IN_MS = 200;

/** 「SWITCH TO」が左から飛び込み始める時刻と、飛んでいる時間 */
export const BRANCH_SWITCH_LABEL_AT_MS = 180;
export const BRANCH_SWITCH_LABEL_FLY_MS = 200;

/** ブランチ名が落ち始める時刻と、叩きつけるまでの時間 */
export const BRANCH_SWITCH_NAME_AT_MS = 480;
export const BRANCH_SWITCH_NAME_SLAM_MS = 140;

/** 着地したあとに、赤と青の色ずれが見えている時間 */
export const BRANCH_SWITCH_GLITCH_MS = 160;

/** 「GO!!」がドンと出る時刻 */
export const BRANCH_SWITCH_GO_AT_MS = 1500;

/** 帯が割れて、全部が消え始める時刻と、消えるまでの時間 */
export const BRANCH_SWITCH_OUT_AT_MS = 2250;
export const BRANCH_SWITCH_OUT_MS = 380;

/** 演出全体の長さ */
export const BRANCH_SWITCH_DURATION_MS = BRANCH_SWITCH_OUT_AT_MS + BRANCH_SWITCH_OUT_MS;

/** ブランチ名が着地する時刻（ほかの演出を着地に合わせたいときは、effectRules.ts の waitMs で使う） */
export const BRANCH_SWITCH_LAND_MS = BRANCH_SWITCH_NAME_AT_MS + BRANCH_SWITCH_NAME_SLAM_MS;

/** 光が文字の上を1回走る時間と、次に走るまでの待ち */
export const BRANCH_SWITCH_SHINE_SWEEP_MS = 420;
export const BRANCH_SWITCH_SHINE_GAP_MS = 200;

/** ブランチ名のまわりの光が、強くなって弱くなる1回分の時間 */
export const BRANCH_SWITCH_GLOW_MS = 380;

/** 星がキラッと光って消える1回分の時間 */
export const BRANCH_SWITCH_SPARKLE_TWINKLE_MS = 480;

/** 火花が飛んで消えるまでの時間 */
export const BRANCH_SWITCH_SPARK_FLY_MS = 650;

/** ペンキがはじけて広がりきるまでの時間 */
export const BRANCH_SWITCH_SPLASH_GROW_MS = 200;

/** 画面の揺れの時間 */
export const BRANCH_SWITCH_SHAKE_MS = 320;

// ---- 動き・量 ----

/** 揺れの大きさ（px）。帯が閉じたときは、この半分 */
export const BRANCH_SWITCH_SHAKE_PX = 28;

/** ブランチ名が落ちてくる前の大きさ（1 = ふつう） */
export const BRANCH_SWITCH_NAME_FROM_SCALE = 3.2;

/** ブランチ名が着地したときのつぶれ具合（横に広がる・縦に縮む割合） */
export const BRANCH_SWITCH_SQUASH_X = 1.18;
export const BRANCH_SWITCH_SQUASH_Y = 0.78;

/** 白いフラッシュのいちばん明るいときの濃さ（0 〜 1） */
export const BRANCH_SWITCH_FLASH_OPACITY = 0.7;

/** ブランチ名の上でキラッと光る星の数 */
export const BRANCH_SWITCH_SPARKLE_COUNT = 7;

/** 飛び散る火花の数（半分は着地、半分は GO!! のときに飛ぶ） */
export const BRANCH_SWITCH_SPARK_COUNT = 56;

/**
 * ペンキのしぶきの置き場所と大きさ
 * [横の位置, 縦の位置, 大きさ]。位置はペンキを描く箱（横 1000 × 縦 600）の中での位置
 */
export const BRANCH_SWITCH_SPLASH_BLOBS: [number, number, number][] = [
  [550, 330, 170],
  [750, 270, 95],
  [380, 372, 80],
  [850, 390, 60],
  [250, 270, 55],
];
export const BRANCH_SWITCH_SPLASH_GO_BLOBS: [number, number, number][] = [
  [820, 468, 90],
  [680, 510, 55],
  [930, 372, 45],
];

/** 火花が飛ぶ距離（画面の横幅を 100 としたときの、いちばん近い距離・遠い距離） */
export const BRANCH_SWITCH_SPARK_MIN_DISTANCE_VW = 25;
export const BRANCH_SWITCH_SPARK_MAX_DISTANCE_VW = 60;

/** ペンキ1つのまわりに飛ぶ、小さなしずくの数 */
export const BRANCH_SWITCH_SPLASH_DROPLETS = 14;

// ---- くり返し ----

/** 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const BRANCH_SWITCH_REPEAT_INTERVAL_MS = 1000;
