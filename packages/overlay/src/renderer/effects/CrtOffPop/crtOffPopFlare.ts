/**
 * 【このファイルの役割】CrtOffPop の最後に「ぷっちゅん」と弾ける光（レンズフレア）を canvas に描く
 *
 * CrtOffPop.tsx から、弾けた瞬間に startCrtOffPopFlare を呼びます。
 * 描くもの（下から順に重ねる）：
 *   1. 青いもや      … 画面全体がうっすら青く照らされる
 *   2. 放射状の光の筋 … 中心から細い三角が伸びる（ぼかしてふんわり）
 *   3. 横一線の光    … 中心から左右の端まで一気に伸び、細くなりながら消える
 *   4. 中心の光      … 青白い光のかたまり
 * 最初の一瞬でパッと広がり、そのあと CRT_POP_BURST_MS かけて消えます。
 *
 * 色・大きさ・時間・形は crtOffPopConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import {
  CRT_POP_BURST_MS,
  CRT_POP_CORE_EDGE_ALPHA,
  CRT_POP_CORE_EDGE_STOP,
  CRT_POP_CORE_MIN_RADIUS_RATIO,
  CRT_POP_CORE_RADIUS_PX,
  CRT_POP_CORE_STRENGTH,
  CRT_POP_CORE_WHITE_ALPHA,
  CRT_POP_CORE_WHITE_STOP,
  CRT_POP_FLARE_EASE_POWER,
  CRT_POP_FLARE_FADE_POWER,
  CRT_POP_FLARE_FADE_START_RATIO,
  CRT_POP_FLARE_GROW_END_RATIO,
  CRT_POP_FLARE_LINE_COLOR,
  CRT_POP_FLARE_LINE_EDGE_ALPHA,
  CRT_POP_FLARE_LINE_EDGE_STOP,
  CRT_POP_FLARE_LINE_GROW_END_RATIO,
  CRT_POP_FLARE_LINE_LAYERS,
  CRT_POP_FLARE_LINE_OVERSHOOT_PX,
  CRT_POP_FLARE_LINE_PX,
  CRT_POP_FLARE_LINE_THIN_RATIO,
  CRT_POP_FLARE_LINE_WHITE_HALF_WIDTH,
  CRT_POP_FLARE_WHITE_COLOR,
  CRT_POP_HAZE_COLOR,
  CRT_POP_HAZE_MIN_RADIUS_RATIO,
  CRT_POP_HAZE_RADIUS_PX,
  CRT_POP_HAZE_STOPS,
  CRT_POP_RAY_ANGLE_JITTER,
  CRT_POP_RAY_BLUR_PX,
  CRT_POP_RAY_COLOR,
  CRT_POP_RAY_COLOR_ALPHA,
  CRT_POP_RAY_COLOR_STOP,
  CRT_POP_RAY_COUNT,
  CRT_POP_RAY_LENGTH_PX,
  CRT_POP_RAY_MIN_ALPHA,
  CRT_POP_RAY_MIN_LENGTH_RATIO,
  CRT_POP_RAY_MIN_SPREAD,
  CRT_POP_RAY_ROOT_ALPHA,
  CRT_POP_RAY_SPREAD_RANGE,
} from './crtOffPopConfig';

/** 光の筋 1 本分 */
interface Ray {
  angle: number; // 向き（ラジアン）
  reach: number; // いちばん伸びたときの長さ（px）
  spread: number; // 筋の太さ（角度）
  alpha: number; // 明るさ（0〜1）
}

// '#rrggbb' を読むための数（16進数、1色 8 ビット）
const HEX_RADIX = 16;
const BITS_PER_CHANNEL = 8;
const CHANNEL_MAX = 255;

// 横一線のまん中（線の長さを 1 としたとき）
const LINE_CENTER_STOP = 0.5;

/** はじめ速く、だんだんゆっくりになるカーブ（0〜1 → 0〜1） */
const easeOut = (x: number) => 1 - Math.pow(1 - x, CRT_POP_FLARE_EASE_POWER);

/** '#rrggbb' と透明度から、canvas で使える 'rgba(...)' を作る */
function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), HEX_RADIX);
  const r = n >> (BITS_PER_CHANNEL * 2);
  const g = (n >> BITS_PER_CHANNEL) & CHANNEL_MAX;
  const b = n & CHANNEL_MAX;
  return `rgba(${r},${g},${b},${Math.max(0, alpha)})`;
}

/** 光の筋の向きと長さを、少しずつばらつかせて決める */
function createRays(): Ray[] {
  return Array.from({ length: CRT_POP_RAY_COUNT }, (_, i) => ({
    angle: (i / CRT_POP_RAY_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * CRT_POP_RAY_ANGLE_JITTER,
    reach:
      CRT_POP_RAY_LENGTH_PX *
      (CRT_POP_RAY_MIN_LENGTH_RATIO + Math.random() * (1 - CRT_POP_RAY_MIN_LENGTH_RATIO)),
    spread: CRT_POP_RAY_MIN_SPREAD + Math.random() * CRT_POP_RAY_SPREAD_RANGE,
    alpha: CRT_POP_RAY_MIN_ALPHA + Math.random() * (1 - CRT_POP_RAY_MIN_ALPHA),
  }));
}

/** 弾ける光の 1 コマ分を描く（progress：0 = 弾けた瞬間、1 = 消えきった） */
function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  rays: Ray[],
) {
  const cx = width / 2;
  const cy = height / 2;
  const grow = easeOut(Math.min(1, progress / CRT_POP_FLARE_GROW_END_RATIO)); // 最初の一瞬でパッと広がる
  // 消え始めてからの進み具合（0〜1）
  const fadeProgress = Math.max(
    0,
    (progress - CRT_POP_FLARE_FADE_START_RATIO) / (1 - CRT_POP_FLARE_FADE_START_RATIO),
  );
  const fade = Math.pow(1 - fadeProgress, CRT_POP_FLARE_FADE_POWER);

  ctx.clearRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'lighter'; // 光が重なったところを明るくする

  // 1. 青いもや
  const hazeRadius =
    CRT_POP_HAZE_RADIUS_PX *
    (CRT_POP_HAZE_MIN_RADIUS_RATIO + (1 - CRT_POP_HAZE_MIN_RADIUS_RATIO) * grow);
  let gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, hazeRadius);
  for (const [stop, alpha] of CRT_POP_HAZE_STOPS) {
    gradient.addColorStop(stop, rgba(CRT_POP_HAZE_COLOR, alpha * fade));
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // 2. 放射状の光の筋
  ctx.filter = `blur(${CRT_POP_RAY_BLUR_PX}px)`;
  for (const ray of rays) {
    const length = Math.max(1, ray.reach * grow);
    gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, length);
    gradient.addColorStop(
      0,
      rgba(CRT_POP_FLARE_WHITE_COLOR, CRT_POP_RAY_ROOT_ALPHA * ray.alpha * fade),
    );
    gradient.addColorStop(
      CRT_POP_RAY_COLOR_STOP,
      rgba(CRT_POP_RAY_COLOR, CRT_POP_RAY_COLOR_ALPHA * ray.alpha * fade),
    );
    gradient.addColorStop(1, rgba(CRT_POP_RAY_COLOR, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(ray.angle - ray.spread) * length,
      cy + Math.sin(ray.angle - ray.spread) * length,
    );
    ctx.lineTo(
      cx + Math.cos(ray.angle + ray.spread) * length,
      cy + Math.sin(ray.angle + ray.spread) * length,
    );
    ctx.closePath();
    ctx.fill();
  }
  ctx.filter = 'none';

  // 3. 横一線の光（外側のにじみ → 芯 の 3 枚を重ねる）
  const half = width / 2 + CRT_POP_FLARE_LINE_OVERSHOOT_PX;
  const lineHalf = half * easeOut(Math.min(1, progress / CRT_POP_FLARE_LINE_GROW_END_RATIO));
  const thick = CRT_POP_FLARE_LINE_PX * (1 - CRT_POP_FLARE_LINE_THIN_RATIO * fadeProgress);
  const whiteStart = LINE_CENTER_STOP - CRT_POP_FLARE_LINE_WHITE_HALF_WIDTH;
  const whiteEnd = LINE_CENTER_STOP + CRT_POP_FLARE_LINE_WHITE_HALF_WIDTH;
  for (const [scale, alpha] of CRT_POP_FLARE_LINE_LAYERS) {
    const h = thick * scale;
    const a = alpha * fade;
    const edgeAlpha = a * CRT_POP_FLARE_LINE_EDGE_ALPHA;
    gradient = ctx.createLinearGradient(cx - lineHalf, 0, cx + lineHalf, 0);
    gradient.addColorStop(0, rgba(CRT_POP_FLARE_LINE_COLOR, 0));
    gradient.addColorStop(CRT_POP_FLARE_LINE_EDGE_STOP, rgba(CRT_POP_FLARE_LINE_COLOR, edgeAlpha));
    gradient.addColorStop(whiteStart, rgba(CRT_POP_FLARE_LINE_COLOR, a));
    gradient.addColorStop(LINE_CENTER_STOP, rgba(CRT_POP_FLARE_WHITE_COLOR, a));
    gradient.addColorStop(whiteEnd, rgba(CRT_POP_FLARE_LINE_COLOR, a));
    gradient.addColorStop(
      1 - CRT_POP_FLARE_LINE_EDGE_STOP,
      rgba(CRT_POP_FLARE_LINE_COLOR, edgeAlpha),
    );
    gradient.addColorStop(1, rgba(CRT_POP_FLARE_LINE_COLOR, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(cx - lineHalf, cy - h / 2, lineHalf * 2, h);
  }

  // 4. 中心の青白い光
  const coreRadius =
    CRT_POP_CORE_RADIUS_PX *
    (CRT_POP_CORE_MIN_RADIUS_RATIO + (1 - CRT_POP_CORE_MIN_RADIUS_RATIO) * grow);
  const core = CRT_POP_CORE_STRENGTH * fade;
  gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreRadius);
  gradient.addColorStop(0, rgba(CRT_POP_FLARE_WHITE_COLOR, core));
  gradient.addColorStop(
    CRT_POP_CORE_WHITE_STOP,
    rgba(CRT_POP_FLARE_WHITE_COLOR, core * CRT_POP_CORE_WHITE_ALPHA),
  );
  gradient.addColorStop(
    CRT_POP_CORE_EDGE_STOP,
    rgba(CRT_POP_RAY_COLOR, core * CRT_POP_CORE_EDGE_ALPHA),
  );
  gradient.addColorStop(1, rgba(CRT_POP_RAY_COLOR, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(cx - coreRadius, cy - coreRadius, coreRadius * 2, coreRadius * 2);

  ctx.globalCompositeOperation = 'source-over';
}

/**
 * canvas に弾ける光を描き始める。CRT_POP_BURST_MS たったら消して止まる
 * 戻り値の関数を呼ぶと、途中でも止まる（部品が画面から消えるときの後片付け用）
 */
export function startCrtOffPopFlare(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  // 高解像度の画面（Retina）でもぼやけないように、実際の画素数で描く
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);

  const rays = createRays();
  const startTime = performance.now();
  let frameId = 0;

  const renderFrame = (now: number) => {
    const progress = (now - startTime) / CRT_POP_BURST_MS;
    if (progress >= 1) {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    drawFrame(ctx, width, height, progress, rays);
    frameId = window.requestAnimationFrame(renderFrame);
  };
  frameId = window.requestAnimationFrame(renderFrame);

  return () => {
    window.cancelAnimationFrame(frameId);
    ctx.clearRect(0, 0, width, height);
  };
}
