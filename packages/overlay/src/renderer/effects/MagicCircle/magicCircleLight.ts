/**
 * 【このファイルの役割】光の柱と、突き刺さった瞬間の爆発を描く
 *
 *   - drawFloorBurst()  … 魔法陣と同じ面（床）に描くもの：床が照らされる光・3重の衝撃波
 *   - createBurst()     … 爆発の部品（光の筋・火花・光の粒）の向きや大きさを、ランダムに決める
 *   - drawSkyLight()    … 画面そのままの座標で描くもの：光の柱・白い閃光・光の筋・火花・光の粒
 *
 * 数値は effects/MagicCircle/magicCircleConfig.ts で調整します。
 */
import {
  MAGIC_CIRCLE_BEAM_FADE_MS,
  MAGIC_CIRCLE_BEAM_FALL_MS,
  MAGIC_CIRCLE_BEAM_RGB,
  MAGIC_CIRCLE_BEAM_START_MS,
  MAGIC_CIRCLE_BLOOM_RGB,
  MAGIC_CIRCLE_BOOM,
  MAGIC_CIRCLE_FLASH_MS,
  MAGIC_CIRCLE_MOTE_COUNT,
  MAGIC_CIRCLE_MOTE_MS,
  MAGIC_CIRCLE_SHOCKWAVE_DELAYS_MS,
  MAGIC_CIRCLE_SHOCKWAVE_MS,
  MAGIC_CIRCLE_SHOCKWAVE_REACH,
  MAGIC_CIRCLE_SPARK_COUNT,
  MAGIC_CIRCLE_SPARK_GRAVITY,
  MAGIC_CIRCLE_SPARK_MS,
  MAGIC_CIRCLE_SPARK_SPEED,
  MAGIC_CIRCLE_SPIKE_COUNT,
  MAGIC_CIRCLE_SPIKE_MS,
} from './magicCircleConfig';
import { projectAbove, type CircleLayout } from './magicCircleLayout';
import { easeOut, smooth, type CircleMotion } from './magicCircleMotion';

// 四方へ伸びる光の筋1本
interface Spike {
  angle: number; // 向き（ラジアン）
  length: number; // 長さ（半径の何倍か）
  width: number; // 太さ（px）
}

// 飛び散る火花1つ
interface Spark {
  velocityX: number; // はじめの速さ（px/秒）
  velocityY: number;
  lifeMs: number; // 消えるまでの時間
  size: number; // 太さ（px）
}

// ゆっくり立ちのぼる光の粒1つ
interface Mote {
  offsetX: number; // 魔法陣の中心からの場所（px）
  offsetY: number;
  risePx: number; // のぼる高さ
  delayMs: number; // 爆発から、のぼり始めるまで
  size: number;
}

// 爆発の部品
export interface Burst {
  spikes: Spike[];
  sparks: Spark[];
  motes: Mote[];
}

const FULL_TURN = Math.PI * 2;
const MS_PER_SECOND = 1000;
const WHITE_RGB = '255,255,255';

function randomBetween(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

// ── 爆発の部品のばらつき ──
const SPIKE_ANGLE_JITTER = 0.15;
const SPIKE_LENGTH_MIN = 0.7;
const SPIKE_LENGTH_MAX = 1.5;
const SPIKE_WIDTH_MIN_PX = 2;
const SPIKE_WIDTH_MAX_PX = 6;
const SPARK_SPEED_MIN_RATIO = 0.25;
const SPARK_LIFE_MIN_RATIO = 0.5;
const SPARK_SIZE_MIN_PX = 1;
const SPARK_SIZE_MAX_PX = 2.4;
const SPARK_DOWNWARD_CHANCE = 0.25; // 火花のうち、下向きにも飛ばす割合（ほとんどは上向きに吹き上がる）
const MOTE_SPREAD_RATIO = 0.9; // 光の粒が出る広さ（半径の何倍か）
const MOTE_FLATTEN = 0.4; // 光の粒の出る場所を、床に合わせて縦につぶす
const MOTE_RISE_MIN_PX = 120;
const MOTE_RISE_MAX_PX = 320;
const MOTE_DELAY_MIN_MS = 100;
const MOTE_DELAY_MAX_MS = 500;
const MOTE_SIZE_MIN_PX = 1;
const MOTE_SIZE_MAX_PX = 2.5;

/**
 * 爆発の部品の向きや大きさを、ランダムに決める。
 */
export function createBurst(layout: CircleLayout): Burst {
  return {
    spikes: Array.from({ length: MAGIC_CIRCLE_SPIKE_COUNT }, (_, index) => ({
      angle:
        (index / MAGIC_CIRCLE_SPIKE_COUNT) * FULL_TURN +
        randomBetween(-SPIKE_ANGLE_JITTER, SPIKE_ANGLE_JITTER),
      length: randomBetween(SPIKE_LENGTH_MIN, SPIKE_LENGTH_MAX),
      width: randomBetween(SPIKE_WIDTH_MIN_PX, SPIKE_WIDTH_MAX_PX),
    })),
    sparks: Array.from({ length: MAGIC_CIRCLE_SPARK_COUNT }, () => {
      // 上半分（-π 〜 0）へ吹き上げる。一部だけ下向きにも飛ばす
      const isDownward = Math.random() < SPARK_DOWNWARD_CHANCE;
      const angle = randomBetween(-Math.PI, 0) + (isDownward ? Math.PI * Math.random() : 0);
      const speed = MAGIC_CIRCLE_SPARK_SPEED * randomBetween(SPARK_SPEED_MIN_RATIO, 1);
      return {
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        lifeMs: MAGIC_CIRCLE_SPARK_MS * randomBetween(SPARK_LIFE_MIN_RATIO, 1),
        size: randomBetween(SPARK_SIZE_MIN_PX, SPARK_SIZE_MAX_PX),
      };
    }),
    motes: Array.from({ length: MAGIC_CIRCLE_MOTE_COUNT }, () => {
      const angle = Math.random() * FULL_TURN;
      const distance = Math.sqrt(Math.random()) * layout.radius * MOTE_SPREAD_RATIO;
      return {
        offsetX: Math.cos(angle) * distance,
        offsetY: Math.sin(angle) * distance * MOTE_FLATTEN,
        risePx: randomBetween(MOTE_RISE_MIN_PX, MOTE_RISE_MAX_PX),
        delayMs: randomBetween(MOTE_DELAY_MIN_MS, MOTE_DELAY_MAX_MS),
        size: randomBetween(MOTE_SIZE_MIN_PX, MOTE_SIZE_MAX_PX),
      };
    }),
  };
}

// ── 床の光と衝撃波 ──
const FLOOR_GLOW_REACH = 1.3; // 床が照らされる広さ（半径の何倍か）
const FLOOR_GLOW_DECAY_MS = 500;
const FLOOR_GLOW_CENTER_ALPHA = 0.6;
const FLOOR_GLOW_MIDDLE_ALPHA = 0.35;
const FLOOR_GLOW_MIDDLE_STOP = 0.3;
const SHOCKWAVE_SHRINK_PER_RING = 0.12; // 2つ目・3つ目の衝撃波は、少しずつ小さく
const SHOCKWAVE_ALPHA = 0.9;
const SHOCKWAVE_WIDTH_PX = 14;
const SHOCKWAVE_WIDTH_STEP_PX = 4;
const SHOCKWAVE_GLOW_PX = 20;

/**
 * 魔法陣と同じ面（床）に、照らされる光と衝撃波を描く。
 * context は「魔法陣の中心が原点・CSS の px」になっている前提。
 */
export function drawFloorBurst(
  context: CanvasRenderingContext2D,
  layout: CircleLayout,
  motion: CircleMotion,
): void {
  const { sinceImpactMs, fade } = motion;
  if (sinceImpactMs < 0) return;
  const { radius } = layout;

  // 床が、中心から明るく照らされる
  const floorGlow = Math.exp(-sinceImpactMs / FLOOR_GLOW_DECAY_MS) * MAGIC_CIRCLE_BOOM;
  const glowRadius = radius * FLOOR_GLOW_REACH;
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, glowRadius);
  gradient.addColorStop(
    0,
    `rgba(${WHITE_RGB},${Math.min(1, FLOOR_GLOW_CENTER_ALPHA * floorGlow) * fade})`,
  );
  gradient.addColorStop(
    FLOOR_GLOW_MIDDLE_STOP,
    `rgba(${MAGIC_CIRCLE_BEAM_RGB},${Math.min(1, FLOOR_GLOW_MIDDLE_ALPHA * floorGlow) * fade})`,
  );
  gradient.addColorStop(1, `rgba(${MAGIC_CIRCLE_BLOOM_RGB},0)`);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(0, 0, glowRadius, 0, FULL_TURN);
  context.fill();

  // 衝撃波（3重）。1つ目は白く、2つ目からは青く
  MAGIC_CIRCLE_SHOCKWAVE_DELAYS_MS.forEach((delayMs, index) => {
    const progress = (sinceImpactMs - delayMs) / MAGIC_CIRCLE_SHOCKWAVE_MS;
    if (progress <= 0 || progress >= 1) return;
    const ringRadius =
      easeOut(progress) *
      radius *
      MAGIC_CIRCLE_SHOCKWAVE_REACH *
      (1 - index * SHOCKWAVE_SHRINK_PER_RING);
    const rgb = index === 0 ? WHITE_RGB : MAGIC_CIRCLE_BEAM_RGB;
    context.strokeStyle = `rgba(${rgb},${(1 - progress) * SHOCKWAVE_ALPHA * fade})`;
    context.lineWidth =
      (SHOCKWAVE_WIDTH_PX - index * SHOCKWAVE_WIDTH_STEP_PX) * (1 - progress) * MAGIC_CIRCLE_BOOM +
      1;
    context.shadowColor = `rgb(${MAGIC_CIRCLE_BLOOM_RGB})`;
    context.shadowBlur = SHOCKWAVE_GLOW_PX;
    context.beginPath();
    context.arc(0, 0, ringRadius, 0, FULL_TURN);
    context.stroke();
    context.shadowBlur = 0;
  });
}

// ── 光の柱 ──
const BEAM_LENGTH_RATIO = 1.2; // 柱の長さ（画面の対角線の何倍か。画面の外から来るように）
const BEAM_WIDTH_RATIO = 0.3; // 柱の太さ（半径の何倍か）
const BEAM_SWELL = 1.4; // 突き刺さった瞬間にふくらむ割合
const BEAM_SWELL_DECAY_MS = 120;
const BEAM_SHRINK = 0.7; // 消えるときに細くなる割合
const BEAM_FALL_EASE_POWER = 2.2; // 降りてくる動きの「だんだん速く」の強さ
const BEAM_CORE_ALPHA = 0.95;
const BEAM_EDGE_ALPHA = 0.3;
const BEAM_EDGE_STOPS = [0.35, 0.65];
const BEAM_HALO_WIDTH = 2.6; // 外側のぼんやりした光の太さ（柱の何倍か）
const BEAM_HALO_ALPHA = 0.28;
const BEAM_HEAD_SIZE = 1.8; // 柱の先の光の玉の大きさ（柱の太さの何倍か）
const BEAM_HEAD_ALPHA = 0.95;
const BEAM_HEAD_MIDDLE_ALPHA = 0.45;
const BEAM_HEAD_MIDDLE_STOP = 0.4;

// ── 閃光・光の筋・火花・光の粒 ──
const FLASH_START_SIZE = 0.6; // 閃光の大きさ（半径の何倍か）。ここから広がる
const FLASH_GROW = 1.2;
const FLASH_STOPS: Array<[number, number, string]> = [
  [0, 1, WHITE_RGB],
  [0.25, 0.7, WHITE_RGB],
  [0.6, 0.35, MAGIC_CIRCLE_BEAM_RGB],
];
const SPIKE_GROW_SPEED = 1.6; // 光の筋が伸びきる速さ
const SPIKE_FLATTEN = 0.75; // 光の筋を、床に合わせて少し縦につぶす
const SPIKE_ALPHA = 0.9;
const SPARK_TRAIL_SEC = 0.03; // 火花の尾の長さ（何秒前の場所から線を引くか）
const SPARK_GLOW_SIZE = 2.5;
const SPARK_GLOW_ALPHA = 0.5;
const MOTE_GLOW_SIZE = 4;
const MOTE_MIDDLE_ALPHA = 0.6;
const MOTE_MIDDLE_STOP = 0.3;

/**
 * 光の柱を描く。魔法陣の「真上」の向き（浮いている上の段の真ん中を通る線）にそって降りてくる。
 */
function drawBeam(
  context: CanvasRenderingContext2D,
  layout: CircleLayout,
  motion: CircleMotion,
): void {
  const { ageMs, sinceImpactMs } = motion;
  if (ageMs < MAGIC_CIRCLE_BEAM_START_MS) return;
  const beamFade = sinceImpactMs > 0 ? 1 - smooth(sinceImpactMs / MAGIC_CIRCLE_BEAM_FADE_MS) : 1;
  if (beamFade <= 0) return;

  const { centerX, centerY, radius } = layout;
  const above = projectAbove(layout, radius);
  const angle = Math.atan2(above.x - centerX, centerY - above.y);
  const fullLength = Math.hypot(layout.width, layout.height) * BEAM_LENGTH_RATIO;
  const fallProgress = Math.min(
    1,
    Math.max(0, (ageMs - MAGIC_CIRCLE_BEAM_START_MS) / MAGIC_CIRCLE_BEAM_FALL_MS),
  );
  const headDistance = fullLength * (1 - Math.pow(fallProgress, BEAM_FALL_EASE_POWER));
  const swell =
    sinceImpactMs > 0
      ? 1 +
        BEAM_SWELL * MAGIC_CIRCLE_BOOM * Math.exp(-sinceImpactMs / BEAM_SWELL_DECAY_MS) -
        BEAM_SHRINK * smooth(sinceImpactMs / MAGIC_CIRCLE_BEAM_FADE_MS)
      : 1;
  const width = radius * BEAM_WIDTH_RATIO * swell;
  const beamLength = fullLength - headDistance;

  context.save();
  context.translate(centerX, centerY);
  context.rotate(angle); // ここから先は「上（-y）」が、光の来る向き

  // 柱：真ん中が白く、外へ向かって透明に
  const core = context.createLinearGradient(-width, 0, width, 0);
  core.addColorStop(0, `rgba(${MAGIC_CIRCLE_BEAM_RGB},0)`);
  core.addColorStop(
    BEAM_EDGE_STOPS[0],
    `rgba(${MAGIC_CIRCLE_BEAM_RGB},${BEAM_EDGE_ALPHA * beamFade})`,
  );
  core.addColorStop(0.5, `rgba(${WHITE_RGB},${BEAM_CORE_ALPHA * beamFade})`);
  core.addColorStop(
    BEAM_EDGE_STOPS[1],
    `rgba(${MAGIC_CIRCLE_BEAM_RGB},${BEAM_EDGE_ALPHA * beamFade})`,
  );
  core.addColorStop(1, `rgba(${MAGIC_CIRCLE_BEAM_RGB},0)`);
  context.fillStyle = core;
  context.fillRect(-width, -fullLength, width * 2, beamLength);

  // 外側のぼんやりした光
  const haloWidth = width * BEAM_HALO_WIDTH;
  const halo = context.createLinearGradient(-haloWidth, 0, haloWidth, 0);
  halo.addColorStop(0, `rgba(${MAGIC_CIRCLE_BLOOM_RGB},0)`);
  halo.addColorStop(0.5, `rgba(${MAGIC_CIRCLE_BLOOM_RGB},${BEAM_HALO_ALPHA * beamFade})`);
  halo.addColorStop(1, `rgba(${MAGIC_CIRCLE_BLOOM_RGB},0)`);
  context.fillStyle = halo;
  context.fillRect(-haloWidth, -fullLength, haloWidth * 2, beamLength);

  // 柱の先の、まぶしい光の玉（突き刺さるまで）
  if (sinceImpactMs < 0) {
    const headRadius = width * BEAM_HEAD_SIZE;
    const head = context.createRadialGradient(0, -headDistance, 0, 0, -headDistance, headRadius);
    head.addColorStop(0, `rgba(${WHITE_RGB},${BEAM_HEAD_ALPHA})`);
    head.addColorStop(
      BEAM_HEAD_MIDDLE_STOP,
      `rgba(${MAGIC_CIRCLE_BEAM_RGB},${BEAM_HEAD_MIDDLE_ALPHA})`,
    );
    head.addColorStop(1, `rgba(${MAGIC_CIRCLE_BEAM_RGB},0)`);
    context.fillStyle = head;
    context.beginPath();
    context.arc(0, -headDistance, headRadius, 0, FULL_TURN);
    context.fill();
  }
  context.restore();
}

/**
 * 爆発（白い閃光・光の筋・火花・光の粒）を描く。
 */
function drawExplosion(
  context: CanvasRenderingContext2D,
  layout: CircleLayout,
  burst: Burst,
  motion: CircleMotion,
): void {
  const { sinceImpactMs, fade } = motion;
  const { centerX, centerY, radius } = layout;

  // 白い閃光：真ん中からぱっと広がって消える
  const flashProgress = sinceImpactMs / MAGIC_CIRCLE_FLASH_MS;
  if (flashProgress < 1) {
    const flashRadius =
      radius * (FLASH_START_SIZE + FLASH_GROW * easeOut(flashProgress)) * MAGIC_CIRCLE_BOOM;
    const alpha = (1 - flashProgress) * Math.min(1, MAGIC_CIRCLE_BOOM);
    const flash = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, flashRadius);
    for (const [stop, stopAlpha, rgb] of FLASH_STOPS) {
      flash.addColorStop(stop, `rgba(${rgb},${stopAlpha * alpha})`);
    }
    flash.addColorStop(1, `rgba(${MAGIC_CIRCLE_BLOOM_RGB},0)`);
    context.fillStyle = flash;
    context.beginPath();
    context.arc(centerX, centerY, flashRadius, 0, FULL_TURN);
    context.fill();
  }

  // 四方へ伸びる光の筋
  const spikeProgress = sinceImpactMs / MAGIC_CIRCLE_SPIKE_MS;
  if (spikeProgress < 1) {
    context.lineCap = 'round';
    for (const spike of burst.spikes) {
      const length =
        radius * spike.length * easeOut(spikeProgress * SPIKE_GROW_SPEED) * MAGIC_CIRCLE_BOOM;
      const endX = centerX + Math.cos(spike.angle) * length;
      const endY = centerY + Math.sin(spike.angle) * length * SPIKE_FLATTEN;
      const gradient = context.createLinearGradient(centerX, centerY, endX, endY);
      gradient.addColorStop(0, `rgba(${WHITE_RGB},${(1 - spikeProgress) * SPIKE_ALPHA})`);
      gradient.addColorStop(1, `rgba(${MAGIC_CIRCLE_BEAM_RGB},0)`);
      context.strokeStyle = gradient;
      context.lineWidth = spike.width * (1 - spikeProgress);
      context.beginPath();
      context.moveTo(centerX, centerY);
      context.lineTo(endX, endY);
      context.stroke();
    }
  }

  // 飛び散る火花：勢いよく飛んで、重力で落ちていく（尾を引く）
  const positionAt = (spark: Spark, timeSec: number) => ({
    x: centerX + spark.velocityX * timeSec * MAGIC_CIRCLE_BOOM,
    y:
      centerY +
      (spark.velocityY * timeSec + 0.5 * MAGIC_CIRCLE_SPARK_GRAVITY * timeSec * timeSec) *
        MAGIC_CIRCLE_BOOM,
  });
  const timeSec = sinceImpactMs / MS_PER_SECOND;
  for (const spark of burst.sparks) {
    const progress = sinceImpactMs / spark.lifeMs;
    if (progress >= 1) continue;
    const alpha = (1 - progress) * fade;
    const now = positionAt(spark, timeSec);
    const before = positionAt(spark, timeSec - SPARK_TRAIL_SEC);
    context.strokeStyle = `rgba(${WHITE_RGB},${alpha})`;
    context.lineWidth = spark.size;
    context.beginPath();
    context.moveTo(before.x, before.y);
    context.lineTo(now.x, now.y);
    context.stroke();
    context.fillStyle = `rgba(${MAGIC_CIRCLE_BEAM_RGB},${SPARK_GLOW_ALPHA * alpha})`;
    context.beginPath();
    context.arc(now.x, now.y, spark.size * SPARK_GLOW_SIZE, 0, FULL_TURN);
    context.fill();
  }

  // ゆっくり立ちのぼる光の粒
  for (const mote of burst.motes) {
    const progress = (sinceImpactMs - mote.delayMs) / MAGIC_CIRCLE_MOTE_MS;
    if (progress <= 0 || progress >= 1) continue;
    const alpha = Math.sin(progress * Math.PI) * fade;
    const x = centerX + mote.offsetX;
    const y = centerY + mote.offsetY - mote.risePx * easeOut(progress);
    const glowRadius = mote.size * MOTE_GLOW_SIZE;
    const gradient = context.createRadialGradient(x, y, 0, x, y, glowRadius);
    gradient.addColorStop(0, `rgba(${WHITE_RGB},${alpha})`);
    gradient.addColorStop(
      MOTE_MIDDLE_STOP,
      `rgba(${MAGIC_CIRCLE_BEAM_RGB},${MOTE_MIDDLE_ALPHA * alpha})`,
    );
    gradient.addColorStop(1, `rgba(${MAGIC_CIRCLE_BEAM_RGB},0)`);
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(x, y, glowRadius, 0, FULL_TURN);
    context.fill();
  }
}

/**
 * 光の柱と爆発を描く（画面そのままの座標）。前のフレームの絵は消してから描く。
 * burst は、突き刺さったあとだけ渡す（まだなら null）。
 */
export function drawSkyLight(
  context: CanvasRenderingContext2D,
  layout: CircleLayout,
  motion: CircleMotion,
  burst: Burst | null,
): void {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  context.setTransform(layout.pixelRatio, 0, 0, layout.pixelRatio, 0, 0);
  context.globalCompositeOperation = 'lighter'; // 光を足していく

  drawBeam(context, layout, motion);
  if (burst && motion.sinceImpactMs >= 0) drawExplosion(context, layout, burst, motion);

  context.globalCompositeOperation = 'source-over';
}
