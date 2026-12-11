/**
 * 【このファイルの役割】流れ星と星の「場所・時間・大きさ・色」を決めて、その瞬間の状態を計算する
 *
 * 描くこと（canvas に色を塗ること）はしません。描くのは effects/StarryMeteors/starryMeteorsCanvas.ts です。
 * 調整したい値は effects/StarryMeteors/starryMeteorsConfig.ts にまとめています。
 */
import {
  STARRY_METEORS_ANGLE_DEG,
  STARRY_METEORS_COUNT,
  STARRY_METEORS_DELAY_MAX_MS,
  STARRY_METEORS_DELAY_MIN_MS,
  STARRY_METEORS_DURATION_MAX_MS,
  STARRY_METEORS_DURATION_MIN_MS,
  STARRY_METEORS_FADE_IN_RATIO,
  STARRY_METEORS_FADE_START_RATIO,
  STARRY_METEORS_GLOW_RADIUS_PX,
  STARRY_METEORS_HEAD_RADIUS_PX,
  STARRY_METEORS_HEAD_SCALE_RATE,
  STARRY_METEORS_SCALE,
  STARRY_METEORS_START_X_MARGIN_RATIO,
  STARRY_METEORS_START_Y_MAX_RATIO,
  STARRY_METEORS_START_Y_MIN_RATIO,
  STARRY_METEORS_TAIL_GROW_RATE,
  STARRY_METEORS_TAIL_MAX_RATIO,
  STARRY_METEORS_TAIL_MIN_RATIO,
  STARRY_METEORS_TAIL_PX,
  STARRY_METEORS_TOTAL_MS,
  STARRY_METEORS_TRAVEL_MAX_PX,
  STARRY_METEORS_TRAVEL_MIN_PX,
  STARS_BRIGHT_RADIUS_MAX_PX,
  STARS_BRIGHT_RADIUS_MIN_PX,
  STARS_BRIGHT_RATIO,
  STARS_COUNT,
  STARS_FADE_IN_MS,
  STARS_FADE_OUT_MS,
  STARS_OPACITY_MAX,
  STARS_OPACITY_MIN,
  STARS_RADIUS_MAX_PX,
  STARS_RADIUS_MIN_PX,
  STARS_REFERENCE_HEIGHT_PX,
  STARS_REFERENCE_WIDTH_PX,
  STARS_RGBS,
  STARS_TWINKLE_DEPTH,
  STARS_TWINKLE_PERIOD_MS,
  STARS_TWINKLE_PERIOD_SPREAD,
} from './starryMeteorsConfig';

// 流れ星1本分
export interface StarryMeteor {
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
}

// その瞬間の流れ星の状態
export interface StarryMeteorPose {
  headX: number; // 頭の場所（px）
  headY: number;
  tailX: number; // 尾の先の場所（px）
  tailY: number;
  alpha: number; // 濃さ（0 〜 1）
}

// 星1つ分
export interface TwinkleStar {
  x: number; // 場所（px）
  y: number;
  radiusPx: number; // 半径（px）
  isBright: boolean; // 十字に光る明るい星か
  baseOpacity: number; // 基本の濃さ（0 〜 1）
  periodMs: number; // 瞬き1回の周期（ミリ秒）
  phase: number; // 瞬きのずれ（ラジアン）。星ごとにバラバラに瞬かせる
  rgb: string; // 色 'r,g,b'
}

// 角度の計算に使う数
const DEG_TO_RAD = Math.PI / 180;
const FULL_CIRCLE = Math.PI * 2;

// 尾が本来の長さになるまでの割合（0 〜 1）
const TAIL_GROW_RATIO = STARRY_METEORS_FADE_IN_RATIO * STARRY_METEORS_TAIL_GROW_RATE;

// 基準の画面の広さ（px²）。星の数をこの広さに対する割合で増減する
const STARS_REFERENCE_AREA_PX = STARS_REFERENCE_WIDTH_PX * STARS_REFERENCE_HEIGHT_PX;

// 周期の最小（ミリ秒）。0 で割らないため
const MIN_PERIOD_MS = 1;

/**
 * lo 〜 hi のあいだのランダムな数。random は差し替えられる（テスト用）。
 */
function randomBetween(lo: number, hi: number, random: () => number): number {
  return lo + random() * (hi - lo);
}

/**
 * 0 〜 1 の範囲におさめる。
 */
function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/**
 * この1回で流れる流れ星を、ランダムに決める。
 * width, height は画面の大きさ（CSS の px）。
 */
export function createStarryMeteors(
  width: number,
  height: number,
  random: () => number = Math.random,
): StarryMeteor[] {
  // 進む向き。画面は下が +y なので、sin の符号を逆にする
  const angle = STARRY_METEORS_ANGLE_DEG * DEG_TO_RAD;
  const dirX = Math.cos(angle);
  const dirY = -Math.sin(angle);
  const marginX = width * STARRY_METEORS_START_X_MARGIN_RATIO;

  return Array.from({ length: STARRY_METEORS_COUNT }, () => ({
    // 流れてくる側（左へ流れるなら右側）に少しはみ出したところからも出す
    startX:
      dirX < 0 ? randomBetween(0, width + marginX, random) : randomBetween(-marginX, width, random),
    startY:
      randomBetween(STARRY_METEORS_START_Y_MIN_RATIO, STARRY_METEORS_START_Y_MAX_RATIO, random) *
      height,
    dirX,
    dirY,
    delayMs: randomBetween(STARRY_METEORS_DELAY_MIN_MS, STARRY_METEORS_DELAY_MAX_MS, random),
    durationMs: randomBetween(
      STARRY_METEORS_DURATION_MIN_MS,
      STARRY_METEORS_DURATION_MAX_MS,
      random,
    ),
    travelPx:
      randomBetween(STARRY_METEORS_TRAVEL_MIN_PX, STARRY_METEORS_TRAVEL_MAX_PX, random) *
      STARRY_METEORS_SCALE,
    tailPx:
      STARRY_METEORS_TAIL_PX *
      STARRY_METEORS_SCALE *
      randomBetween(STARRY_METEORS_TAIL_MIN_RATIO, STARRY_METEORS_TAIL_MAX_RATIO, random),
    headRadiusPx:
      STARRY_METEORS_HEAD_RADIUS_PX *
      Math.max(1, STARRY_METEORS_SCALE * STARRY_METEORS_HEAD_SCALE_RATE),
    glowRadiusPx: STARRY_METEORS_GLOW_RADIUS_PX * STARRY_METEORS_SCALE,
  }));
}

/**
 * 演出が始まってからの時間（ミリ秒）から、その瞬間の流れ星の状態を計算する。
 * まだ流れていない・もう流れきったときは null。
 */
export function calcStarryMeteorPose(meteor: StarryMeteor, ageMs: number): StarryMeteorPose | null {
  const progress = (ageMs - meteor.delayMs) / meteor.durationMs;
  if (progress <= 0 || progress >= 1) return null;

  // 出始めはふわっと現れ、道のりの STARRY_METEORS_FADE_START_RATIO から消えていく
  const fadeIn = Math.min(1, progress / STARRY_METEORS_FADE_IN_RATIO);
  const fadeOut =
    progress < STARRY_METEORS_FADE_START_RATIO
      ? 1
      : 1 - (progress - STARRY_METEORS_FADE_START_RATIO) / (1 - STARRY_METEORS_FADE_START_RATIO);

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

/**
 * この1回で出す星を、ランダムに決める。数は画面の広さに合わせて増減する。
 */
export function createTwinkleStars(
  width: number,
  height: number,
  random: () => number = Math.random,
): TwinkleStar[] {
  const count = Math.round((STARS_COUNT * width * height) / STARS_REFERENCE_AREA_PX);
  return Array.from({ length: count }, () => {
    const isBright = random() < STARS_BRIGHT_RATIO;
    const periodMs =
      STARS_TWINKLE_PERIOD_MS *
      randomBetween(1 - STARS_TWINKLE_PERIOD_SPREAD, 1 + STARS_TWINKLE_PERIOD_SPREAD, random);
    return {
      x: randomBetween(0, width, random),
      y: randomBetween(0, height, random),
      radiusPx: isBright
        ? randomBetween(STARS_BRIGHT_RADIUS_MIN_PX, STARS_BRIGHT_RADIUS_MAX_PX, random)
        : randomBetween(STARS_RADIUS_MIN_PX, STARS_RADIUS_MAX_PX, random),
      isBright,
      baseOpacity: isBright
        ? STARS_OPACITY_MAX
        : randomBetween(STARS_OPACITY_MIN, STARS_OPACITY_MAX, random),
      periodMs: Math.max(MIN_PERIOD_MS, periodMs),
      phase: randomBetween(0, FULL_CIRCLE, random),
      rgb: STARS_RGBS[Math.min(STARS_RGBS.length - 1, Math.floor(random() * STARS_RGBS.length))],
    };
  });
}

/**
 * 星ぜんたいの出入りの濃さ（0 〜 1）。始めにふわっと現れ、演出の終わりに合わせて消える。
 */
export function calcStarsEnvelope(ageMs: number): number {
  const fadeIn = ageMs / STARS_FADE_IN_MS;
  const fadeOut = (STARRY_METEORS_TOTAL_MS - ageMs) / STARS_FADE_OUT_MS;
  return clamp01(Math.min(fadeIn, fadeOut));
}

/**
 * 星1つの、その瞬間の濃さ（0 〜 1。出入りの濃さはかける前）。
 */
export function calcStarAlpha(star: TwinkleStar, ageMs: number): number {
  const wave = (1 + Math.sin((ageMs / star.periodMs) * FULL_CIRCLE + star.phase)) / 2; // 0 〜 1
  return star.baseOpacity * (1 - STARS_TWINKLE_DEPTH * wave);
}
