/**
 * 【このファイルの役割】ガラスのひび割れ演出（GlassCrack）の「調整用の数値」をまとめる場所
 *
 * チームのルールで、時間や色などの数値をコードの中に直接書くこと（マジックナンバー）は禁止です。
 * ひび割れの見た目や動きを変えたいときは、このファイルの数値だけを変えます。
 *
 * 名前は UPPER_SNAKE_CASE（全部大文字 + アンダーバー）にします。
 */

// ───── 割れる場所 ─────

// 衝撃点（ひびの中心）を、画面の真ん中からどれだけずらすか（画面の大きさに対する割合。0 = いつも真ん中）
export const GLASS_CRACK_IMPACT_JITTER_RATIO = 0.1;

// ───── 放射状のひび（中心から外へ走るひび） ─────

// 本数
export const GLASS_CRACK_RAY_COUNT = 15;

// 向きのばらつき（等間隔からのずれ。ひびどうしの間隔に対する割合）
export const GLASS_CRACK_RAY_ANGLE_JITTER = 0.4;

// ギザギザ1区間の長さ（px）。MIN と MAX の間でランダムに決まる
export const GLASS_CRACK_SEGMENT_MIN_PX = 12;
export const GLASS_CRACK_SEGMENT_MAX_PX = 34;

// 区間ごとの曲がり具合（ラジアン）。大きいほどジグザグになる
export const GLASS_CRACK_BEND_RAD = 0.2;

// ひびごとの走る速さのばらつき（0 = 全部同じ速さ）
export const GLASS_CRACK_RAY_SPEED_JITTER = 0.25;

// ───── 枝分かれ ─────

// 区間ごとに、太めの枝が出る確率（0 〜 1）
export const GLASS_CRACK_BRANCH_CHANCE = 0.07;

// 太めの枝の長さ（px）
export const GLASS_CRACK_BRANCH_LENGTH_MIN_PX = 40;
export const GLASS_CRACK_BRANCH_LENGTH_MAX_PX = 180;

// 区間ごとに、細い毛のようなひびが出る確率（0 〜 1）
export const GLASS_CRACK_HAIRLINE_CHANCE = 0.22;

// 細い毛のようなひびの長さ（px）
export const GLASS_CRACK_HAIRLINE_LENGTH_MIN_PX = 8;
export const GLASS_CRACK_HAIRLINE_LENGTH_MAX_PX = 45;

// ───── ひびの太さ ─────

// 中心付近と、画面の端での基本の太さ（px）
export const GLASS_CRACK_LINE_WIDTH_INNER_PX = 1.9;
export const GLASS_CRACK_LINE_WIDTH_OUTER_PX = 0.9;

// ひびごとに「太い・普通・ごく細い」を選ぶ確率（残りが普通）
export const GLASS_CRACK_THICK_CHANCE = 0.3;
export const GLASS_CRACK_THIN_CHANCE = 0.25;

// 種類ごとの、基本の太さに掛ける倍率（MIN と MAX の間でランダム）
export const GLASS_CRACK_THICK_SCALE_MIN = 1.3;
export const GLASS_CRACK_THICK_SCALE_MAX = 2.1;
export const GLASS_CRACK_NORMAL_SCALE_MIN = 0.7;
export const GLASS_CRACK_NORMAL_SCALE_MAX = 1.15;
export const GLASS_CRACK_THIN_SCALE_MIN = 0.3;
export const GLASS_CRACK_THIN_SCALE_MAX = 0.5;

// 1本の中での太さの揺らぎ（0 = 揺らがない）
export const GLASS_CRACK_WIDTH_WOBBLE = 0.22;

// ───── 同心円状のひび（放射状のひびどうしをつなぐ輪） ─────

// いちばん内側の輪の半径（px）
export const GLASS_CRACK_RING_START_PX = 36;

// 外側の輪へ行くごとに、半径を何倍に広げるか
export const GLASS_CRACK_RING_GROWTH = 1.62;

// 輪の数の上限
export const GLASS_CRACK_RING_MAX = 6;

// 輪の半径のばらつき（半径に対する割合）
export const GLASS_CRACK_RING_JITTER = 0.16;

// 輪の一部が欠ける確率。内側の確率と、外側へ1つ行くごとに足す量
export const GLASS_CRACK_RING_SKIP_BASE = 0.22;
export const GLASS_CRACK_RING_SKIP_GROW = 0.1;

// 輪が中心側へたわむ量（輪の1区間の長さに対する割合）
export const GLASS_CRACK_RING_SAG = 0.14;

// ───── 中心の砕けた部分と、ひび沿いの欠け ─────

// 中心の細かく砕けた部分の半径（px）と、そこに描く短いひびの数
export const GLASS_CRACK_CORE_RADIUS_PX = 26;
export const GLASS_CRACK_CORE_LINE_COUNT = 70;

// 区間ごとに、ガラスの粒が欠けた跡（小さな三角形）ができる確率（0 〜 1）
export const GLASS_CRACK_CHIP_CHANCE = 0.16;

// 欠けができる範囲（中心からの距離 px）
export const GLASS_CRACK_CHIP_RANGE_PX = 260;

// 欠けの大きさ（px）
export const GLASS_CRACK_CHIP_SIZE_MIN_PX = 1.5;
export const GLASS_CRACK_CHIP_SIZE_MAX_PX = 4.5;

// ───── 光り方と色 ─────

// 光が来る向き（度）。この向きに直交するひびほど明るく光る
export const GLASS_CRACK_LIGHT_ANGLE_DEG = -35;

// 区間ごとに、ひびの一部がギラッと光る確率（0 〜 1）
export const GLASS_CRACK_GLINT_CHANCE = 0.1;

// ひびの色（'r,g,b' の形で書く）
export const GLASS_CRACK_LINE_COLOR_RGB = '232,255,250';

// ───── 時間 ─────

// ひびが画面の端まで走る時間（ミリ秒）
export const GLASS_CRACK_SPREAD_MS = 320;

// 割れ終わってから、消え始めるまでの時間（ミリ秒）
export const GLASS_CRACK_HOLD_MS = 1500;

// 消えるのにかかる時間（ミリ秒）
export const GLASS_CRACK_FADE_OUT_MS = 700;

// ───── 割れた瞬間の揺れ ─────

// 割れた瞬間の画面の揺れ（px）
export const GLASS_CRACK_SHAKE_PX = 12;

// 揺れがおさまる速さ（大きいほど早くおさまる）
export const GLASS_CRACK_SHAKE_DECAY_PER_SEC = 12;

// ───── その他 ─────

// 高解像度の画面で、canvas の細かさをどこまで上げるか（上げすぎると重くなる）
export const GLASS_CRACK_MAX_PIXEL_RATIO = 2;

// 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const GLASS_CRACK_REPEAT_INTERVAL_MS = 600;
