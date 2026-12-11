/**
 * 【このファイルの役割】星と流れ星を canvas に描く道具
 *
 * 形と位置の計算は effects/StarryMeteors/starryMeteorsShape.ts でやって、ここでは「線を引く・塗る」ことだけをします。
 *   - setupStarryMeteorsCanvas() … canvas の大きさを画面に合わせて、描く準備をする（失敗したら null）
 *   - drawStarryMeteorsFrame()   … その瞬間の星と流れ星を全部描く（星が奥、流れ星が手前）
 */
import {
  STARRY_METEORS_GLOW_OPACITY,
  STARRY_METEORS_HEAD_RGB,
  STARRY_METEORS_MAX_PIXEL_RATIO,
  STARRY_METEORS_MIN_TAIL_WIDTH_PX,
  STARRY_METEORS_SCALE,
  STARRY_METEORS_TAIL_OPACITY,
  STARRY_METEORS_TAIL_RGBS,
  STARRY_METEORS_TAIL_WIDTH_PX,
  STARS_BRIGHT_GLOW_OPACITY,
  STARS_BRIGHT_GLOW_RATE,
  STARS_BRIGHT_SPIKE_MIN_RATIO,
  STARS_BRIGHT_SPIKE_RATE,
  STARS_BRIGHT_SPIKE_WIDTH_PX,
} from './starryMeteorsConfig';
import {
  calcStarAlpha,
  calcStarryMeteorPose,
  calcStarsEnvelope,
  type StarryMeteor,
  type TwinkleStar,
} from './starryMeteorsShape';

// 描く準備ができたものをまとめた箱
export interface StarryMeteorsCanvas {
  context: CanvasRenderingContext2D;
  width: number; // 画面の横幅（CSS の px）
  height: number; // 画面の高さ（CSS の px）
}

// 円をぐるっと1周する角度
const FULL_CIRCLE = Math.PI * 2;

// 十字の光の向き（横・縦）
const SPIKE_DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0, 1],
];

// 十字の光のグラデーションの、まん中の位置
const SPIKE_CENTER_STOP = 0.5;

/**
 * canvas の大きさを画面に合わせて、描く準備をする。
 */
export function setupStarryMeteorsCanvas(canvas: HTMLCanvasElement): StarryMeteorsCanvas | null {
  const context = canvas.getContext('2d');
  if (!context) return null;

  const pixelRatio = Math.min(window.devicePixelRatio || 1, STARRY_METEORS_MAX_PIXEL_RATIO);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  // これ以降は、CSS の px の座標で描ける
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  return { context, width, height };
}

/**
 * 星1つを描く。明るい星は、まわりの光と十字の光もつける。
 */
function drawStar(context: CanvasRenderingContext2D, star: TwinkleStar, alpha: number): void {
  const { x, y, radiusPx, rgb } = star;

  if (star.isBright) {
    // まわりのぼんやりした光
    const glowRadius = radiusPx * STARS_BRIGHT_GLOW_RATE;
    const glow = context.createRadialGradient(x, y, 0, x, y, glowRadius);
    glow.addColorStop(0, `rgba(${rgb},${STARS_BRIGHT_GLOW_OPACITY * alpha})`);
    glow.addColorStop(1, `rgba(${rgb},0)`);
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, glowRadius, 0, FULL_CIRCLE);
    context.fill();

    // 十字の光（瞬きに合わせて伸び縮み）
    const spikeLength =
      radiusPx *
      STARS_BRIGHT_SPIKE_RATE *
      (STARS_BRIGHT_SPIKE_MIN_RATIO + (1 - STARS_BRIGHT_SPIKE_MIN_RATIO) * alpha);
    context.lineWidth = STARS_BRIGHT_SPIKE_WIDTH_PX;
    for (const [dx, dy] of SPIKE_DIRECTIONS) {
      const fromX = x - dx * spikeLength;
      const fromY = y - dy * spikeLength;
      const toX = x + dx * spikeLength;
      const toY = y + dy * spikeLength;
      const spike = context.createLinearGradient(fromX, fromY, toX, toY);
      spike.addColorStop(0, `rgba(${rgb},0)`);
      spike.addColorStop(SPIKE_CENTER_STOP, `rgba(${rgb},${alpha})`);
      spike.addColorStop(1, `rgba(${rgb},0)`);
      context.strokeStyle = spike;
      context.beginPath();
      context.moveTo(fromX, fromY);
      context.lineTo(toX, toY);
      context.stroke();
    }
  }

  // 星の本体（点）
  context.fillStyle = `rgba(${rgb},${alpha})`;
  context.beginPath();
  context.arc(x, y, radiusPx, 0, FULL_CIRCLE);
  context.fill();
}

/**
 * 流れ星1本を描く（尾 → 頭のまわりの光 → 頭 の順）。
 */
function drawMeteor(context: CanvasRenderingContext2D, meteor: StarryMeteor, ageMs: number): void {
  const pose = calcStarryMeteorPose(meteor, ageMs);
  if (!pose) return;
  const { headX, headY, tailX, tailY, alpha } = pose;
  const lastIndex = STARRY_METEORS_TAIL_RGBS.length - 1;

  // 尾：頭側から尾の先へ、白からほんのり青白くなりながら、だんだん透明になる線
  const tailGradient = context.createLinearGradient(headX, headY, tailX, tailY);
  STARRY_METEORS_TAIL_RGBS.forEach((rgb, index) => {
    const position = index / lastIndex; // 0 = 頭側、1 = 尾の先
    tailGradient.addColorStop(
      position,
      `rgba(${rgb},${STARRY_METEORS_TAIL_OPACITY * alpha * (1 - position)})`,
    );
  });
  context.strokeStyle = tailGradient;
  context.lineWidth = Math.max(
    STARRY_METEORS_MIN_TAIL_WIDTH_PX,
    STARRY_METEORS_SCALE * STARRY_METEORS_TAIL_WIDTH_PX,
  );
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(headX, headY);
  context.lineTo(tailX, tailY);
  context.stroke();

  // 頭のまわりのぼんやりした光
  const glowRgb = STARRY_METEORS_TAIL_RGBS[0];
  const glowGradient = context.createRadialGradient(
    headX,
    headY,
    0,
    headX,
    headY,
    meteor.glowRadiusPx,
  );
  glowGradient.addColorStop(0, `rgba(${glowRgb},${STARRY_METEORS_GLOW_OPACITY * alpha})`);
  glowGradient.addColorStop(1, `rgba(${glowRgb},0)`);
  context.fillStyle = glowGradient;
  context.beginPath();
  context.arc(headX, headY, meteor.glowRadiusPx, 0, FULL_CIRCLE);
  context.fill();

  // 頭（白く光る点）
  context.fillStyle = `rgba(${STARRY_METEORS_HEAD_RGB},${alpha})`;
  context.beginPath();
  context.arc(headX, headY, meteor.headRadiusPx, 0, FULL_CIRCLE);
  context.fill();
}

/**
 * その瞬間の星と流れ星を全部描く。前のフレームの絵は消して（透明にして）から描く。
 */
export function drawStarryMeteorsFrame(
  starryMeteorsCanvas: StarryMeteorsCanvas,
  stars: TwinkleStar[],
  meteors: StarryMeteor[],
  ageMs: number,
): void {
  const { context, width, height } = starryMeteorsCanvas;
  context.clearRect(0, 0, width, height);

  // 星（奥）
  const envelope = calcStarsEnvelope(ageMs);
  if (envelope > 0) {
    for (const star of stars) drawStar(context, star, calcStarAlpha(star, ageMs) * envelope);
  }

  // 流れ星（手前）
  for (const meteor of meteors) drawMeteor(context, meteor, ageMs);
}
