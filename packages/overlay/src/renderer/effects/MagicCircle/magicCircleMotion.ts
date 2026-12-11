/**
 * 【このファイルの役割】演出が始まってからの時間で、その瞬間の「光の強さ・ゆれ・上の段の高さ」などを計算する
 *
 * 描くことはしません。時間は effects/MagicCircle/magicCircleConfig.ts で調整します。
 */
import {
  MAGIC_CIRCLE_BOOM,
  MAGIC_CIRCLE_DRAW_MS,
  MAGIC_CIRCLE_FADE_OUT_MS,
  MAGIC_CIRCLE_FADE_START_MS,
  MAGIC_CIRCLE_IMPACT_MS,
  MAGIC_CIRCLE_SHAKE_MS,
  MAGIC_CIRCLE_SHAKE_PX,
  MAGIC_CIRCLE_UPPER_RISE_MS,
  MAGIC_CIRCLE_UPPER_RISE_START_MS,
} from './magicCircleConfig';

// その瞬間の状態
export interface CircleMotion {
  ageMs: number; // 演出が始まってからの時間
  sinceImpactMs: number; // 光が突き刺さってからの時間（まだならマイナス）
  fade: number; // 全体の濃さ（最後に 1 → 0）
  pulse: number; // 突き刺さった瞬間の「ドクン」の強さ（1 → 0）
  glow: number; // 魔法陣の光の強さ（1 がふつう）
  shakePx: number; // ゆれの大きさ（px）
  upperRise: number; // 上の段がせり上がった具合（0 〜 1。爆発の瞬間は 1 をこえて持ち上がる）
  upperScale: number; // 上の段の大きさの倍率（爆発の瞬間に少しふくらむ）
}

// 描かれていくあいだに、光が強まっていく範囲（0.75 → 1）
const GLOW_BASE = 0.75;
const GLOW_DRAW_GAIN = 0.25;

// 突き刺さった瞬間の「ドクン」の強さと、おさまる速さ（ミリ秒）
const PULSE_GLOW_GAIN = 2.2;
const PULSE_DECAY_MS = 380;

// ゆれが、おさまる速さ（ゆれの長さの何分の1で弱まるか）
const SHAKE_DECAY_DIVISOR = 3;

// 爆発の瞬間に、上の段がぐっと持ち上がる高さ（浮く高さに対する割合）と時間
const UPPER_KICK_RATIO = 0.25;
const UPPER_KICK_MS = 500;

// 爆発の瞬間に、上の段がふくらむ割合
const UPPER_SWELL_RATIO = 0.08;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

// 「はじめ速く、だんだんゆっくり」のカーブ
export function easeOut(value: number): number {
  return 1 - Math.pow(1 - clamp01(value), 3);
}

// 「はじめと終わりがなめらか」なカーブ
export function smooth(value: number): number {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
}

/**
 * 演出が始まってからの時間（ミリ秒）から、その瞬間の状態を計算する。
 */
export function calcCircleMotion(ageMs: number): CircleMotion {
  const sinceImpactMs = ageMs - MAGIC_CIRCLE_IMPACT_MS;
  const hasImpacted = sinceImpactMs >= 0;
  const fade = 1 - smooth((ageMs - MAGIC_CIRCLE_FADE_START_MS) / MAGIC_CIRCLE_FADE_OUT_MS);
  const pulse = hasImpacted ? Math.exp(-sinceImpactMs / PULSE_DECAY_MS) : 0;

  const glow =
    (GLOW_BASE +
      GLOW_DRAW_GAIN * smooth(ageMs / MAGIC_CIRCLE_DRAW_MS) +
      PULSE_GLOW_GAIN * pulse * MAGIC_CIRCLE_BOOM) *
    fade;

  const isShaking = hasImpacted && sinceImpactMs < MAGIC_CIRCLE_SHAKE_MS;
  const shakePx = isShaking
    ? MAGIC_CIRCLE_SHAKE_PX *
      MAGIC_CIRCLE_BOOM *
      Math.exp(-sinceImpactMs / (MAGIC_CIRCLE_SHAKE_MS / SHAKE_DECAY_DIVISOR))
    : 0;

  const rise = easeOut((ageMs - MAGIC_CIRCLE_UPPER_RISE_START_MS) / MAGIC_CIRCLE_UPPER_RISE_MS);
  const kick = hasImpacted
    ? Math.sin(Math.min(1, sinceImpactMs / UPPER_KICK_MS) * Math.PI) *
      UPPER_KICK_RATIO *
      MAGIC_CIRCLE_BOOM
    : 0;

  return {
    ageMs,
    sinceImpactMs,
    fade,
    pulse,
    glow,
    shakePx,
    upperRise: rise + kick,
    upperScale: 1 + UPPER_SWELL_RATIO * pulse * MAGIC_CIRCLE_BOOM,
  };
}
