/**
 * 【このファイルの役割】ガラスのひび割れを canvas（2D）に描くための「準備」「1フレーム描く」道具
 *
 * 形の計算は effects/glassCrackShape.ts でやって、ここでは「線を引く・塗る」ことだけをします。
 *
 * ひびの1区間は、次の順に重ねて描いています。
 *   1. にじみ … うっすら広がる光（明るい区間ほど見える）
 *   2. 影     … 少し右下にずらした黒い線（割れ目の奥行き）
 *   3. 断面   … 光る細い線。太いひびは、断面の両側が光って真ん中が暗い「二重の線」にする
 *   4. ギラつき … ときどき、太く明るく光らせる
 *
 * 背景には色を足しません（ガラスの面は塗らず、ひびと欠けだけを描く）。
 *
 * ひびが走り終わったら、見えない「焼き付け用の canvas」に1回だけ描いておき、
 * 毎フレームはそれを貼るだけにしています（毎回全部描き直すと重いため）。
 *
 * GlassCrack.tsx からは、次の2つを使います。
 *   - setupGlassCanvas()     … canvas の大きさを画面に合わせて、描く準備をする（失敗したら null）
 *   - drawGlassCrackFrame()  … その瞬間のひび割れを1フレーム分描く
 */
import {
  GLASS_CRACK_LINE_COLOR_RGB,
  GLASS_CRACK_MAX_PIXEL_RATIO,
} from '../constants/glassCrackConfig';
import {
  calcReachRadius,
  isSpreadFinished,
  type CrackChip,
  type CrackPoint,
  type GlassCrackShape,
  type Vec2,
} from './glassCrackShape';

// ───── 色と太さの微調整用（ふだんは glassCrackConfig.ts で調整する） ─────

// にじみ：濃さ（明るさに掛ける）と、ひびより何 px 太くするか
const GLOW_ALPHA = 0.09;
const GLOW_EXTRA_WIDTH_PX = 3;

// 影：濃さ・ずらす量（px）
const SHADOW_ALPHA = 0.45;
const SHADOW_OFFSET_PX = 0.8;

// 断面の明るさ：いちばん暗いときの濃さと、明るさで足す量
const EDGE_MIN_ALPHA = 0.25;
const EDGE_BRIGHTNESS_ALPHA = 0.7;
// 細いひびの断面の太さ（ひびの太さに対する割合と、最小の太さ px）
const EDGE_WIDTH_SCALE = 0.6;
const EDGE_MIN_WIDTH_PX = 0.35;

// 太いひびを「二重の線」にする太さのしきい値（px）と、2本の線の間隔・太さ・反対側の暗さ
const DOUBLE_EDGE_MIN_WIDTH_PX = 1.7;
const DOUBLE_EDGE_OFFSET_SCALE = 0.45;
const DOUBLE_EDGE_LINE_WIDTH_PX = 0.7;
const DOUBLE_EDGE_FAR_MIN_ALPHA = 0.15;
const DOUBLE_EDGE_FAR_BRIGHTNESS_ALPHA = 0.4;

// ギラつき：光らせる明るさのしきい値・濃さ・太さ（ひびの太さの何倍＋何 px か）
const GLINT_MIN_BRIGHTNESS = 0.5;
const GLINT_ALPHA = 0.4;
const GLINT_WIDTH_SCALE = 2.6;
const GLINT_EXTRA_WIDTH_PX = 1;

// 同心円状のひびを描き始めてから、描き終わるまでの距離（px）
const RING_REVEAL_DISTANCE_PX = 60;

// 欠け：塗りの濃さと、縁の影
const CHIP_MIN_ALPHA = 0.15;
const CHIP_BRIGHTNESS_ALPHA = 0.55;
const CHIP_OUTLINE_COLOR = 'rgba(0,0,0,0.35)';
const CHIP_OUTLINE_WIDTH_PX = 0.6;

// ───── 型 ─────

// 描くのに必要なものをまとめた箱
export interface GlassCanvas {
  context: CanvasRenderingContext2D; // 画面に見える canvas の筆
  bakedCanvas: HTMLCanvasElement; // 走り終わったひびを焼き付けておく、見えない canvas
  bakedContext: CanvasRenderingContext2D;
  width: number; // 画面の大きさ（CSS の px）
  height: number;
  pixelRatio: number; // 1 CSS px が何ピクセルか（高解像度の画面では 2 など）
  isBaked: boolean; // もう焼き付けたか
}

// 1フレーム分の状態
export interface GlassCrackFrame {
  ageMs: number; // 演出が始まってからの時間（ミリ秒）
  shake: number; // いまの揺れの強さ（px）
}

// ───── 準備 ─────

// canvas の大きさを画面に合わせて、描く準備をする。2D が使えなければ null
export function setupGlassCanvas(canvas: HTMLCanvasElement): GlassCanvas | null {
  const context = canvas.getContext('2d');
  const bakedCanvas = document.createElement('canvas');
  const bakedContext = bakedCanvas.getContext('2d');
  if (!context || !bakedContext) return null;

  const pixelRatio = Math.min(window.devicePixelRatio || 1, GLASS_CRACK_MAX_PIXEL_RATIO);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  for (const target of [canvas, bakedCanvas]) {
    target.width = Math.round(width * pixelRatio);
    target.height = Math.round(height * pixelRatio);
  }
  // これ以降、焼き付け用の canvas には CSS の px の座標で描ける
  bakedContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  return { context, bakedCanvas, bakedContext, width, height, pixelRatio, isBaked: false };
}

// ───── 線を引く道具 ─────

function strokeLine(context: CanvasRenderingContext2D, from: Vec2, to: Vec2): void {
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.stroke();
}

function rgba(alpha: number): string {
  return `rgba(${GLASS_CRACK_LINE_COLOR_RGB},${alpha})`;
}

// ひびの1区間（from → to）を描く。太さ・明るさ・ギラつきは to の点が持っている
function drawCrackSegment(
  context: CanvasRenderingContext2D,
  from: Vec2,
  to: Vec2,
  width: number,
  brightness: number,
  isGlint: boolean,
): void {
  // 1. にじみ
  context.strokeStyle = rgba(GLOW_ALPHA * brightness);
  context.lineWidth = width + GLOW_EXTRA_WIDTH_PX;
  strokeLine(context, from, to);

  // 2. 影（少しずらして、割れ目の奥行きを出す）
  context.strokeStyle = `rgba(0,0,0,${SHADOW_ALPHA * Math.min(1, width)})`;
  context.lineWidth = width;
  strokeLine(
    context,
    { x: from.x + SHADOW_OFFSET_PX, y: from.y + SHADOW_OFFSET_PX },
    { x: to.x + SHADOW_OFFSET_PX, y: to.y + SHADOW_OFFSET_PX },
  );

  // 3. 断面
  const edgeAlpha = EDGE_MIN_ALPHA + EDGE_BRIGHTNESS_ALPHA * brightness;
  if (width > DOUBLE_EDGE_MIN_WIDTH_PX) {
    // 太いひびは、断面の両側が光って真ん中が暗い
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const offset = width * DOUBLE_EDGE_OFFSET_SCALE;
    const nx = (-(to.y - from.y) / length) * offset;
    const ny = ((to.x - from.x) / length) * offset;
    context.lineWidth = DOUBLE_EDGE_LINE_WIDTH_PX;
    context.strokeStyle = rgba(edgeAlpha);
    strokeLine(context, { x: from.x + nx, y: from.y + ny }, { x: to.x + nx, y: to.y + ny });
    context.strokeStyle = rgba(
      DOUBLE_EDGE_FAR_MIN_ALPHA + DOUBLE_EDGE_FAR_BRIGHTNESS_ALPHA * brightness,
    );
    strokeLine(context, { x: from.x - nx, y: from.y - ny }, { x: to.x - nx, y: to.y - ny });
  } else {
    context.strokeStyle = rgba(edgeAlpha);
    context.lineWidth = Math.max(EDGE_MIN_WIDTH_PX, width * EDGE_WIDTH_SCALE);
    strokeLine(context, from, to);
  }

  // 4. ギラつき
  if (isGlint && brightness > GLINT_MIN_BRIGHTNESS) {
    context.strokeStyle = rgba(GLINT_ALPHA * brightness);
    context.lineWidth = width * GLINT_WIDTH_SCALE + GLINT_EXTRA_WIDTH_PX;
    strokeLine(context, from, to);
  }
}

// 点の列のうち、衝撃点からの距離が reach より内側だけを描く（ひびが走っていく様子）
function drawCrackLine(context: CanvasRenderingContext2D, points: CrackPoint[], reach: number) {
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    if (from.radius > reach) continue;
    let end: Vec2 = to;
    if (to.radius > reach) {
      // 区間の途中まで届いているときは、届いたところまで描く
      const t = (reach - from.radius) / (to.radius - from.radius);
      end = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    }
    drawCrackSegment(context, from, end, to.width, to.brightness, to.isGlint);
  }
}

// 同心円状のひびは、ひびが revealRadius に届いてから、端から端へ伸びていく
function drawRingLine(
  context: CanvasRenderingContext2D,
  points: CrackPoint[],
  revealRadius: number,
  reach: number,
) {
  const progress = Math.min(1, Math.max(0, (reach - revealRadius) / RING_REVEAL_DISTANCE_PX));
  if (progress <= 0) return;
  const visible = progress * (points.length - 1); // 何区間ぶん描くか（小数あり）
  for (let i = 1; i <= points.length - 1 && i - 1 < visible; i++) {
    const from = points[i - 1];
    const to = points[i];
    const t = Math.min(1, visible - (i - 1));
    const end = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    drawCrackSegment(context, from, end, to.width, to.brightness, to.isGlint);
  }
}

function drawChips(context: CanvasRenderingContext2D, chips: CrackChip[], reach: number) {
  context.lineWidth = CHIP_OUTLINE_WIDTH_PX;
  context.strokeStyle = CHIP_OUTLINE_COLOR;
  for (const chip of chips) {
    if (chip.radius > reach) continue;
    context.beginPath();
    chip.corners.forEach((corner, i) => {
      if (i === 0) context.moveTo(corner.x, corner.y);
      else context.lineTo(corner.x, corner.y);
    });
    context.closePath();
    context.fillStyle = rgba(CHIP_MIN_ALPHA + CHIP_BRIGHTNESS_ALPHA * chip.brightness);
    context.fill();
    context.stroke();
  }
}

// ひび割れ全体を、衝撃点から reach の距離まで描く
function drawGlassCrack(
  context: CanvasRenderingContext2D,
  shape: GlassCrackShape,
  reach: number,
): void {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  // 放射状のひび（ひびごとに走る速さがちがう）と、その枝
  for (const ray of shape.rays) {
    const rayReach = reach * ray.speed;
    drawCrackLine(context, ray.points, rayReach);
    for (const branch of ray.branches) drawCrackLine(context, branch, rayReach);
  }
  // 同心円状のひび
  for (const ring of shape.rings) drawRingLine(context, ring.points, ring.revealRadius, reach);
  // 中心の砕けた部分
  for (const line of shape.coreLines) {
    drawCrackSegment(context, line.from, line.to, line.width, line.brightness, false);
  }
  // 欠け（線の上に重ねる）
  for (const ray of shape.rays) drawChips(context, ray.chips, reach * ray.speed);
  for (const ring of shape.rings) drawChips(context, ring.chips, reach);
}

// ───── 1フレーム描く ─────

export function drawGlassCrackFrame(
  glassCanvas: GlassCanvas,
  shape: GlassCrackShape,
  frame: GlassCrackFrame,
): void {
  const { context, bakedCanvas, bakedContext, width, height, pixelRatio } = glassCanvas;

  // 前のフレームを消す
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);

  // 揺れの分だけ、描く位置をランダムにずらす（CSS の px の座標で描けるようにもしておく）
  const shakeX = (Math.random() * 2 - 1) * frame.shake;
  const shakeY = (Math.random() * 2 - 1) * frame.shake;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, shakeX * pixelRatio, shakeY * pixelRatio);

  if (!isSpreadFinished(frame.ageMs)) {
    // ひびが走っているあいだは、毎フレーム描き直す
    drawGlassCrack(context, shape, calcReachRadius(shape, frame.ageMs));
    return;
  }

  // 走り終わったら、1回だけ焼き付けて、あとはそれを貼るだけにする
  if (!glassCanvas.isBaked) {
    drawGlassCrack(bakedContext, shape, calcReachRadius(shape, frame.ageMs));
    glassCanvas.isBaked = true;
  }
  context.drawImage(bakedCanvas, 0, 0, width, height);
}
