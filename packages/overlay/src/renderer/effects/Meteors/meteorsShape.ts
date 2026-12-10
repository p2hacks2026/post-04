/**
 * 【このファイルの役割】流れ星の「場所・時間・大きさ・色」を決めて、その瞬間の位置を計算する
 *
 * 描くこと（canvas に色を塗ること）はしません。描くのは effects/Meteors/meteorsCanvas.ts です。
 * 調整したい値は effects/Meteors/meteorsConfig.ts にまとめています。
 */
import {
  METEORS_ANGLE_DEG,
  METEORS_COUNT,
  METEORS_DELAY_MAX_MS,
  METEORS_DELAY_MIN_MS,
  METEORS_DURATION_MAX_MS,
  METEORS_DURATION_MIN_MS,
  METEORS_FADE_IN_RATIO,
  METEORS_FADE_START_RATIO,
  METEORS_GLOW_RADIUS_PX,
  METEORS_HEAD_RADIUS_PX,
  METEORS_HEAD_SCALE_RATE,
  METEORS_RAINBOW_HUE_SPAN_DEG,
  METEORS_RAINBOW_LIGHTNESS,
  METEORS_RAINBOW_SATURATION,
  METEORS_RAINBOW_STOPS,
  METEORS_SCALE,
  METEORS_START_X_MARGIN_RATIO,
  METEORS_START_Y_MAX_RATIO,
  METEORS_START_Y_MIN_RATIO,
  METEORS_TAIL_MAX_RATIO,
  METEORS_TAIL_MIN_RATIO,
  METEORS_TAIL_PX,
  METEORS_TRAVEL_MAX_PX,
  METEORS_TRAVEL_MIN_PX,
} from './meteorsConfig';

// 流れ星1本分
export interface Meteor {
  startX: number; // 流れ始める場所（px）
  startY: number;
  dirX: number; // 進む向き（長さ 1）
  dirY: number;
  delayMs: number; // 演出が始まってから、流れ始めるまで（ミリ秒）
  durationMs: number; // 流れきるまでの時間（ミリ秒）
  travelPx: number; // 流れる距離（px）
  tailPx: number; // 尾の長さ（px）
  headRadiusPx: number; // 頭の半径（px）
  glowRadiusPx: number; // 頭のまわりの光の半径（px）
  tailRgbs: string[]; // 尾の色の並び（頭側 → 尾の先）。'r,g,b' の形
}

// その瞬間の流れ星の状態
export interface MeteorPose {
  headX: number; // 頭の場所（px）
  headY: number;
  tailX: number; // 尾の先の場所（px）
  tailY: number;
  alpha: number; // 濃さ（0 〜 1）
}

// 角度の計算に使う数
const DEG_TO_RAD = Math.PI / 180;
const FULL_TURN_DEG = 360;

// 色相 → 色 の計算（HSL → RGB）に使う数
const HUE_SECTOR_DEG = 30;
const HUE_SECTORS = 12;
const RGB_OFFSETS = [0, 8, 4]; // 赤・緑・青
const HUE_RAMP_START = 3;
const HUE_RAMP_END = 9;
const COLOR_CHANNEL_MAX = 255;

// 尾は、出始めは短く、ふわっと現れるあいだの2倍の時間で本来の長さになる
const TAIL_GROW_RATIO = METEORS_FADE_IN_RATIO * 2;

/**
 * lo 〜 hi のあいだのランダムな数。
 */
function randomBetween(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

/**
 * 色相（度）から、虹の色 'r,g,b' をつくる（HSL → RGB）。
 */
export function hueToRgbText(hueDeg: number): string {
  const saturation = METEORS_RAINBOW_SATURATION;
  const lightness = METEORS_RAINBOW_LIGHTNESS;
  const amount = saturation * Math.min(lightness, 1 - lightness);
  return RGB_OFFSETS.map((offset) => {
    const k = (offset + hueDeg / HUE_SECTOR_DEG) % HUE_SECTORS;
    const value =
      lightness - amount * Math.max(-1, Math.min(k - HUE_RAMP_START, HUE_RAMP_END - k, 1));
    return Math.round(value * COLOR_CHANNEL_MAX);
  }).join(',');
}

/**
 * 尾の虹色の並びをつくる。startHueDeg から、METEORS_RAINBOW_HUE_SPAN_DEG ぶん色相を回す。
 */
function createRainbowTail(startHueDeg: number): string[] {
  return Array.from({ length: METEORS_RAINBOW_STOPS }, (_, index) =>
    hueToRgbText(
      startHueDeg + (index / (METEORS_RAINBOW_STOPS - 1)) * METEORS_RAINBOW_HUE_SPAN_DEG,
    ),
  );
}

/**
 * この1回で流れる流れ星を、ランダムに決める。
 * width, height は画面の大きさ（CSS の px）。
 */
export function createMeteors(width: number, height: number): Meteor[] {
  // 進む向き。画面は下が +y なので、sin の符号を逆にする
  const angle = METEORS_ANGLE_DEG * DEG_TO_RAD;
  const dirX = Math.cos(angle);
  const dirY = -Math.sin(angle);
  const marginX = width * METEORS_START_X_MARGIN_RATIO;

  return Array.from({ length: METEORS_COUNT }, () => ({
    // 流れてくる側（左へ流れるなら右側）に少しはみ出したところからも出す
    startX: dirX < 0 ? randomBetween(0, width + marginX) : randomBetween(-marginX, width),
    startY: randomBetween(METEORS_START_Y_MIN_RATIO, METEORS_START_Y_MAX_RATIO) * height,
    dirX,
    dirY,
    delayMs: randomBetween(METEORS_DELAY_MIN_MS, METEORS_DELAY_MAX_MS),
    durationMs: randomBetween(METEORS_DURATION_MIN_MS, METEORS_DURATION_MAX_MS),
    travelPx: randomBetween(METEORS_TRAVEL_MIN_PX, METEORS_TRAVEL_MAX_PX) * METEORS_SCALE,
    tailPx:
      METEORS_TAIL_PX *
      METEORS_SCALE *
      randomBetween(METEORS_TAIL_MIN_RATIO, METEORS_TAIL_MAX_RATIO),
    headRadiusPx: METEORS_HEAD_RADIUS_PX * Math.max(1, METEORS_SCALE * METEORS_HEAD_SCALE_RATE),
    glowRadiusPx: METEORS_GLOW_RADIUS_PX * METEORS_SCALE,
    tailRgbs: createRainbowTail(randomBetween(0, FULL_TURN_DEG)),
  }));
}

/**
 * 演出が始まってからの時間（ミリ秒）から、その瞬間の流れ星の状態を計算する。
 * まだ流れていない・もう流れきったときは null。
 */
export function calcMeteorPose(meteor: Meteor, ageMs: number): MeteorPose | null {
  const progress = (ageMs - meteor.delayMs) / meteor.durationMs;
  if (progress <= 0 || progress >= 1) return null;

  // 出始めはふわっと現れ、道のりの METEORS_FADE_START_RATIO から消えていく
  const fadeIn = Math.min(1, progress / METEORS_FADE_IN_RATIO);
  const fadeOut =
    progress < METEORS_FADE_START_RATIO
      ? 1
      : 1 - (progress - METEORS_FADE_START_RATIO) / (1 - METEORS_FADE_START_RATIO);

  const headX = meteor.startX + meteor.dirX * meteor.travelPx * progress;
  const headY = meteor.startY + meteor.dirY * meteor.travelPx * progress;
  const tailLength = meteor.tailPx * Math.min(1, progress / TAIL_GROW_RATIO);

  return {
    headX,
    headY,
    tailX: headX - meteor.dirX * tailLength,
    tailY: headY - meteor.dirY * tailLength,
    alpha: fadeIn * fadeOut,
  };
}
