/**
 * 【このファイルの役割】PushLogo（やかましい PUSH の文字の演出）の文字・色・時間・動きの設定
 *
 * 数値はすべてここにまとめます。PushLogo.tsx・PushLogo.css には数値を書きません。
 * 見た目を調整したいときは、このファイルだけ変えればよい。
 */

// ---- 文字 ----

/** 出す文字（英数字と記号だけ。フォントを英数字だけに切り出しているため） */
export const PUSH_LOGO_TEXT = 'PUSH!!';

/** 文字の大きさ（画面の横幅を 100 としたときの大きさ。20 = 画面の横幅の 20%） */
export const PUSH_LOGO_FONT_SIZE_VW = 20;

// ---- 色 ----

/** 文字の中の色（上 → まん中 → 下のグラデーション） */
export const PUSH_LOGO_FILL_TOP = '#ff8a7a';
export const PUSH_LOGO_FILL_MIDDLE = '#e8141c';
export const PUSH_LOGO_FILL_BOTTOM = '#7a0008';

/** 文字のふち（内側の金色の線） */
export const PUSH_LOGO_GOLD = '#ffd75a';

/** 文字のふち（外側の太い黒っぽい線）と、立体に見せる厚みの色 */
export const PUSH_LOGO_OUTLINE = '#2a0a00';

/** 立体に見せる厚み（影を何枚重ねるか。多いほど分厚く見える） */
export const PUSH_LOGO_DEPTH_LAYERS = 12;

/** 厚みの影1枚ごとに、どれだけ下へずらすか（文字の大きさを 1 としたときの割合） */
export const PUSH_LOGO_DEPTH_STEP_EM = 0.01;

/** 後ろで回る、放射状の光の色 */
export const PUSH_LOGO_RAY_COLOR = 'rgba(255, 220, 120, 0.55)';

/** 放射状の光の本数 */
export const PUSH_LOGO_RAY_COUNT = 24;

/** 飛び散る紙ふぶき・火花の色（この中からランダムに選ぶ） */
export const PUSH_LOGO_PARTICLE_COLORS = ['#ffd75a', '#ffffff', '#ff3b30', '#ffb020'];

// ---- 時間（ミリ秒） ----

/** くるくる回りながら、奥から手前へ飛んでくる時間 */
export const PUSH_LOGO_SPIN_IN_MS = 650;

/** 大きい状態から、ドーンと着地するまでの時間（短いほど勢いよく見える） */
export const PUSH_LOGO_SLAM_MS = 110;

/** 着地して、つぶれて跳ね返って落ち着くまでの時間 */
export const PUSH_LOGO_BOUNCE_MS = 300;

/** 着地したあと、ドクドク脈打ちながら見せておく時間 */
export const PUSH_LOGO_HOLD_MS = 1300;

/** 手前に吹き飛んで消える時間 */
export const PUSH_LOGO_EXIT_MS = 300;

/**
 * 合図から、ドーンと着地するまでの時間
 * 着地に合わせてほかの演出（揺れ・フラッシュ）を出すときに、constants/effectRules.ts の waitMs で使う
 */
export const PUSH_LOGO_LAND_MS = PUSH_LOGO_SPIN_IN_MS + PUSH_LOGO_SLAM_MS;

/** 演出全体の長さ */
export const PUSH_LOGO_DURATION_MS =
  PUSH_LOGO_LAND_MS + PUSH_LOGO_BOUNCE_MS + PUSH_LOGO_HOLD_MS + PUSH_LOGO_EXIT_MS;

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

/** 脈打つときに大きくなる割合（1.06 = 6% 大きくなる） */
export const PUSH_LOGO_PULSE_SCALE = 1.06;

/** 脈打つ間隔 */
export const PUSH_LOGO_PULSE_MS = 220;

/** 着地したときに、文字が自分でガタガタ揺れる大きさ（px）と時間 */
export const PUSH_LOGO_IMPACT_SHAKE_PX = 24;
export const PUSH_LOGO_IMPACT_SHAKE_MS = 350;

/** 着地したときに飛び散る、紙ふぶき・火花の数 */
export const PUSH_LOGO_PARTICLE_COUNT = 140;

/** 紙ふぶき・火花が飛び散る速さの最大（px / コマ） */
export const PUSH_LOGO_PARTICLE_SPEED = 22;

/** 紙ふぶき・火花にかかる重力（px / コマ²） */
export const PUSH_LOGO_PARTICLE_GRAVITY = 0.45;

// ---- くり返し ----

/** 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う */
export const PUSH_LOGO_REPEAT_INTERVAL_MS = 800;
