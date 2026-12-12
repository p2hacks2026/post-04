/**
 * 【このファイルの役割】爪痕を canvas（2D）に描くための「準備」「1フレーム描く」道具
 *
 * 形の計算は effects/ClawScratch/clawScratchShape.ts でやって、ここでは「色を塗る」ことだけをします。
 *
 * 爪痕1本は、断面を次のように塗り分けて「えぐれて見える」ようにしています。
 * （光は +normal 側 = 左上から当たる、と考えています）
 *
 *   外の照り返し | 銀のめくれ | 影の壁 | 底（真っ黒） | 光が当たる壁 | 落ち影
 *        ↑ 溝の外            ↑ ここから溝の中 ↑                     ↑ 溝の外
 *
 * 断面の位置は f という数で表します。
 *   f = +1 … 光が当たる側の縁、0 … 溝の中心、-1 … 反対側の縁、|f| > 1 … 溝の外
 *
 * 描き終わった爪痕は、見えない「焼き付け用の canvas」に1回だけ描いておき、
 * 毎フレームはそれを貼るだけにしています（毎回全部描き直すと重いため）。
 *
 * ClawScratch.tsx からは、次の2つを使います。
 *   - setupClawCanvas()      … canvas の大きさを画面に合わせて、描く準備をする（失敗したら null）
 *   - drawClawScratchFrame() … その瞬間の爪痕を1フレーム分描く
 */
import {
  CLAW_SCRATCH_DEPTH,
  CLAW_SCRATCH_MAX_PIXEL_RATIO,
  CLAW_SCRATCH_SHAKE_PX,
  CLAW_SCRATCH_TINT_OPACITY,
  CLAW_SCRATCH_TIP_COLOR_RGB,
  CLAW_SCRATCH_TIP_RADIUS_PX,
} from './clawScratchConfig';
import {
  calcSlashProgress,
  calcVisiblePointCount,
  type ClawScratchLine,
  type ScratchPoint,
  type Vec2,
} from './clawScratchShape';

// ───── 塗る色と、断面の位置（見た目の微調整用。ふだんは clawScratchConfig.ts で調整する） ─────

// 溝のまわりの、うっすらした照り返し（溝の何倍の幅か・色）
const SHEEN_WIDTH_SCALE = 2.2;
const SHEEN_COLOR = 'rgba(225,230,240,0.05)';

// 銀のめくれ（外側の淡い帯と、内側の明るい帯）
const LIP_OUTER_RGB = '205,210,220';
const LIP_OUTER_ALPHA = 0.6;
const LIP_INNER_RGB = '235,238,245';
const LIP_INNER_ALPHA = 0.45;
const LIP_INNER_SCALE = 0.45; // 内側の帯の幅（めくれの幅に対する割合）

// 反対側の縁の外に落ちる影（濃い帯と薄い帯）
const DROP_SHADOW_NEAR_ALPHA = 0.45;
const DROP_SHADOW_FAR_ALPHA = 0.2;
const DROP_SHADOW_NEAR_SCALE = 0.9;
const DROP_SHADOW_FAR_SCALE = 1.8;

// 溝の底（いちばん暗い）
const GROOVE_COLOR = 'rgba(3,3,6,0.96)';

// 光が当たる壁を、縁から奥へ「明 → 中 → 暗」の3段で塗る
const WALL_BANDS = [
  { rgb: '190,195,205', alpha: 0.9 },
  { rgb: '130,134,144', alpha: 0.8 },
  { rgb: '75,78,86', alpha: 0.7 },
];

// 影になっている手前の壁
const SHADOW_WALL_RGB = '25,25,30';
const SHADOW_WALL_ALPHA = 0.8;
const SHADOW_WALL_SCALE = 0.5;

// 縁のハイライト（光が当たる側はキラキラ強く、反対側は細く弱く）
const EDGE_HIGHLIGHT_MIN_ALPHA = 0.35;
const EDGE_HIGHLIGHT_WIDTH = 1.4;
const FAR_EDGE_HIGHLIGHT_COLOR = 'rgba(255,255,255,0.4)';
const FAR_EDGE_HIGHLIGHT_WIDTH = 0.8;

// きらめき点（縁の上の小さな光の粒）
const GLINT_RADIUS_PX = 6;
const GLINT_POSITION_F = 1.1;
const GLINT_CENTER_COLOR = 'rgba(255,255,255,0.9)';
const GLINT_EDGE_COLOR = 'rgba(255,255,255,0)';

// 刃先の光（中心の白 → 色 → 透明）
const TIP_CENTER_COLOR = 'rgba(255,255,240,1)';
const TIP_COLOR_STOP = 0.25;
const TIP_COLOR_ALPHA = 0.8;

// 画面全体のくすみ。斜めに明暗をつけて、磨いた金属板のような照りにする
const TINT_STOPS = [
  { at: 0, rgb: '150,154,160' },
  { at: 0.35, rgb: '95,99,105' },
  { at: 0.55, rgb: '135,139,145' },
  { at: 1, rgb: '45,47,52' },
];

// 刻んだ瞬間の白いフラッシュの色
const FLASH_RGB = '255,245,230';

// ───── 型 ─────

// 描くのに必要なものをまとめた箱
export interface ClawCanvas {
  context: CanvasRenderingContext2D; // 画面に見える canvas の筆
  scarCanvas: HTMLCanvasElement; // 描き終わった爪痕を焼き付けておく、見えない canvas
  scarContext: CanvasRenderingContext2D;
  width: number; // 画面の大きさ（CSS の px）
  height: number;
  pixelRatio: number; // 1 CSS px が何ピクセルか（高解像度の画面では 2 など）
  bakedScratches: Set<ClawScratchLine>; // もう焼き付けた爪痕
}

// 1フレーム分の状態
export interface ClawScratchFrame {
  ageMs: number; // 演出が始まってからの時間（ミリ秒）
  shake: number; // いまの揺れの強さ（px）
  flashOpacity: number; // いまのフラッシュの濃さ（0 〜 1）
}

// 断面の位置 f。数でも、「点ごとに位置を変える関数」でもよい（凸凹にするため）
type SectionPosition = number | ((point: ScratchPoint) => number);

// ───── 準備 ─────

// canvas の大きさを画面に合わせて、描く準備をする。2D が使えなければ null
export function setupClawCanvas(canvas: HTMLCanvasElement): ClawCanvas | null {
  const context = canvas.getContext('2d');
  const scarCanvas = document.createElement('canvas');
  const scarContext = scarCanvas.getContext('2d');
  if (!context || !scarContext) return null;

  const pixelRatio = Math.min(window.devicePixelRatio || 1, CLAW_SCRATCH_MAX_PIXEL_RATIO);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  for (const target of [canvas, scarCanvas]) {
    target.width = Math.round(width * pixelRatio);
    target.height = Math.round(height * pixelRatio);
  }
  // これ以降、焼き付け用の canvas には CSS の px の座標で描ける
  scarContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  return { context, scarCanvas, scarContext, width, height, pixelRatio, bakedScratches: new Set() };
}

// ───── 断面を塗るための道具 ─────

// 点 point の、断面の位置 f にあたる座標を出す
function pointAt(point: ScratchPoint, normal: Vec2, position: SectionPosition): Vec2 {
  const f = typeof position === 'function' ? position(point) : position;
  const distance = f >= 0 ? f * point.leftHalfWidth : f * point.rightHalfWidth;
  return { x: point.x + normal.x * distance, y: point.y + normal.y * distance };
}

// 断面の from 〜 to の帯を、爪痕に沿って塗る（count 番目の点まで）
function fillBand(
  context: CanvasRenderingContext2D,
  scratch: ClawScratchLine,
  count: number,
  from: SectionPosition,
  to: SectionPosition,
  color: string,
) {
  const { points, normal } = scratch;
  context.beginPath();
  // 行きは from の線をたどり、帰りは to の線を逆にたどって、帯の形を閉じる
  for (let i = 0; i < count; i++) {
    const p = pointAt(points[i], normal, from);
    if (i === 0) context.moveTo(p.x, p.y);
    else context.lineTo(p.x, p.y);
  }
  for (let i = count - 1; i >= 0; i--) {
    const p = pointAt(points[i], normal, to);
    context.lineTo(p.x, p.y);
  }
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

// 断面の位置 position をたどる線を引く
function strokeAlong(
  context: CanvasRenderingContext2D,
  scratch: ClawScratchLine,
  count: number,
  position: SectionPosition,
  color: string,
  lineWidth: number,
) {
  context.beginPath();
  for (let i = 0; i < count; i++) {
    const p = pointAt(scratch.points[i], scratch.normal, position);
    if (i === 0) context.moveTo(p.x, p.y);
    else context.lineTo(p.x, p.y);
  }
  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  context.stroke();
}

// ───── 爪痕1本を描く ─────

// 爪痕1本の、count 番目の点までを描く
function drawScratchBody(
  context: CanvasRenderingContext2D,
  scratch: ClawScratchLine,
  count: number,
) {
  if (count < 2) return;
  const { points, normal } = scratch;
  const depth = CLAW_SCRATCH_DEPTH;

  // 1. 照り返し：溝のまわりを、うっすら明るくする
  fillBand(context, scratch, count, SHEEN_WIDTH_SCALE, -SHEEN_WIDTH_SCALE, SHEEN_COLOR);
  fillBand(context, scratch, count, SHEEN_WIDTH_SCALE / 2, -SHEEN_WIDTH_SCALE / 2, SHEEN_COLOR);

  // 2. 縁の外：光側は銀色にめくれ上がる（幅は点ごとに凸凹）。反対側には影が落ちる
  fillBand(
    context,
    scratch,
    count,
    (p) => 1 + p.lipWidth,
    1,
    `rgba(${LIP_OUTER_RGB},${LIP_OUTER_ALPHA * depth})`,
  );
  fillBand(
    context,
    scratch,
    count,
    (p) => 1 + p.lipWidth * LIP_INNER_SCALE,
    1,
    `rgba(${LIP_INNER_RGB},${LIP_INNER_ALPHA * depth})`,
  );
  fillBand(
    context,
    scratch,
    count,
    -1,
    (p) => -1 - p.lipWidth * DROP_SHADOW_NEAR_SCALE,
    `rgba(0,0,0,${DROP_SHADOW_NEAR_ALPHA * depth})`,
  );
  fillBand(
    context,
    scratch,
    count,
    (p) => -1 - p.lipWidth * DROP_SHADOW_NEAR_SCALE,
    (p) => -1 - p.lipWidth * DROP_SHADOW_FAR_SCALE,
    `rgba(0,0,0,${DROP_SHADOW_FAR_ALPHA * depth})`,
  );

  // 3. 溝の底：いちばん暗い
  fillBand(context, scratch, count, 1, -1, GROOVE_COLOR);

  // 4. 光が当たる壁：縁（-1）から wallEnd までを3段に分けて、明 → 暗に塗る
  //    wallEnd が点ごとに違うので、銀と黒の境目が凸凹になる
  const wallAt = (ratio: number) => (p: ScratchPoint) => -1 + (p.wallEnd + 1) * ratio;
  WALL_BANDS.forEach((band, index) => {
    const from = wallAt(index / WALL_BANDS.length);
    const to = wallAt((index + 1) / WALL_BANDS.length);
    fillBand(context, scratch, count, from, to, `rgba(${band.rgb},${band.alpha * depth})`);
  });
  //    影になっている手前の壁
  fillBand(
    context,
    scratch,
    count,
    1,
    (p) => 1 - p.lipWidth * SHADOW_WALL_SCALE,
    `rgba(${SHADOW_WALL_RGB},${SHADOW_WALL_ALPHA * depth})`,
  );

  // 5. 縁のハイライト：光側の縁は、1区間ごとに明るさを変えてキラキラさせる
  context.lineCap = 'round';
  context.lineWidth = EDGE_HIGHLIGHT_WIDTH;
  for (let i = 1; i < count; i++) {
    const from = pointAt(points[i - 1], normal, 1);
    const to = pointAt(points[i], normal, 1);
    const alpha = EDGE_HIGHLIGHT_MIN_ALPHA + points[i].shine * (1 - EDGE_HIGHLIGHT_MIN_ALPHA);
    context.strokeStyle = `rgba(255,255,255,${alpha})`;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
  }
  strokeAlong(context, scratch, count, -1, FAR_EDGE_HIGHLIGHT_COLOR, FAR_EDGE_HIGHLIGHT_WIDTH);

  // 6. きらめき点：'lighter'（色を足し算する重ね方）で、光の粒を置く
  context.save();
  context.globalCompositeOperation = 'lighter';
  for (const index of scratch.glintIndices) {
    if (index >= count) continue;
    const p = pointAt(points[index], normal, GLINT_POSITION_F);
    const gradient = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, GLINT_RADIUS_PX);
    gradient.addColorStop(0, GLINT_CENTER_COLOR);
    gradient.addColorStop(1, GLINT_EDGE_COLOR);
    context.fillStyle = gradient;
    context.fillRect(
      p.x - GLINT_RADIUS_PX,
      p.y - GLINT_RADIUS_PX,
      GLINT_RADIUS_PX * 2,
      GLINT_RADIUS_PX * 2,
    );
  }
  context.restore();
}

// 刃先の光
function drawTip(context: CanvasRenderingContext2D, point: Vec2) {
  const radius = CLAW_SCRATCH_TIP_RADIUS_PX;
  const rgb = CLAW_SCRATCH_TIP_COLOR_RGB;
  context.save();
  context.globalCompositeOperation = 'lighter';
  const gradient = context.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
  gradient.addColorStop(0, TIP_CENTER_COLOR);
  gradient.addColorStop(TIP_COLOR_STOP, `rgba(${rgb},${TIP_COLOR_ALPHA})`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  context.fillStyle = gradient;
  context.fillRect(point.x - radius, point.y - radius, radius * 2, radius * 2);
  context.restore();
}

// 画面全体を、金属っぽい灰色にくすませる
function drawTint(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  opacity: number,
) {
  if (opacity <= 0) return;
  const gradient = context.createLinearGradient(0, 0, width, height);
  for (const stop of TINT_STOPS) gradient.addColorStop(stop.at, `rgba(${stop.rgb},${opacity})`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

// ───── 1フレームを描く ─────

export function drawClawScratchFrame(
  clawCanvas: ClawCanvas,
  scratches: ClawScratchLine[],
  frame: ClawScratchFrame,
) {
  const { context, scarCanvas, scarContext, width, height, pixelRatio, bakedScratches } =
    clawCanvas;

  // 前のフレームの絵を消す
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, width, height);

  // 揺れ：絵全体をランダムに少しずらして描く
  context.save();
  context.translate((Math.random() * 2 - 1) * frame.shake, (Math.random() * 2 - 1) * frame.shake);

  // くすみは、刻み始めた爪痕の本数に合わせて濃くしていく
  const startedCount = scratches.filter((scratch) => frame.ageMs >= scratch.startMs).length;
  drawTint(context, width, height, (CLAW_SCRATCH_TINT_OPACITY * startedCount) / scratches.length);

  // 刻み終わった爪痕は、焼き付け用の canvas に1回だけ描いておく（次からは貼るだけ）
  for (const scratch of scratches) {
    if (bakedScratches.has(scratch)) continue;
    if (calcSlashProgress(scratch, frame.ageMs) >= 1) {
      drawScratchBody(scarContext, scratch, scratch.points.length);
      bakedScratches.add(scratch);
    }
  }

  // 焼き付け済みの爪痕を貼る
  context.drawImage(scarCanvas, 0, 0, width, height);

  // 刻んでいる途中の爪痕：いま刃先がいるところまでを描いて、刃先を光らせる
  for (const scratch of scratches) {
    if (bakedScratches.has(scratch) || frame.ageMs < scratch.startMs) continue;
    const count = calcVisiblePointCount(scratch, calcSlashProgress(scratch, frame.ageMs));
    drawScratchBody(context, scratch, count);
    drawTip(context, scratch.points[count - 1]);
  }

  // フラッシュ：揺れても端が見えないように、揺れの分だけ大きく塗る
  if (frame.flashOpacity > 0) {
    const margin = CLAW_SCRATCH_SHAKE_PX;
    context.fillStyle = `rgba(${FLASH_RGB},${frame.flashOpacity})`;
    context.fillRect(-margin, -margin, width + margin * 2, height + margin * 2);
  }

  context.restore();
}
