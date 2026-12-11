/**
 * 【このファイルの役割】流れ星を canvas に描く道具
 *
 * 形と位置の計算は effects/Meteors/meteorsShape.ts でやって、ここでは「線を引く・塗る」ことだけをします。
 *   - setupMeteorsCanvas()  … canvas の大きさを画面に合わせて、描く準備をする（失敗したら null）
 *   - drawMeteorsFrame()    … その瞬間の流れ星を全部描く
 */
import {
  METEORS_GLOW_OPACITY,
  METEORS_HEAD_RGB,
  METEORS_MAX_PIXEL_RATIO,
  METEORS_SCALE,
  METEORS_TAIL_OPACITY,
  METEORS_TAIL_WIDTH_PX,
} from './meteorsConfig';
import { calcMeteorPose, type Meteor } from './meteorsShape';

// 描く準備ができたものをまとめた箱
export interface MeteorsCanvas {
  context: CanvasRenderingContext2D;
  width: number; // 画面の横幅（CSS の px）
  height: number; // 画面の高さ（CSS の px）
}

// 円をぐるっと1周する角度
const FULL_CIRCLE = Math.PI * 2;

// 尾の線の太さの最小（px）。細すぎると見えなくなるため
const MIN_TAIL_WIDTH_PX = 1;

/**
 * canvas の大きさを画面に合わせて、描く準備をする。
 */
export function setupMeteorsCanvas(canvas: HTMLCanvasElement): MeteorsCanvas | null {
  const context = canvas.getContext('2d');
  if (!context) return null;

  const pixelRatio = Math.min(window.devicePixelRatio || 1, METEORS_MAX_PIXEL_RATIO);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  // これ以降は、CSS の px の座標で描ける
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  return { context, width, height };
}

/**
 * 流れ星1本を描く（尾 → 頭のまわりの光 → 頭 の順）。
 */
function drawMeteor(context: CanvasRenderingContext2D, meteor: Meteor, ageMs: number): void {
  const pose = calcMeteorPose(meteor, ageMs);
  if (!pose) return;
  const { headX, headY, tailX, tailY, alpha } = pose;
  const lastIndex = meteor.tailRgbs.length - 1;

  // 尾：頭側から尾の先へ、虹色に変わりながらだんだん透明になる線
  const tailGradient = context.createLinearGradient(headX, headY, tailX, tailY);
  meteor.tailRgbs.forEach((rgb, index) => {
    const position = index / lastIndex; // 0 = 頭側、1 = 尾の先
    tailGradient.addColorStop(
      position,
      `rgba(${rgb},${METEORS_TAIL_OPACITY * alpha * (1 - position)})`,
    );
  });
  context.strokeStyle = tailGradient;
  context.lineWidth = Math.max(MIN_TAIL_WIDTH_PX, METEORS_SCALE * METEORS_TAIL_WIDTH_PX);
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(headX, headY);
  context.lineTo(tailX, tailY);
  context.stroke();

  // 頭のまわりのぼんやりした光（尾の頭側の色）
  const glowRgb = meteor.tailRgbs[0];
  const glowGradient = context.createRadialGradient(
    headX,
    headY,
    0,
    headX,
    headY,
    meteor.glowRadiusPx,
  );
  glowGradient.addColorStop(0, `rgba(${glowRgb},${METEORS_GLOW_OPACITY * alpha})`);
  glowGradient.addColorStop(1, `rgba(${glowRgb},0)`);
  context.fillStyle = glowGradient;
  context.beginPath();
  context.arc(headX, headY, meteor.glowRadiusPx, 0, FULL_CIRCLE);
  context.fill();

  // 頭（白く光る点）
  context.fillStyle = `rgba(${METEORS_HEAD_RGB},${alpha})`;
  context.beginPath();
  context.arc(headX, headY, meteor.headRadiusPx, 0, FULL_CIRCLE);
  context.fill();
}

/**
 * その瞬間の流れ星を全部描く。前のフレームの絵は消して（透明にして）から描く。
 */
export function drawMeteorsFrame(
  meteorsCanvas: MeteorsCanvas,
  meteors: Meteor[],
  ageMs: number,
): void {
  const { context, width, height } = meteorsCanvas;
  context.clearRect(0, 0, width, height);
  for (const meteor of meteors) drawMeteor(context, meteor, ageMs);
}
