/**
 * 【このファイルの役割】PushLogo（やかましい PUSH の文字の演出）の文字・色・時間・動きの設定
 *
 * 数値はすべてここにまとめます。PushLogo.tsx・PushLogo.css には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 */

// ---- 文字 ----

/** 出す文字（英数字と記号だけ。フォントを英数字だけに切り出しているため） */
export const PUSH_LOGO_TEXT = 'PUSH';

/** 文字の大きさ（画面の横幅を 100 としたときの大きさ。20 = 画面の横幅の 20%） */
export const PUSH_LOGO_FONT_SIZE_VW = 20;

// ---- 色・形 ----
// 文字は、同じ文字を何枚も重ねて作っています（下から順に）：
//   黒い土台 → 銀の厚み → 黒いふち → 金のふち → 細い茶色の線 → 赤い文字 → つや（光の筋）

/** 文字を右に傾ける角度（度）。フォント自体も斜めなので、さらに少し足す */
export const PUSH_LOGO_SKEW_DEG = -8;

/** 赤い文字の色（上から下へのグラデーション）。まん中でパキッと色が切り替わる */
export const PUSH_LOGO_FILL_TOP = '#ff2a2a';
export const PUSH_LOGO_FILL_UPPER = '#d40000';
export const PUSH_LOGO_FILL_LOWER = '#ff1010';
export const PUSH_LOGO_FILL_DEEP = '#b00000';
export const PUSH_LOGO_FILL_BOTTOM = '#2a0000';

/** 金のふち（上から下へ、明るい → 暗い → 明るい → 暗い で金属っぽく見せる） */
export const PUSH_LOGO_GOLD_COLORS = [
  '#fff6c8',
  '#ffd75a',
  '#b8860b',
  '#fff1a8',
  '#d4a017',
  '#7a5200',
];

/** 銀の厚み（上から下へのグラデーション） */
export const PUSH_LOGO_SILVER_COLORS = ['#ffffff', '#e6e6e6', '#9a9a9a', '#5a5a5a'];

/** いちばん外側の黒いふちの色 */
export const PUSH_LOGO_OUTLINE = '#111111';

/** 赤い文字のまわりの、細い茶色の線の色 */
export const PUSH_LOGO_INNER_LINE = '#3b1400';

/** つや（斜めの光の筋と、上半分のてかり）の色 */
export const PUSH_LOGO_GLOSS_STRIPE = 'rgba(255, 255, 255, 0.45)';
export const PUSH_LOGO_GLOSS_TOP = 'rgba(255, 255, 255, 0.35)';

/** ふちの太さ（文字の大きさを 1 としたときの割合） */
export const PUSH_LOGO_OUTLINE_WIDTH_EM = 0.17; // 黒いふち
export const PUSH_LOGO_GOLD_WIDTH_EM = 0.12; // 金のふち
export const PUSH_LOGO_INNER_LINE_WIDTH_EM = 0.03; // 細い茶色の線
export const PUSH_LOGO_SILVER_WIDTH_EM = 0.18; // 銀の厚み
export const PUSH_LOGO_BASE_WIDTH_EM = 0.2; // 黒い土台

/** 文字の左右に作るすき間（斜めの文字がはみ出して、色が欠けないようにするため） */
export const PUSH_LOGO_SIDE_PADDING_EM = 0.3;

/** 銀の厚み・黒い土台を、どれだけ下へずらすか（大きいほど分厚く見える） */
export const PUSH_LOGO_SILVER_OFFSET_EM = 0.07;
export const PUSH_LOGO_BASE_OFFSET_EM = 0.1;

// ---- 時間（ミリ秒） ----

/** くるくる回りながら、奥から手前へ飛んでくる時間 */
export const PUSH_LOGO_SPIN_IN_MS = 650;

/** 大きい状態から、ドーンと着地するまでの時間（短いほど勢いよく見える） */
export const PUSH_LOGO_SLAM_MS = 110;

/** 着地して、つぶれて跳ね返って落ち着くまでの時間 */
export const PUSH_LOGO_BOUNCE_MS = 300;

/** 1回目の着地のあと、もう一度ちょっと跳び上がるまでの時間（上がりきるまで） */
export const PUSH_LOGO_HOP_UP_MS = 280;

/** 跳び上がったところから、もう一度着地するまでの時間 */
export const PUSH_LOGO_HOP_DOWN_MS = 200;

/** 2回目に着地したあと、ドクドク脈打ちながら見せておく時間 */
export const PUSH_LOGO_HOLD_MS = 1000;

/** 手前に吹き飛んで消える時間 */
export const PUSH_LOGO_EXIT_MS = 300;

/**
 * 合図から、ドーンと着地するまでの時間
 * 着地に合わせてほかの演出（フラッシュなど）を出すときに、constants/effectRules.ts の waitMs で使う
 */
export const PUSH_LOGO_LAND_MS = PUSH_LOGO_SPIN_IN_MS + PUSH_LOGO_SLAM_MS;

/** 合図から、ちょっと跳び上がって2回目に着地するまでの時間 */
export const PUSH_LOGO_SECOND_LAND_MS =
  PUSH_LOGO_LAND_MS + PUSH_LOGO_BOUNCE_MS + PUSH_LOGO_HOP_UP_MS + PUSH_LOGO_HOP_DOWN_MS;

/** 演出全体の長さ */
export const PUSH_LOGO_DURATION_MS =
  PUSH_LOGO_SECOND_LAND_MS + PUSH_LOGO_BOUNCE_MS + PUSH_LOGO_HOLD_MS + PUSH_LOGO_EXIT_MS;

// ---- 動き ----

/** 奥行きの強さ（px）。小さいほど、横回転したときの遠近感が強くなる */
export const PUSH_LOGO_PERSPECTIVE_PX = 1200;

/** 飛んでくる間に回る回数 */
export const PUSH_LOGO_SPIN_TURNS = 3;

/** 着地する直前の大きさ（1 = ふつう。大きいほど、手前からドーンと落ちてくる） */
export const PUSH_LOGO_SLAM_FROM_SCALE = 2.8;

/** 着地したときのつぶれ具合（横に広がる・縦に縮む割合） */
export const PUSH_LOGO_SQUASH_X = 1.25;
export const PUSH_LOGO_SQUASH_Y = 0.7;

/** 2回目に跳び上がる高さ（画面の高さを 100 としたときの大きさ） */
export const PUSH_LOGO_HOP_HEIGHT_VH = 12;

/** 跳び上がっている間に、横にくるっと回る回数 */
export const PUSH_LOGO_HOP_SPIN_TURNS = 1;

/** 脈打つときに大きくなる割合（1.06 = 6% 大きくなる） */
export const PUSH_LOGO_PULSE_SCALE = 1.06;

/** 脈打つ間隔 */
export const PUSH_LOGO_PULSE_MS = 220;

/** 着地したときに、文字が自分でガタガタ揺れる大きさ（px）と時間 */
export const PUSH_LOGO_IMPACT_SHAKE_PX = 24;
export const PUSH_LOGO_IMPACT_SHAKE_MS = 350;

// ---- 輝き（着地してから、文字そのものが光る） ----

/** 文字の上を、左から右へ走る光の色 */
export const PUSH_LOGO_SHINE_COLOR = 'rgba(255, 255, 255, 0.9)';

/** 光が文字の上を1回走るのにかかる時間（ミリ秒） */
export const PUSH_LOGO_SHINE_SWEEP_MS = 450;

/** 光が走る間隔（ミリ秒。走り終わってから次が走るまでの待ちを含む） */
export const PUSH_LOGO_SHINE_INTERVAL_MS = 900;

/** 文字のまわりの発光の色 */
export const PUSH_LOGO_GLOW_COLOR = 'rgba(255, 215, 90, 0.95)';

/** 発光の広がり（px）。いちばん弱いとき・いちばん強いとき */
export const PUSH_LOGO_GLOW_MIN_PX = 6;
export const PUSH_LOGO_GLOW_MAX_PX = 28;

/** 発光が強くなって弱くなる、1回分の時間（ミリ秒） */
export const PUSH_LOGO_GLOW_MS = 500;

/** 文字の上でキラッと光る星の数 */
export const PUSH_LOGO_SPARKLE_COUNT = 6;

/** 星の大きさ（文字の大きさを 1 としたときの割合） */
export const PUSH_LOGO_SPARKLE_SIZE_EM = 0.35;

/** 星の色 */
export const PUSH_LOGO_SPARKLE_COLOR = '#ffffff';

/** 星が光って消えるまでの、1回分の時間（ミリ秒） */
export const PUSH_LOGO_SPARKLE_TWINKLE_MS = 600;

// ---- 土ぼこり（着地したときに、文字の足もとから舞い上がる） ----

/** 1回の着地で出る、土ぼこりのかたまりの数 */
export const PUSH_LOGO_DUST_COUNT = 200;

/** 土ぼこりの色（この中からランダムに選ぶ） */
export const PUSH_LOGO_DUST_COLORS = ['#b89a72', '#cbb08a', '#a08060', '#d9c4a3'];

/** 土ぼこりが見えている時間（ミリ秒） */
export const PUSH_LOGO_DUST_LIFE_MS = 1300;

/** 土ぼこりの最初の濃さ（0 〜 1） */
export const PUSH_LOGO_DUST_ALPHA = 0.8;

/** 土ぼこり1つの大きさ（px）。出たときと、消えるときの大きさ（だんだんふくらむ） */
export const PUSH_LOGO_DUST_START_RADIUS_PX = 30;
export const PUSH_LOGO_DUST_END_RADIUS_PX = 150;

/** 土ぼこりが横に広がる速さ・上に舞い上がる速さ（px / コマ）。横の速さを上げると、遠くまで飛び散る */
export const PUSH_LOGO_DUST_SPEED_X = 20;
export const PUSH_LOGO_DUST_SPEED_Y = 10;

/** 土ぼこりが空気にじゃまされて遅くなる割合（1コマごとに、この割合の速さになる）。1 に近いほど、遠くまで飛ぶ */
export const PUSH_LOGO_DUST_DRAG = 0.96;

/**
 * 土ぼこりが出てくる範囲の横幅（文字の横幅を 1 としたときの大きさ）
 * 1 = 文字の幅ぴったり。大きいほど、文字より外側からも出てくる
 */
export const PUSH_LOGO_DUST_SPAWN_WIDTH_RATIO = 1.4;

/** 文字の箱の上から何割のところを「地面」とするか（土ぼこりが出る高さ） */
export const PUSH_LOGO_DUST_GROUND_RATIO = 0.85;

// ---- くり返し ----

/** 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const PUSH_LOGO_REPEAT_INTERVAL_MS = 800;
