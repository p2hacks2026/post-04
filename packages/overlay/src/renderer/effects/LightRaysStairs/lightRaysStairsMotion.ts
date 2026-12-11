/**
 * 【このファイルの役割】階段と雲の「今どのくらい現れていて・どのくらいの濃さか」を時間から計算する
 *
 * 描くこと（WebGL）はしません。描くのは effects/LightRaysStairs/lightRaysStairsWebGl.ts です。
 *   1. 雲がわき出てくる
 *   2. 階段が下から1段ずつ現れる
 *   3. 階段が連なったら、下の段から1段ずつ消えていく
 *   4. 光（LightRays）が消えるのに合わせて、全部消える
 *
 * 時間は effects/LightRaysStairs/lightRaysStairsConfig.ts で調整します。
 */
import { calcRaysEnvelope } from '../LightRays/lightRaysMotion';
import {
  STAIRS_CLOUDS_REVEAL_MS,
  STAIRS_DELAY_MS,
  STAIRS_DISAPPEAR_MS,
  STAIRS_DISAPPEAR_START_MS,
  STAIRS_MAX_STEPS,
  STAIRS_RISE_EASE_POWER,
  STAIRS_RISE_MS,
} from './lightRaysStairsConfig';

// その瞬間の階段と雲の状態（シェーダーにそのまま渡す）
export interface StairsEnvelope {
  cloudsReveal: number; // 雲のわき出し具合（0 → 1）
  stairsReveal: number; // 下から何段目まで見えているか（小数で、ふわっと出す）
  stairsGone: number; // 下から何段目まで消えたか（小数で、ふわっと消す）
  opacity: number; // 消えるときの濃さ（1 → 0）。光と同じ
}

/**
 * 0 〜 1 の値を、はじめと終わりがなめらかなカーブにする（smootherstep）。
 */
function smoother(value: number): number {
  const x = Math.min(1, Math.max(0, value));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * 0 〜 1 の進み具合を「はじめゆっくり、だんだん速く」にして、段の数に変える。
 * 最後の段まできちんと出しきる（消しきる）ために、1段ぶん多めに進める。
 */
function progressToSteps(progress: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  return Math.pow(clamped, STAIRS_RISE_EASE_POWER) * (STAIRS_MAX_STEPS + 1);
}

/**
 * 演出が始まってからの時間（ミリ秒）から、その瞬間の階段と雲の状態を計算する。
 */
export function calcStairsEnvelope(ageMs: number): StairsEnvelope {
  return {
    cloudsReveal: smoother(ageMs / STAIRS_CLOUDS_REVEAL_MS),
    stairsReveal: progressToSteps((ageMs - STAIRS_DELAY_MS) / STAIRS_RISE_MS),
    stairsGone: progressToSteps((ageMs - STAIRS_DISAPPEAR_START_MS) / STAIRS_DISAPPEAR_MS),
    opacity: calcRaysEnvelope(ageMs).opacity,
  };
}
