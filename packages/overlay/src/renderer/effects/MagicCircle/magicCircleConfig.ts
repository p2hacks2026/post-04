/**
 * 【このファイルの役割】MagicCircle（魔法陣に光が降りて爆発する演出）の数値をまとめる場所
 *
 * 魔法陣の形と光り方は esnya/magic-circle-renderer（MIT）の魔法陣をもとにしています。
 * https://github.com/esnya/magic-circle-renderer
 *
 * 流れ（合計が MAGIC_CIRCLE_DURATION_MS）：
 *   1. 下の段の魔法陣が、線を引くように描かれる → 上の段がせり上がって浮かぶ
 *   2. 光の柱が右上から一気に降りてきて、魔法陣の真ん中に突き刺さる
 *   3. 爆発：白い閃光・四方への光の筋・床をはしる衝撃波・火花・ゆれ
 *   4. 光りながら回ったあと、ふわっと消える
 */

// ── 時間（ミリ秒） ──

// 下の段の魔法陣が描かれきるまで
export const MAGIC_CIRCLE_DRAW_MS = 1000;

// 上の段がせり上がり始める時刻と、せり上がるのにかかる時間
export const MAGIC_CIRCLE_UPPER_RISE_START_MS = 550;
export const MAGIC_CIRCLE_UPPER_RISE_MS = 650;

// 光の柱が降り始める時刻と、魔法陣に届くまでの時間（短いほど勢いが出る）
export const MAGIC_CIRCLE_BEAM_START_MS = 1000;
export const MAGIC_CIRCLE_BEAM_FALL_MS = 380;

// 光が突き刺さる（爆発する）時刻
export const MAGIC_CIRCLE_IMPACT_MS = MAGIC_CIRCLE_BEAM_START_MS + MAGIC_CIRCLE_BEAM_FALL_MS;

// 突き刺さったあと、光の柱が消えるまで
export const MAGIC_CIRCLE_BEAM_FADE_MS = 650;

// 爆発のあと、消え始めるまで光り続ける時間
export const MAGIC_CIRCLE_HOLD_AFTER_IMPACT_MS = 1500;

// 消えるのにかかる時間
export const MAGIC_CIRCLE_FADE_OUT_MS = 800;

// 消え始める時刻
export const MAGIC_CIRCLE_FADE_START_MS =
  MAGIC_CIRCLE_IMPACT_MS + MAGIC_CIRCLE_HOLD_AFTER_IMPACT_MS;

// 1回の演出の長さ。これがたったら onFinish を呼ぶ
export const MAGIC_CIRCLE_DURATION_MS = MAGIC_CIRCLE_FADE_START_MS + MAGIC_CIRCLE_FADE_OUT_MS;

// ── 置き方（CSS の 3D で傾ける） ──

// 手前に倒す角度（度）。0 で正面、90 で真横から見た形
export const MAGIC_CIRCLE_TILT_X_DEG = 58;

// 横に向ける角度（度）。プラスにすると、光が右上から来る
export const MAGIC_CIRCLE_TILT_Y_DEG = 24;

// 魔法陣の中心の高さ（画面の上から何割か）
export const MAGIC_CIRCLE_CENTER_Y_RATIO = 0.6;

// 遠近感の強さ（CSS の perspective。小さいほど手前が大きく見える）
export const MAGIC_CIRCLE_PERSPECTIVE_PX = 1100;

// 目線の高さ。魔法陣の中心より、画面の高さの何割ぶん上から見下ろすか
export const MAGIC_CIRCLE_EYE_ABOVE_RATIO = 0.45;

// 魔法陣の大きさ（半径）。画面の横幅の何割か・高さの何割か の小さいほう
export const MAGIC_CIRCLE_RADIUS_WIDTH_RATIO = 0.22;
export const MAGIC_CIRCLE_RADIUS_HEIGHT_RATIO = 0.34;

// 上の段が浮く高さ（半径の何倍か）と、上の段の大きさ（下の段の何倍か）
export const MAGIC_CIRCLE_UPPER_HEIGHT_RATIO = 0.42;
export const MAGIC_CIRCLE_UPPER_SCALE = 0.5;

// 魔法陣を描く canvas の大きさ（半径の何倍か）。衝撃波やにじみがはみ出さないように広め
export const MAGIC_CIRCLE_PLATE_SIZE_RATIO = 3.8;

// ── 爆発 ──

// 爆発の強さ（1 がふつう）。閃光・光の筋・衝撃波・火花・ゆれが、まとめて強くなる
export const MAGIC_CIRCLE_BOOM = 1.6;

// 白い閃光の長さ（ミリ秒）
export const MAGIC_CIRCLE_FLASH_MS = 260;

// 四方へ伸びる光の筋の本数と長さ（ミリ秒）
export const MAGIC_CIRCLE_SPIKE_COUNT = 16;
export const MAGIC_CIRCLE_SPIKE_MS = 480;

// 床をはしる衝撃波（それぞれの遅れ・広がる時間・広がる大きさ＝半径の何倍か）
export const MAGIC_CIRCLE_SHOCKWAVE_DELAYS_MS = [0, 110, 240];
export const MAGIC_CIRCLE_SHOCKWAVE_MS = 750;
export const MAGIC_CIRCLE_SHOCKWAVE_REACH = 1.75;

// 飛び散る火花（数・長さ・速さ px/秒・重力 px/秒²）
export const MAGIC_CIRCLE_SPARK_COUNT = 90;
export const MAGIC_CIRCLE_SPARK_MS = 950;
export const MAGIC_CIRCLE_SPARK_SPEED = 900;
export const MAGIC_CIRCLE_SPARK_GRAVITY = 1400;

// ゆっくり立ちのぼる光の粒（数・長さ）
export const MAGIC_CIRCLE_MOTE_COUNT = 36;
export const MAGIC_CIRCLE_MOTE_MS = 1500;

// 爆発のゆれ（強さ px・長さ ミリ秒）。この演出の中だけがゆれる
export const MAGIC_CIRCLE_SHAKE_PX = 10;
export const MAGIC_CIRCLE_SHAKE_MS = 420;

// ── 色（'r,g,b'） ──

// 魔法陣のくっきりした線（白っぽい青）
export const MAGIC_CIRCLE_LINE_RGB = '205,210,255';

// 魔法陣のうしろのにじみ（濃い青）
export const MAGIC_CIRCLE_BLOOM_RGB = '40,70,255';

// 光の柱・衝撃波・火花のまわり（明るい青）
export const MAGIC_CIRCLE_BEAM_RGB = '170,195,255';

// ── そのほか ──

// 画面の細かさ（devicePixelRatio）の上限。上げるときれいになるが重くなる
export const MAGIC_CIRCLE_MAX_PIXEL_RATIO = 2;

// 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const MAGIC_CIRCLE_REPEAT_INTERVAL_MS = 800;
