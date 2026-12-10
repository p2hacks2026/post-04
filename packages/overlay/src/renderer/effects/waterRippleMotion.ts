/**
 * 【このファイルの役割】水の波紋の「いつ・どこに水滴が落ちるか」と「時間の進み方」を決める道具
 *
 * 1回の演出で落ちる水滴は、次の3種類です（どれも constants/waterRippleConfig.ts で調整）。
 *   - 最初の大きな水滴（画面の真ん中あたり）
 *   - 跳ね返った滴が、少し遅れて同じ場所にもう一度落ちる
 *   - まわりに飛び散った小さな滴が、ばらばらの場所・時間に落ちる
 * 大きさのちがう波紋が重なってぶつかることで、本物の水たまりっぽく見えます。
 */
import {
  WATER_RIPPLE_DURATION_MS,
  WATER_RIPPLE_FADE_OUT_MS,
  WATER_RIPPLE_IMPACT_JITTER_RATIO,
  WATER_RIPPLE_MAIN_DROP_RADIUS_PX,
  WATER_RIPPLE_MAIN_DROP_STRENGTH,
  WATER_RIPPLE_MAX_STEPS_PER_FRAME,
  WATER_RIPPLE_REBOUND_DELAY_MS,
  WATER_RIPPLE_REBOUND_RADIUS_PX,
  WATER_RIPPLE_REBOUND_STRENGTH,
  WATER_RIPPLE_SPLASH_COUNT,
  WATER_RIPPLE_SPLASH_DELAY_MAX_MS,
  WATER_RIPPLE_SPLASH_DELAY_MIN_MS,
  WATER_RIPPLE_SPLASH_DISTANCE_MAX_PX,
  WATER_RIPPLE_SPLASH_DISTANCE_MIN_PX,
  WATER_RIPPLE_SPLASH_RADIUS_MAX_PX,
  WATER_RIPPLE_SPLASH_RADIUS_MIN_PX,
  WATER_RIPPLE_SPLASH_STRENGTH_MAX,
  WATER_RIPPLE_SPLASH_STRENGTH_MIN,
  WATER_RIPPLE_STEPS_PER_SEC,
} from '../constants/waterRippleConfig';

// 1秒 = 1000ミリ秒
const MS_PER_SECOND = 1000;

// 画面の真ん中（画面の大きさに対する割合）
const SCREEN_CENTER_RATIO = 0.5;

// 1周（ラジアン）
const FULL_TURN_RAD = Math.PI * 2;

// 水滴1つ
export interface WaterDrop {
  atMs: number; // 演出が始まってから、何ミリ秒後に落ちるか
  x: number; // 落ちる場所（画面の左上からの CSS の px）
  y: number;
  radiusPx: number; // 水滴の大きさ（半径 px）
  strength: number; // 水面をへこませる強さ
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

// 画面の大きさから、この1回で落ちる水滴の一覧を作る（落ちる順に並べる）
export function createWaterDrops(width: number, height: number): WaterDrop[] {
  const centerX =
    width * (SCREEN_CENTER_RATIO + randomBetween(-1, 1) * WATER_RIPPLE_IMPACT_JITTER_RATIO);
  const centerY =
    height * (SCREEN_CENTER_RATIO + randomBetween(-1, 1) * WATER_RIPPLE_IMPACT_JITTER_RATIO);

  const drops: WaterDrop[] = [
    // 最初の大きな水滴
    {
      atMs: 0,
      x: centerX,
      y: centerY,
      radiusPx: WATER_RIPPLE_MAIN_DROP_RADIUS_PX,
      strength: WATER_RIPPLE_MAIN_DROP_STRENGTH,
    },
    // 跳ね返った滴が、同じ場所にもう一度落ちる
    {
      atMs: WATER_RIPPLE_REBOUND_DELAY_MS,
      x: centerX,
      y: centerY,
      radiusPx: WATER_RIPPLE_REBOUND_RADIUS_PX,
      strength: WATER_RIPPLE_REBOUND_STRENGTH,
    },
  ];

  // まわりに飛び散った小さな滴
  for (let i = 0; i < WATER_RIPPLE_SPLASH_COUNT; i++) {
    const angle = Math.random() * FULL_TURN_RAD;
    const distance = randomBetween(
      WATER_RIPPLE_SPLASH_DISTANCE_MIN_PX,
      WATER_RIPPLE_SPLASH_DISTANCE_MAX_PX,
    );
    drops.push({
      atMs: randomBetween(WATER_RIPPLE_SPLASH_DELAY_MIN_MS, WATER_RIPPLE_SPLASH_DELAY_MAX_MS),
      x: centerX + Math.cos(angle) * distance,
      y: centerY + Math.sin(angle) * distance,
      radiusPx: randomBetween(WATER_RIPPLE_SPLASH_RADIUS_MIN_PX, WATER_RIPPLE_SPLASH_RADIUS_MAX_PX),
      strength: randomBetween(WATER_RIPPLE_SPLASH_STRENGTH_MIN, WATER_RIPPLE_SPLASH_STRENGTH_MAX),
    });
  }

  return drops.sort((a, b) => a.atMs - b.atMs);
}

// 経過時間 ageMs までに、水面を何回計算しておくべきか
// （画面の書きかえの速さが変わっても、波の速さが変わらないようにするため）
// ただし1フレームで計算しすぎないよう、前回の回数 doneSteps から増やす数には上限をつける
export function calcTargetSteps(ageMs: number, doneSteps: number): number {
  const ideal = Math.floor((ageMs / MS_PER_SECOND) * WATER_RIPPLE_STEPS_PER_SEC);
  return Math.min(ideal, doneSteps + WATER_RIPPLE_MAX_STEPS_PER_FRAME);
}

// 経過時間 ageMs のときの、全体の濃さ（1 → 最後に 0 へ）
export function calcFadeOpacity(ageMs: number): number {
  const remainingMs = WATER_RIPPLE_DURATION_MS - ageMs;
  return Math.min(1, Math.max(0, remainingMs / WATER_RIPPLE_FADE_OUT_MS));
}
