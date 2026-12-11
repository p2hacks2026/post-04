/**
 * 【このファイルの役割】魔法陣1段分を「にじみ（ぼかし）＋くっきりした線」で canvas に描く
 *
 * 魔法陣の線を2枚の裏の canvas に描き分けてから、表の canvas に重ねます。
 *   - line  … 白っぽい細い線（くっきり見える線）
 *   - bloom … 濃い色の太い線。これをぼかして重ねると、光のにじみになる
 * magic-circle-renderer と同じ「ぼかし2枚重ね」の光り方です。
 */
import { MAGIC_CIRCLE_BLOOM_RGB, MAGIC_CIRCLE_LINE_RGB } from './magicCircleConfig';
import type { CircleLayout } from './magicCircleLayout';
import { drawCircleParts, type CircleParts } from './magicCircleShape';

// 1段分の canvas たち
export interface CircleLayer {
  canvas: HTMLCanvasElement; // 画面に出す canvas
  context: CanvasRenderingContext2D;
  lineCanvas: HTMLCanvasElement; // くっきりした線を描く裏の canvas
  lineContext: CanvasRenderingContext2D;
  bloomCanvas: HTMLCanvasElement; // にじみ用の線を描く裏の canvas
  bloomContext: CanvasRenderingContext2D;
}

// 1フレームを描くのに必要な値
export interface LayerFrame {
  parts: CircleParts; // どの模様か
  unit: number; // 半径 1 の長さ（px）
  drawProgress: number; // 描かれていく進み具合
  timeSec: number; // 回転の時間
  glow: number; // 光の強さ（1 がふつう。1 をこえると、さらに大きなにじみを足す）
  alpha: number; // 全体の濃さ（0 〜 1）
}

// 線の太さ（半径 1 に対する割合）。元は「半径 256px のとき 2px と 4px」
const LINE_WIDTH_RATIO = 2 / 256;
const BLOOM_WIDTH_RATIO = 4 / 256;

// にじみのぼかし（px）。大きいぼかし・小さいぼかしの2枚と、強く光ったときだけ足す1枚
const BLOOM_BLUR_WIDE_PX = 22;
const BLOOM_BLUR_NARROW_PX = 10;
const BLOOM_BLUR_EXTRA_PX = 34;

// くっきりした線の濃さ（光が弱いときでも、この割合は見える）
const LINE_MIN_ALPHA = 0.75;

/**
 * 表の canvas から、1段分の canvas たちを用意する（失敗したら null）。
 */
export function createCircleLayer(canvas: HTMLCanvasElement): CircleLayer | null {
  const lineCanvas = document.createElement('canvas');
  const bloomCanvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const lineContext = lineCanvas.getContext('2d');
  const bloomContext = bloomCanvas.getContext('2d');
  if (!context || !lineContext || !bloomContext) return null;
  return { canvas, context, lineCanvas, lineContext, bloomCanvas, bloomContext };
}

/**
 * canvas たちの大きさを、魔法陣の板の大きさに合わせる。
 */
export function resizeCircleLayer(layer: CircleLayer, layout: CircleLayout): void {
  const size = Math.round(layout.plateSize * layout.pixelRatio);
  for (const canvas of [layer.canvas, layer.lineCanvas, layer.bloomCanvas]) {
    canvas.width = size;
    canvas.height = size;
  }
}

// canvas の中身を全部消す（透明にする）
function clearCanvas(context: CanvasRenderingContext2D): void {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
}

/**
 * 1段分の魔法陣を描く。
 * drawOnPlane … 魔法陣と同じ面に描きたいもの（床の光・衝撃波）。中心が原点・CSS の px で描ける
 */
export function renderCircleLayer(
  layer: CircleLayer,
  layout: CircleLayout,
  frame: LayerFrame,
  drawOnPlane?: (context: CanvasRenderingContext2D) => void,
): void {
  const { pixelRatio } = layout;
  const center = (layout.plateSize / 2) * pixelRatio;

  // 1. 裏の canvas に、線とにじみ用の線を描く
  const passes: Array<[CanvasRenderingContext2D, number, string]> = [
    [layer.lineContext, LINE_WIDTH_RATIO, MAGIC_CIRCLE_LINE_RGB],
    [layer.bloomContext, BLOOM_WIDTH_RATIO, MAGIC_CIRCLE_BLOOM_RGB],
  ];
  for (const [context, widthRatio, rgb] of passes) {
    clearCanvas(context);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, center, center);
    drawCircleParts(
      context,
      frame.parts,
      frame.unit,
      frame.drawProgress,
      frame.timeSec,
      widthRatio,
      rgb,
    );
  }

  // 2. 表の canvas に、にじみ（ぼかし）→ くっきりした線 の順に重ねる（光を足していく）
  const { context } = layer;
  clearCanvas(context);
  context.globalCompositeOperation = 'lighter';
  const blurs: Array<[number, number]> = [
    [BLOOM_BLUR_WIDE_PX, 1],
    [BLOOM_BLUR_NARROW_PX, 1],
    [BLOOM_BLUR_EXTRA_PX, frame.glow - 1],
  ];
  for (const [blurPx, strength] of blurs) {
    if (strength <= 0) continue;
    context.globalAlpha = Math.min(1, strength) * frame.alpha;
    context.filter = `blur(${blurPx * pixelRatio}px)`;
    context.drawImage(layer.bloomCanvas, 0, 0);
  }
  context.filter = 'none';
  context.globalAlpha =
    frame.alpha * Math.min(1, LINE_MIN_ALPHA + (1 - LINE_MIN_ALPHA) * frame.glow);
  context.drawImage(layer.lineCanvas, 0, 0);
  context.globalAlpha = 1;

  // 3. 同じ面に描きたいもの（床の光・衝撃波）
  if (drawOnPlane) {
    context.setTransform(pixelRatio, 0, 0, pixelRatio, center, center);
    drawOnPlane(context);
  }
  context.globalCompositeOperation = 'source-over';
}

/**
 * 1段分の canvas を消す（演出が終わったとき）。
 */
export function clearCircleLayer(layer: CircleLayer): void {
  clearCanvas(layer.context);
}
