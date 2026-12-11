/**
 * 【このファイルの役割】爪痕の演出（ClawScratch）の「調整用の数値」をまとめる場所
 *
 * チームのルールで、時間や色などの数値をコードの中に直接書くこと（マジックナンバー）は禁止です。
 * 爪痕の見た目や動きを変えたいときは、このファイルの数値だけを変えます。
 *
 * 名前は UPPER_SNAKE_CASE（全部大文字 + アンダーバー）にします。
 */

// ───── 爪の本数と並び方 ─────

// 爪痕の本数
export const CLAW_SCRATCH_COUNT = 3;

// 爪痕どうしの間隔（px）。MIN と MAX の間でランダムに決まる
export const CLAW_SCRATCH_SPACING_MIN_PX = 70;
export const CLAW_SCRATCH_SPACING_MAX_PX = 80;

// 爪痕どうしの、刻み始める時間差（ミリ秒）。0 = 全部同時
export const CLAW_SCRATCH_DELAY_MS = 0;

// ───── 向きと位置 ─────

// 爪痕の向き（度）。0 = 右向き、90 = 下向き。125 は「右上から左下へ」
export const CLAW_SCRATCH_ANGLE_DEG = 125;

// 向きのランダムなずれ（度）。毎回少しだけ角度が変わる
export const CLAW_SCRATCH_ANGLE_JITTER_DEG = 3;

// 爪痕の中心を、画面の真ん中からどれだけずらすか（画面の大きさに対する割合。0 = いつも真ん中）
export const CLAW_SCRATCH_CENTER_JITTER_RATIO = 0.08;

// 並んだ爪痕を、線の方向に前後どれだけずらすか（長さに対する割合）
export const CLAW_SCRATCH_ALONG_JITTER_RATIO = 0.04;

// 爪痕の長さ（画面の対角線に対する割合）。MIN と MAX の間でランダムに決まる
export const CLAW_SCRATCH_LENGTH_MIN_RATIO = 0.6;
export const CLAW_SCRATCH_LENGTH_MAX_RATIO = 0.7;

// 爪らしく弧を描かせる膨らみ（px）。0 でまっすぐ
export const CLAW_SCRATCH_CURVE_PX = 30;

// ───── 溝の形（えぐれ方） ─────

// 溝の太さ（px）。MIN と MAX の間でランダムに決まる
export const CLAW_SCRATCH_WIDTH_MIN_PX = 18;
export const CLAW_SCRATCH_WIDTH_MAX_PX = 26;

// えぐれの強さ（0 〜 1）。壁の明暗・銀のめくれ・落ち影の濃さがまとめて変わる
export const CLAW_SCRATCH_DEPTH = 1;

// 縁や境目の凸凹の強さ（0 = なめらか。大きいほど引き裂いたように荒くなる）
export const CLAW_SCRATCH_ROUGHNESS = 0.55;

// 線全体のガタつき（px）
export const CLAW_SCRATCH_JITTER_PX = 1.6;

// ───── 時間 ─────

// 1本を引き切るまでの時間（ミリ秒）。1200 = 1.2 秒
export const CLAW_SCRATCH_SLASH_MS = 1200;

// 刻み終わってから、消え始めるまでの時間（ミリ秒）
export const CLAW_SCRATCH_HOLD_MS = 1400;

// 消えるのにかかる時間（ミリ秒）
export const CLAW_SCRATCH_FADE_OUT_MS = 700;

// ───── 刻んだ瞬間の演出 ─────

// 刻んだ瞬間の画面の揺れ（px）
export const CLAW_SCRATCH_SHAKE_PX = 14;

// 揺れがおさまる速さ（大きいほど早くおさまる）
export const CLAW_SCRATCH_SHAKE_DECAY_PER_SEC = 14;

// 刻んだ瞬間の白いフラッシュの濃さ（0 〜 1）
export const CLAW_SCRATCH_FLASH_OPACITY = 0.22;

// フラッシュが消える速さ（大きいほど早く消える）
export const CLAW_SCRATCH_FLASH_DECAY_PER_SEC = 10;

// 刃先の光の色（'r,g,b' の形で書く）
export const CLAW_SCRATCH_TIP_COLOR_RGB = '255,140,40';

// 刃先の光の大きさ（半径 px）
export const CLAW_SCRATCH_TIP_RADIUS_PX = 40;

// ───── 画面全体のくすみ ─────

// 画面全体を、金属っぽい灰色にくすませる濃さ（0 = くすませない 〜 1。元は 0.5）
export const CLAW_SCRATCH_TINT_OPACITY = 0;

// ───── その他 ─────

// 高解像度の画面で、canvas の細かさをどこまで上げるか（上げすぎると重くなる）
export const CLAW_SCRATCH_MAX_PIXEL_RATIO = 2;

// 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const CLAW_SCRATCH_REPEAT_INTERVAL_MS = 600;
