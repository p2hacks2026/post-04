/**
 * 【このファイルの役割】LightRays（光の筋が差し込む演出）の数値をまとめる場所
 *
 * 見た目の数値は、React Bits の Light Rays の props と同じ意味です。
 * https://reactbits.dev/backgrounds/light-rays
 *
 * 動きは3つに分かれます（合計が LIGHT_RAYS_DURATION_MS）。
 *   1. 光が光源から伸びてくる（LIGHT_RAYS_INTRO_MS）
 *   2. ゆらゆら揺れながらとどまる（LIGHT_RAYS_HOLD_MS）
 *   3. ふわっと消える（LIGHT_RAYS_FADE_OUT_MS）
 *
 * ほかの演出と重ねても邪魔しないように、背景は透明で、光を「足す」だけにしています。
 */

// ── 時間 ──

// 光が光源から伸びてくるまでの時間（ミリ秒）
export const LIGHT_RAYS_INTRO_MS = 1400;

// 伸びきってから、消え始めるまでの時間（ミリ秒）
export const LIGHT_RAYS_HOLD_MS = 1800;

// 消えるのにかかる時間（ミリ秒）
export const LIGHT_RAYS_FADE_OUT_MS = 1200;

// 1回の演出の長さ（ミリ秒）。これがたったら onFinish を呼ぶ
export const LIGHT_RAYS_DURATION_MS =
  LIGHT_RAYS_INTRO_MS + LIGHT_RAYS_HOLD_MS + LIGHT_RAYS_FADE_OUT_MS;

// ── 光の出どころ ──

// 光が出る場所の候補（React Bits の raysOrigin と同じ名前）
export type LightRaysOrigin = 'top-left' | 'top-center' | 'top-right' | 'left' | 'right';

// 光が出る場所
export const LIGHT_RAYS_ORIGIN: LightRaysOrigin = 'top-center';

// 光の色（'#rrggbb'）。薄い金色
export const LIGHT_RAYS_COLOR = '#ffe2a8';

// ── 見た目（React Bits の props と同じ意味） ──

// 揺れる速さ（raysSpeed）
export const LIGHT_RAYS_SPEED = 1;

// 光の広がり。小さいほど細く集まる（lightSpread）
export const LIGHT_RAYS_SPREAD = 0.5;

// 光の筋の長さ（画面の長い辺の何倍まで届くか）（rayLength）
export const LIGHT_RAYS_LENGTH = 3;

// 光の筋の細かさ（rayDensity）
export const LIGHT_RAYS_DENSITY = 1;

// 光の筋のくっきりさ（0 〜 1）（raySharpness）
export const LIGHT_RAYS_SHARPNESS = 0.35;

// 光源のまわりのぼんやりした光の強さ（glow）
export const LIGHT_RAYS_GLOW = 0.6;

// 光の中のもやの濃さ（0 〜 1）（haze）
export const LIGHT_RAYS_HAZE = 0.25;

// 空気の色味（光源の近くは暖かく、遠くは青っぽく）の強さ（0 〜 1）（atmosphere）
export const LIGHT_RAYS_ATMOSPHERE = 1;

// 光全体の強さ（intensity）
export const LIGHT_RAYS_INTENSITY = 1;

// 遠くで光が弱まり始める距離（fadeDistance）
export const LIGHT_RAYS_FADE_DISTANCE = 1;

// 色の鮮やかさ（saturation）
export const LIGHT_RAYS_SATURATION = 1;

// 全体の濃さ（0 〜 1）。ほかの演出の邪魔をしないように、少しだけ薄くしている
export const LIGHT_RAYS_OPACITY = 0.85;

// ── 描く細かさ ──

// 画面の細かさ（devicePixelRatio）の上限。上げるときれいになるが重くなる
export const LIGHT_RAYS_MAX_PIXEL_RATIO = 2;

// 1回に描くピクセル数の上限（React Bits と同じ。大きな画面でも重くならないように）
export const LIGHT_RAYS_PIXEL_BUDGET = 2_400_000;

// 何回か続けて出すときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const LIGHT_RAYS_REPEAT_INTERVAL_MS = 600;
