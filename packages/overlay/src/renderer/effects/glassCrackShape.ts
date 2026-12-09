/**
 * 【このファイルの役割】ガラスのひび割れの「形」を決める道具（描くのは glassCrackCanvas.ts）
 *
 * ひびは、次の4つでできています。
 *   - 放射状のひび … 衝撃点から画面の端まで、ギザギザに走るひび（枝分かれもする）
 *   - 同心円状のひび … となりどうしの放射状のひびを、輪のようにつなぐひび（蜘蛛の巣の横糸）
 *   - 中心の砕けた部分 … 衝撃点のまわりに密集した、短いひび
 *   - 欠け … ひびに沿って、ガラスの粒が飛んだ跡（小さな三角形）
 *
 * どのひびも「点の列」で表し、点ごとに太さと明るさを持たせています。
 * 太さはひびごと・場所ごとにばらつかせ、明るさは光の向きとひびの向きで決めます（リアルに見せるため）。
 *
 * 点には、衝撃点からの距離（radius）も持たせています。
 * ひびが走るアニメーションは「いま、衝撃点からどこまで届いたか」より内側だけを描くことで作ります。
 */
import {
  GLASS_CRACK_BEND_RAD,
  GLASS_CRACK_BRANCH_CHANCE,
  GLASS_CRACK_BRANCH_LENGTH_MAX_PX,
  GLASS_CRACK_BRANCH_LENGTH_MIN_PX,
  GLASS_CRACK_CHIP_CHANCE,
  GLASS_CRACK_CHIP_RANGE_PX,
  GLASS_CRACK_CHIP_SIZE_MAX_PX,
  GLASS_CRACK_CHIP_SIZE_MIN_PX,
  GLASS_CRACK_CORE_LINE_COUNT,
  GLASS_CRACK_CORE_RADIUS_PX,
  GLASS_CRACK_FADE_OUT_MS,
  GLASS_CRACK_GLINT_CHANCE,
  GLASS_CRACK_HAIRLINE_CHANCE,
  GLASS_CRACK_HAIRLINE_LENGTH_MAX_PX,
  GLASS_CRACK_HAIRLINE_LENGTH_MIN_PX,
  GLASS_CRACK_HOLD_MS,
  GLASS_CRACK_IMPACT_JITTER_RATIO,
  GLASS_CRACK_LIGHT_ANGLE_DEG,
  GLASS_CRACK_LINE_WIDTH_INNER_PX,
  GLASS_CRACK_LINE_WIDTH_OUTER_PX,
  GLASS_CRACK_NORMAL_SCALE_MAX,
  GLASS_CRACK_NORMAL_SCALE_MIN,
  GLASS_CRACK_RAY_ANGLE_JITTER,
  GLASS_CRACK_RAY_COUNT,
  GLASS_CRACK_RAY_SPEED_JITTER,
  GLASS_CRACK_RING_GROWTH,
  GLASS_CRACK_RING_JITTER,
  GLASS_CRACK_RING_MAX,
  GLASS_CRACK_RING_SAG,
  GLASS_CRACK_RING_SKIP_BASE,
  GLASS_CRACK_RING_SKIP_GROW,
  GLASS_CRACK_RING_START_PX,
  GLASS_CRACK_SEGMENT_MAX_PX,
  GLASS_CRACK_SEGMENT_MIN_PX,
  GLASS_CRACK_SPREAD_MS,
  GLASS_CRACK_THICK_CHANCE,
  GLASS_CRACK_THICK_SCALE_MAX,
  GLASS_CRACK_THICK_SCALE_MIN,
  GLASS_CRACK_THIN_CHANCE,
  GLASS_CRACK_THIN_SCALE_MAX,
  GLASS_CRACK_THIN_SCALE_MIN,
  GLASS_CRACK_WIDTH_WOBBLE,
} from '../constants/glassCrackConfig';

// ───── 形の微調整用（ふだんは glassCrackConfig.ts で調整する） ─────

const DEG_TO_RAD = Math.PI / 180;
// 画面の真ん中（画面の大きさに対する割合）
const SCREEN_CENTER_RATIO = 0.5;
const FULL_TURN_RAD = Math.PI * 2;

// 放射状のひびは、外へ行くほど1区間を長くする（この距離 px で区間の長さが2倍になる）
const SEGMENT_GROWTH_DISTANCE_PX = 500;
// 無限ループ防止：1本のひびで作る区間の上限
const MAX_SEGMENTS_PER_LINE = 2000;
// 画面の外まで、ひびを少し余分に伸ばす（px）。端で途切れて見えないように
const OVERSHOOT_PX = 40;

// 放射状のひびが始まる位置（中心の砕けた部分の半径に対する割合）
const RAY_START_MIN_RATIO = 0.2;
const RAY_START_MAX_RATIO = 0.6;
// 枝が出始める位置（中心の砕けた部分の半径の何倍より外か）
const BRANCH_START_CORE_RATIO = 2;
// 太めの枝：元のひびからの角度（ラジアン）・区間の長さの倍率・太さの倍率
const BRANCH_ANGLE_MIN_RAD = 0.3;
const BRANCH_ANGLE_MAX_RAD = 0.65;
const BRANCH_SEGMENT_SCALE = 0.8;
const BRANCH_STRENGTH_MIN = 0.4;
const BRANCH_STRENGTH_MAX = 0.8;
// 細い毛のようなひび：角度・区間の長さの倍率・太さ
const HAIRLINE_ANGLE_MIN_RAD = 0.5;
const HAIRLINE_ANGLE_MAX_RAD = 1.3;
const HAIRLINE_SEGMENT_SCALE = 0.4;
const HAIRLINE_STRENGTH_MIN = 0.2;
const HAIRLINE_STRENGTH_MAX = 0.4;

// 太さの揺らぎの下限と上限（倍率）
const WOBBLE_MIN = 0.45;
const WOBBLE_MAX = 1.5;
// 先端を細くとがらせる点の数
const TIP_TAPER_POINTS = 4;
// 基本の太さが外側の値になりきる距離（衝撃点から画面の隅までの距離に対する割合）
const WIDTH_FADE_RATIO = 0.7;

// 明るさ：いちばん暗いとき・光に対する鋭さ・ランダムな揺らぎ
const MIN_BRIGHTNESS = 0.15;
const BRIGHTNESS_SHARPNESS = 1.6;
const BRIGHTNESS_JITTER_MIN = 0.75;
const BRIGHTNESS_JITTER_MAX = 1.15;

// 同心円状のひび：1区間の長さ（px）・横へのガタつき（px）・たわみのばらつき・太さの倍率
const RING_SEGMENT_PX = 11;
const RING_JITTER_PX = 2.4;
const RING_SAG_MIN_SCALE = 0.4;
const RING_SAG_MAX_SCALE = 1.6;
const RING_STRENGTH_SCALE = 0.85;
// 輪の上での、ギラッと光る・欠けができる確率の倍率と、欠けができる範囲の倍率
const RING_GLINT_SCALE = 0.6;
const RING_CHIP_SCALE = 0.8;
const RING_CHIP_RANGE_SCALE = 0.6;

// 欠け：中心から遠くてもできる確率の下駄・位置のずれ（px）・形のゆがみ
const CHIP_CHANCE_FLOOR = 0.3;
const CHIP_OFFSET_PX = 2;
const CHIP_CORNER_COUNT = 3;
const CHIP_ANGLE_JITTER_RAD = 0.5;
const CHIP_SIZE_MIN_SCALE = 0.6;
const CHIP_SIZE_MAX_SCALE = 1.2;
const CHIP_BRIGHTNESS_MIN = 0.3;

// 中心の砕けた部分：中心に集まる度合い・短いひびの長さ・向きのばらつき・太さ
const CORE_CONCENTRATION = 1.5;
const CORE_LINE_MIN_PX = 3;
const CORE_LINE_MAX_RATIO = 0.7;
const CORE_LINE_TURN_RAD = 1.2;
const CORE_LINE_WIDTH_MIN_PX = 0.4;
const CORE_LINE_WIDTH_MAX_PX = 1.4;

// ───── 型 ─────

export interface Vec2 {
  x: number;
  y: number;
}

// ひびの上の1点
export interface CrackPoint extends Vec2 {
  radius: number; // 衝撃点からの距離（px）
  width: number; // この点までの区間の太さ（px）
  brightness: number; // この点までの区間の明るさ（0.15 〜 1）
  isGlint: boolean; // この区間がギラッと光るか
}

// ガラスの粒が欠けた跡（小さな三角形）
export interface CrackChip {
  corners: Vec2[];
  radius: number; // 衝撃点からの距離（ひびがここまで届いたら出す）
  brightness: number;
}

// 放射状のひび1本（枝と欠けも持つ）
export interface CrackRay {
  points: CrackPoint[];
  branches: CrackPoint[][];
  chips: CrackChip[];
  speed: number; // 走る速さの倍率（1 = ふつう）
}

// 同心円状のひびの1区間（となりの放射状のひびどうしをつなぐ）
export interface CrackRing {
  points: CrackPoint[];
  chips: CrackChip[];
  revealRadius: number; // ひびがここまで届いたら、この輪を描き始める
}

// 中心の砕けた部分の、短いひび1本
export interface CoreLine {
  from: Vec2;
  to: Vec2;
  width: number;
  brightness: number;
}

// 1回分のひび割れ全体
export interface GlassCrackShape {
  center: Vec2; // 衝撃点
  maxRadius: number; // 衝撃点から、いちばん遠い画面の隅までの距離
  rays: CrackRay[];
  rings: CrackRing[];
  coreLines: CoreLine[];
}

// ───── 小さな道具 ─────

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randomSign(): number {
  return Math.random() < 0.5 ? -1 : 1;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

// ひびごとの太さの倍率を、「太い・普通・ごく細い」から選ぶ
function pickStrength(): number {
  const roll = Math.random();
  if (roll < GLASS_CRACK_THICK_CHANCE) {
    return randomBetween(GLASS_CRACK_THICK_SCALE_MIN, GLASS_CRACK_THICK_SCALE_MAX);
  }
  if (roll < GLASS_CRACK_THICK_CHANCE + GLASS_CRACK_THIN_CHANCE) {
    return randomBetween(GLASS_CRACK_THIN_SCALE_MIN, GLASS_CRACK_THIN_SCALE_MAX);
  }
  return randomBetween(GLASS_CRACK_NORMAL_SCALE_MIN, GLASS_CRACK_NORMAL_SCALE_MAX);
}

// 区間の向きと光の向きから、明るさを決める（光の向きに直交するほど明るい）
function calcBrightness(from: Vec2, to: Vec2): number {
  const segmentAngle = Math.atan2(to.y - from.y, to.x - from.x);
  const facing = Math.abs(Math.sin(segmentAngle - GLASS_CRACK_LIGHT_ANGLE_DEG * DEG_TO_RAD));
  const jitter = randomBetween(BRIGHTNESS_JITTER_MIN, BRIGHTNESS_JITTER_MAX);
  const brightness =
    MIN_BRIGHTNESS + (1 - MIN_BRIGHTNESS) * facing ** BRIGHTNESS_SHARPNESS * jitter;
  return clamp(brightness, MIN_BRIGHTNESS, 1);
}

// 衝撃点からの距離で決まる、基本の太さ（中心ほど太い）
function calcBaseWidth(radius: number, maxRadius: number): number {
  const t = clamp(radius / (maxRadius * WIDTH_FADE_RATIO), 0, 1);
  return lerp(GLASS_CRACK_LINE_WIDTH_INNER_PX, GLASS_CRACK_LINE_WIDTH_OUTER_PX, t);
}

function makePoint(center: Vec2, x: number, y: number, glintChance: number): CrackPoint {
  const radius = Math.hypot(x - center.x, y - center.y);
  return { x, y, radius, width: 0, brightness: 0, isGlint: Math.random() < glintChance };
}

// 点の列に太さと明るさを付ける。isTipTapered なら、先端を細くとがらせる
function applyWidthAndBrightness(
  points: CrackPoint[],
  strength: number,
  maxRadius: number,
  isTipTapered: boolean,
): CrackPoint[] {
  let wobble = 1;
  for (let i = 1; i < points.length; i++) {
    wobble = clamp(
      wobble + randomBetween(-GLASS_CRACK_WIDTH_WOBBLE, GLASS_CRACK_WIDTH_WOBBLE),
      WOBBLE_MIN,
      WOBBLE_MAX,
    );
    const point = points[i];
    point.width = calcBaseWidth(point.radius, maxRadius) * strength * wobble;
    point.brightness = calcBrightness(points[i - 1], point);
  }
  if (isTipTapered) {
    const taperCount = Math.min(TIP_TAPER_POINTS, points.length - 1);
    for (let k = 0; k < taperCount; k++) {
      points[points.length - 1 - k].width *= (k + 1) / (taperCount + 1);
    }
  }
  return points;
}

// start から angle の向きへ、ギザギザに進む点の列を作る
//   isOutward = true  … 放射状のひび。衝撃点から遠ざかる向きにだけ進み、距離 length まで伸ばす
//   isOutward = false … 枝。向きは自由で、道のりが length になるまで伸ばす
function walkCrack(
  center: Vec2,
  start: Vec2,
  angle: number,
  length: number,
  segmentScale: number,
  isOutward: boolean,
): CrackPoint[] {
  const points = [makePoint(center, start.x, start.y, 0)];
  let walked = 0;
  for (let guard = 0; walked < length && guard < MAX_SEGMENTS_PER_LINE; guard++) {
    const last = points[points.length - 1];
    const growth = isOutward ? 1 + last.radius / SEGMENT_GROWTH_DISTANCE_PX : 1;
    const step =
      randomBetween(GLASS_CRACK_SEGMENT_MIN_PX, GLASS_CRACK_SEGMENT_MAX_PX) * segmentScale * growth;
    const direction = angle + randomBetween(-GLASS_CRACK_BEND_RAD, GLASS_CRACK_BEND_RAD);
    const next = makePoint(
      center,
      last.x + Math.cos(direction) * step,
      last.y + Math.sin(direction) * step,
      GLASS_CRACK_GLINT_CHANCE,
    );
    // 放射状のひびは、中心へ戻る向きの区間は捨てる（外へだけ進む）
    if (isOutward && next.radius <= last.radius) continue;
    points.push(next);
    walked = isOutward ? next.radius : walked + step;
  }
  return points;
}

// ひびの点 point のまわりに、ガラスの粒が欠けた跡を1つ作る
function createChip(point: CrackPoint): CrackChip {
  const size = randomBetween(GLASS_CRACK_CHIP_SIZE_MIN_PX, GLASS_CRACK_CHIP_SIZE_MAX_PX);
  const rotation = Math.random() * FULL_TURN_RAD;
  const cx = point.x + randomBetween(-CHIP_OFFSET_PX, CHIP_OFFSET_PX);
  const cy = point.y + randomBetween(-CHIP_OFFSET_PX, CHIP_OFFSET_PX);
  const corners: Vec2[] = [];
  for (let k = 0; k < CHIP_CORNER_COUNT; k++) {
    const a =
      rotation +
      (k * FULL_TURN_RAD) / CHIP_CORNER_COUNT +
      randomBetween(-CHIP_ANGLE_JITTER_RAD, CHIP_ANGLE_JITTER_RAD);
    const s = size * randomBetween(CHIP_SIZE_MIN_SCALE, CHIP_SIZE_MAX_SCALE);
    corners.push({ x: cx + Math.cos(a) * s, y: cy + Math.sin(a) * s });
  }
  return { corners, radius: point.radius, brightness: randomBetween(CHIP_BRIGHTNESS_MIN, 1) };
}

// 放射状のひびを1本作る（枝と欠けも一緒に作る）
function createRay(center: Vec2, angle: number, maxRadius: number): CrackRay {
  const startRadius =
    GLASS_CRACK_CORE_RADIUS_PX * randomBetween(RAY_START_MIN_RATIO, RAY_START_MAX_RATIO);
  const start = {
    x: center.x + Math.cos(angle) * startRadius,
    y: center.y + Math.sin(angle) * startRadius,
  };
  const strength = pickStrength();
  const points = applyWidthAndBrightness(
    walkCrack(center, start, angle, maxRadius + OVERSHOOT_PX, 1, true),
    strength,
    maxRadius,
    true,
  );

  const branches: CrackPoint[][] = [];
  const chips: CrackChip[] = [];
  for (const point of points.slice(1, -1)) {
    // 太めの枝
    const isBranchArea = point.radius > GLASS_CRACK_CORE_RADIUS_PX * BRANCH_START_CORE_RATIO;
    if (isBranchArea && Math.random() < GLASS_CRACK_BRANCH_CHANCE) {
      const branchAngle =
        angle + randomSign() * randomBetween(BRANCH_ANGLE_MIN_RAD, BRANCH_ANGLE_MAX_RAD);
      const length = randomBetween(
        GLASS_CRACK_BRANCH_LENGTH_MIN_PX,
        GLASS_CRACK_BRANCH_LENGTH_MAX_PX,
      );
      const branch = walkCrack(center, point, branchAngle, length, BRANCH_SEGMENT_SCALE, false);
      const branchStrength = strength * randomBetween(BRANCH_STRENGTH_MIN, BRANCH_STRENGTH_MAX);
      branches.push(applyWidthAndBrightness(branch, branchStrength, maxRadius, true));
    }
    // 細い毛のようなひび
    if (Math.random() < GLASS_CRACK_HAIRLINE_CHANCE) {
      const hairAngle =
        angle + randomSign() * randomBetween(HAIRLINE_ANGLE_MIN_RAD, HAIRLINE_ANGLE_MAX_RAD);
      const length = randomBetween(
        GLASS_CRACK_HAIRLINE_LENGTH_MIN_PX,
        GLASS_CRACK_HAIRLINE_LENGTH_MAX_PX,
      );
      const hair = walkCrack(center, point, hairAngle, length, HAIRLINE_SEGMENT_SCALE, false);
      const hairStrength = randomBetween(HAIRLINE_STRENGTH_MIN, HAIRLINE_STRENGTH_MAX);
      branches.push(applyWidthAndBrightness(hair, hairStrength, maxRadius, true));
    }
    // 欠け（中心に近いほどできやすい）
    if (point.radius < GLASS_CRACK_CHIP_RANGE_PX) {
      const nearness = 1 - point.radius / GLASS_CRACK_CHIP_RANGE_PX + CHIP_CHANCE_FLOOR;
      if (Math.random() < GLASS_CRACK_CHIP_CHANCE * nearness) chips.push(createChip(point));
    }
  }

  const speed = 1 + randomBetween(-1, 1) * GLASS_CRACK_RAY_SPEED_JITTER;
  return { points, branches, chips, speed };
}

// 放射状のひびの上で、衝撃点からの距離が radius になる点（届いていなければ null）
function findPointAtRadius(ray: CrackRay, radius: number): CrackPoint | null {
  const { points } = ray;
  if (radius < points[0].radius || radius > points[points.length - 1].radius) return null;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const point = points[i];
    if (point.radius >= radius) {
      const t = (radius - prev.radius) / (point.radius - prev.radius);
      return { ...point, x: lerp(prev.x, point.x, t), y: lerp(prev.y, point.y, t), radius };
    }
  }
  return null;
}

// 2点 from・to を、中心側へ少したわんだギザギザの線でつなぐ（同心円状のひびの1区間）
function createRing(center: Vec2, from: CrackPoint, to: CrackPoint, maxRadius: number): CrackRing {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const count = Math.max(2, Math.ceil(distance / RING_SEGMENT_PX));
  // 中心へ向かう向き（たわませる向き）と、線に直交する向き（ガタつかせる向き）
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;
  const toCenter = Math.hypot(center.x - midX, center.y - midY) || 1;
  const sagX = (center.x - midX) / toCenter;
  const sagY = (center.y - midY) / toCenter;
  const normalX = -(to.y - from.y) / distance;
  const normalY = (to.x - from.x) / distance;
  const sag = GLASS_CRACK_RING_SAG * randomBetween(RING_SAG_MIN_SCALE, RING_SAG_MAX_SCALE);

  const points: CrackPoint[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const bend = Math.sin(Math.PI * t) * distance * sag;
    const isEnd = i === 0 || i === count;
    const jitter = isEnd ? 0 : randomBetween(-RING_JITTER_PX, RING_JITTER_PX);
    points.push(
      makePoint(
        center,
        lerp(from.x, to.x, t) + sagX * bend + normalX * jitter,
        lerp(from.y, to.y, t) + sagY * bend + normalY * jitter,
        GLASS_CRACK_GLINT_CHANCE * RING_GLINT_SCALE,
      ),
    );
  }
  // 輪は両端が放射状のひびにつながっているので、先端はとがらせない
  applyWidthAndBrightness(points, pickStrength() * RING_STRENGTH_SCALE, maxRadius, false);

  const chips: CrackChip[] = [];
  for (const point of points) {
    const isChipArea = point.radius < GLASS_CRACK_CHIP_RANGE_PX * RING_CHIP_RANGE_SCALE;
    if (isChipArea && Math.random() < GLASS_CRACK_CHIP_CHANCE * RING_CHIP_SCALE) {
      chips.push(createChip(point));
    }
  }
  return { points, chips, revealRadius: Math.max(from.radius, to.radius) };
}

// 中心の細かく砕けた部分（短いひびをたくさん）
function createCoreLines(center: Vec2): CoreLine[] {
  const lines: CoreLine[] = [];
  for (let i = 0; i < GLASS_CRACK_CORE_LINE_COUNT; i++) {
    const angle = Math.random() * FULL_TURN_RAD;
    const startRadius = GLASS_CRACK_CORE_RADIUS_PX * Math.random() ** CORE_CONCENTRATION;
    const length = randomBetween(
      CORE_LINE_MIN_PX,
      GLASS_CRACK_CORE_RADIUS_PX * CORE_LINE_MAX_RATIO,
    );
    const turn = angle + randomBetween(-CORE_LINE_TURN_RAD, CORE_LINE_TURN_RAD);
    const from = {
      x: center.x + Math.cos(angle) * startRadius,
      y: center.y + Math.sin(angle) * startRadius,
    };
    const to = { x: from.x + Math.cos(turn) * length, y: from.y + Math.sin(turn) * length };
    lines.push({
      from,
      to,
      width: randomBetween(CORE_LINE_WIDTH_MIN_PX, CORE_LINE_WIDTH_MAX_PX),
      brightness: calcBrightness(from, to),
    });
  }
  return lines;
}

// ───── 外から使うもの ─────

// 画面の大きさから、1回分のひび割れの形をランダムに作る
export function createGlassCrack(width: number, height: number): GlassCrackShape {
  const center = {
    x: width * (SCREEN_CENTER_RATIO + randomBetween(-1, 1) * GLASS_CRACK_IMPACT_JITTER_RATIO),
    y: height * (SCREEN_CENTER_RATIO + randomBetween(-1, 1) * GLASS_CRACK_IMPACT_JITTER_RATIO),
  };
  const maxRadius = Math.max(
    Math.hypot(center.x, center.y),
    Math.hypot(width - center.x, center.y),
    Math.hypot(center.x, height - center.y),
    Math.hypot(width - center.x, height - center.y),
  );

  // 放射状のひび（ほぼ等間隔に、少しずらして並べる）
  const step = FULL_TURN_RAD / GLASS_CRACK_RAY_COUNT;
  const baseAngle = Math.random() * FULL_TURN_RAD;
  const rays: CrackRay[] = [];
  for (let i = 0; i < GLASS_CRACK_RAY_COUNT; i++) {
    const angle = baseAngle + i * step + randomBetween(-1, 1) * step * GLASS_CRACK_RAY_ANGLE_JITTER;
    rays.push(createRay(center, angle, maxRadius));
  }

  // 同心円状のひびの半径（外へ行くほど間隔が広がる）。輪ごと・ひびごとに少しずらす
  const ringRadii: number[] = [];
  let ringRadius = GLASS_CRACK_RING_START_PX;
  while (ringRadii.length < GLASS_CRACK_RING_MAX && ringRadius < maxRadius) {
    ringRadii.push(ringRadius);
    ringRadius *= GLASS_CRACK_RING_GROWTH;
  }
  const rings: CrackRing[] = [];
  ringRadii.forEach((radius, ringIndex) => {
    const skipChance = GLASS_CRACK_RING_SKIP_BASE + ringIndex * GLASS_CRACK_RING_SKIP_GROW;
    rays.forEach((ray, i) => {
      if (Math.random() < skipChance) return;
      const nextRay = rays[(i + 1) % rays.length];
      const jitter = () => radius * (1 + randomBetween(-1, 1) * GLASS_CRACK_RING_JITTER);
      const from = findPointAtRadius(ray, jitter());
      const to = findPointAtRadius(nextRay, jitter());
      if (from && to) rings.push(createRing(center, from, to, maxRadius));
    });
  });

  return { center, maxRadius, rays, rings, coreLines: createCoreLines(center) };
}

// 演出全体の長さ（ミリ秒）
export function calcTotalDurationMs(): number {
  return GLASS_CRACK_SPREAD_MS + GLASS_CRACK_HOLD_MS + GLASS_CRACK_FADE_OUT_MS;
}

// 経過時間 ageMs のとき、ひびが衝撃点からどこまで届いたか（px）
export function calcReachRadius(shape: GlassCrackShape, ageMs: number): number {
  // いちばん遅いひびでも、画面の端まで届くようにしておく
  const fullReach = (shape.maxRadius + OVERSHOOT_PX) / (1 - GLASS_CRACK_RAY_SPEED_JITTER);
  return fullReach * easeOutCubic(clamp(ageMs / GLASS_CRACK_SPREAD_MS, 0, 1));
}

// ひびが走り終わったか
export function isSpreadFinished(ageMs: number): boolean {
  return ageMs >= GLASS_CRACK_SPREAD_MS;
}

// 経過時間 ageMs のときの、canvas 全体の濃さ（1 → 最後に 0 へ）
export function calcFadeOpacity(ageMs: number): number {
  const fadeStartMs = GLASS_CRACK_SPREAD_MS + GLASS_CRACK_HOLD_MS;
  return 1 - clamp((ageMs - fadeStartMs) / GLASS_CRACK_FADE_OUT_MS, 0, 1);
}
