/**
 * 【このファイルの役割】光の筋の「今どのくらい伸びて・どのくらいの濃さか」を時間から計算する
 *
 * 描くこと（WebGL）はしません。描くのは effects/LightRays/lightRaysWebGl.ts です。
 *   1. 伸びてくる … 光源から近い順に、光が見えてくる（React Bits の intro と同じ動き）
 *   2. とどまる   … そのまま揺れる
 *   3. 消える     … 全体の濃さを下げていく
 *
 * 時間は effects/LightRays/lightRaysConfig.ts で調整します。
 */
import { LIGHT_RAYS_FADE_OUT_MS, LIGHT_RAYS_HOLD_MS, LIGHT_RAYS_INTRO_MS } from './lightRaysConfig';

// その瞬間の光の状態（シェーダーにそのまま渡す）
export interface RaysEnvelope {
  revealDepth: number; // 光源からどこまで光が届いているか（画面の長い辺の何倍か）
  revealStrength: number; // 伸びてくるときの明るさ（0 〜 1）
  opacity: number; // 消えるときの濃さ（1 → 0）
}

// 伸びきったときに、光が届く距離（画面の長い辺の何倍か）。React Bits と同じ
const REVEAL_MAX_DEPTH = 2.6;

// 伸び始めの何割の時間で、明るさが最大になるか（React Bits と同じ）
const REVEAL_STRENGTH_RATIO = 0.5;

// 伸びる動きの「はじめ速く、だんだんゆっくり」の強さ（3乗）
const EASE_OUT_POWER = 3;

/**
 * 0 〜 1 の値を、はじめと終わりがなめらかなカーブにする（smootherstep）。
 */
function smoother(value: number): number {
  const x = Math.min(1, Math.max(0, value));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * 演出が始まってからの時間（ミリ秒）から、その瞬間の光の状態を計算する。
 */
export function calcRaysEnvelope(ageMs: number): RaysEnvelope {
  const opening = Math.min(1, Math.max(0, ageMs / LIGHT_RAYS_INTRO_MS));
  const eased = 1 - Math.pow(1 - opening, EASE_OUT_POWER);
  const fadeProgress = (ageMs - LIGHT_RAYS_INTRO_MS - LIGHT_RAYS_HOLD_MS) / LIGHT_RAYS_FADE_OUT_MS;

  return {
    revealDepth: eased * REVEAL_MAX_DEPTH,
    revealStrength: smoother(opening / REVEAL_STRENGTH_RATIO),
    opacity: 1 - smoother(fadeProgress),
  };
}
