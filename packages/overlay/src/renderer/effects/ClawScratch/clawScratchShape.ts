/**
 * 【このファイルの役割】爪痕の「形」と「時間による動き」の計算
 *
 * 描くこと（canvas に色を塗ること）はしません。描くのは effects/ClawScratch/clawScratchCanvas.ts です。
 * ここでは、次の2つを計算します。
 *
 *   1. 形 … 爪痕1本を、細かい点の列（折れ線）として作る
 *           点ごとに「溝の左右の幅」「銀のめくれの幅」などを持たせて、凸凹にする
 *   2. 時間 … いまの時刻で、爪痕がどこまで刻まれているか・全体の不透明度はいくつか
 *
 * 調整したい値は effects/ClawScratch/clawScratchConfig.ts にまとめています。
 */
import {
  CLAW_SCRATCH_ALONG_JITTER_RATIO,
  CLAW_SCRATCH_ANGLE_DEG,
  CLAW_SCRATCH_ANGLE_JITTER_DEG,
  CLAW_SCRATCH_CENTER_JITTER_RATIO,
  CLAW_SCRATCH_COUNT,
  CLAW_SCRATCH_CURVE_PX,
  CLAW_SCRATCH_DELAY_MS,
  CLAW_SCRATCH_FADE_OUT_MS,
  CLAW_SCRATCH_HOLD_MS,
  CLAW_SCRATCH_JITTER_PX,
  CLAW_SCRATCH_LENGTH_MAX_RATIO,
  CLAW_SCRATCH_LENGTH_MIN_RATIO,
  CLAW_SCRATCH_ROUGHNESS,
  CLAW_SCRATCH_SLASH_MS,
  CLAW_SCRATCH_SPACING_MAX_PX,
  CLAW_SCRATCH_SPACING_MIN_PX,
  CLAW_SCRATCH_WIDTH_MAX_PX,
  CLAW_SCRATCH_WIDTH_MIN_PX,
} from './clawScratchConfig';

// ───── 形を作るときの決まった値（見た目の調整は clawScratchConfig.ts で） ─────

// 爪痕を折れ線にするときの、点と点の間隔（px）。小さいほど細かい凸凹が出る
const SEGMENT_PX = 4;

// 両端の細り方。sin(π t) をこの値で累乗する（小さいほど、端まで太いまま急に尖る）
const TAPER_POWER = 0.35;

// 細りすぎて縁が線の中心を越えないようにする、幅の下限（基本の幅に対する割合）
const MIN_WIDTH_SCALE = 0.15;

// 銀のめくれの基本の幅（溝の半分の幅に対する割合）
const LIP_WIDTH = 0.45;

// 明るい壁と暗い底の境目の基本の位置（断面の位置 f。-1 = 縁、0 = 溝の中心）
const WALL_EDGE = -0.55;

// 明るい壁の境目が動いてよい範囲（縁に近すぎず、中心を越えない）
const WALL_EDGE_MIN = -0.95;
const WALL_EDGE_MAX = -0.3;

// 傷の上の「きらめき点」の密度（1px あたりの数）
const GLINTS_PER_PX = 1 / 260;

// 線全体のガタつきを作る2つの波（ゆっくりな波と、細かい波）
const SLOW_WAVE = { minFreq: 3, maxFreq: 7, amp: 0.6 };
const FAST_WAVE = { minFreq: 15, maxFreq: 30, amp: 0.3 };
const WAVE_RANDOM_AMP = 0.4; // 波に足す、細かいランダムさ

// ───── 凸凹ノイズの決まった値 ─────
//   chunk … ゆっくり変わる大きなうねり（えぐれの大きな凸凹）
//   fine  … 細かいギザギザ（引き裂かれたささくれ）
//   bite  … たまに起こる大きな欠け。数点かけて元に戻る
const CHUNK_SMOOTH = 0.88; // 前の値をどれだけ残すか（1 に近いほど、ゆっくり変わる）
const CHUNK_GAIN = 4; // うねりの大きさ
const CHUNK_WEIGHT = 0.7; // 最後に足し合わせるときの割合
const FINE_SMOOTH = 0.3;
const FINE_WEIGHT = 0.6;
const BITE_CHANCE = 0.035; // 1点ごとに欠けが起こる確率
const BITE_MIN = 0.6; // 欠けの大きさ（最小）
const BITE_RANGE = 0.8; // 欠けの大きさの幅（最小 + 0 〜 この値）
const BITE_DECAY = 0.72; // 欠けが元に戻っていく速さ（1点ごとに掛ける）
const LIP_NOISE_SCALE = 1.5; // 銀のめくれの幅にかけるノイズの強さ
const WALL_NOISE_SCALE = 0.8; // 壁の境目にかけるノイズの強さ

const DEG_TO_RAD = Math.PI / 180;

// ───── 型 ─────

// 2次元の向き・位置
export interface Vec2 {
  x: number;
  y: number;
}

// 爪痕の折れ線の、点1つ分
export interface ScratchPoint {
  x: number; // 線の中心の位置
  y: number;
  leftHalfWidth: number; // 中心から +normal 側（光が当たる側）の縁までの距離（px）
  rightHalfWidth: number; // 中心から -normal 側の縁までの距離（px）
  lipWidth: number; // 銀のめくれの幅（溝の半分の幅に対する割合）
  wallEnd: number; // 明るい壁が終わる位置（断面の位置 f）
  shine: number; // 縁のハイライトの明るさ（0 〜 1。ばらつかせてキラキラさせる）
}

// 爪痕1本分
export interface ClawScratchLine {
  points: ScratchPoint[]; // 刻み始めの端から、刻み終わりの端までの点の列
  normal: Vec2; // 線に直角な向き（+ 側が、光が当たる側）
  glintIndices: number[]; // きらめき点を置く、点の番号
  startMs: number; // 演出が始まってから、この1本を刻み始めるまでの時間（ミリ秒）
}

// ───── 小さな道具 ─────

// min 〜 max のランダムな小数
function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

// min 〜 max のランダムな整数（max も含む）
function randomInt(min: number, max: number): number {
  return Math.floor(randomBetween(min, max + 1));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// 0 〜 1 の値を、はじめ速く・終わりゆっくりに変える（刃が勢いよく入って、最後に減速する）
function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

// 凸凹用のノイズを1本分作る。返ってきた関数を呼ぶたびに、次の点の値（だいたい -1 〜 1）を返す
function createRoughness(): () => number {
  let chunk = 0;
  let fine = 0;
  let bite = 0;
  return () => {
    // 前の値と新しいランダムを混ぜる → いきなり大きく変わらず、なめらかにつながる
    chunk = chunk * CHUNK_SMOOTH + (Math.random() - 0.5) * 2 * (1 - CHUNK_SMOOTH) * CHUNK_GAIN;
    fine = fine * FINE_SMOOTH + (Math.random() - 0.5) * 2 * (1 - FINE_SMOOTH);
    if (Math.random() < BITE_CHANCE) {
      const sign = Math.random() < 0.5 ? -1 : 1;
      bite = sign * (BITE_MIN + Math.random() * BITE_RANGE);
    }
    bite *= BITE_DECAY;
    return chunk * CHUNK_WEIGHT + fine * FINE_WEIGHT + bite;
  };
}

// ───── 形を作る ─────

// 爪痕1本を作る
function createScratchLine(
  center: Vec2,
  angleRad: number,
  offsetPx: number,
  diagonalPx: number,
  startMs: number,
): ClawScratchLine {
  const dir = { x: Math.cos(angleRad), y: Math.sin(angleRad) }; // 刻んでいく向き
  const normal = { x: -dir.y, y: dir.x }; // 刻む向きに直角な向き
  const length =
    diagonalPx * randomBetween(CLAW_SCRATCH_LENGTH_MIN_RATIO, CLAW_SCRATCH_LENGTH_MAX_RATIO);
  const shift =
    randomBetween(-CLAW_SCRATCH_ALONG_JITTER_RATIO, CLAW_SCRATCH_ALONG_JITTER_RATIO) * length;

  // 刻み始めの端。中心から、横に offsetPx ずらして、線の向きと逆に半分の長さだけ戻った場所
  const startX = center.x + normal.x * offsetPx - dir.x * (length / 2 - shift);
  const startY = center.y + normal.y * offsetPx - dir.y * (length / 2 - shift);

  const segmentCount = Math.max(2, Math.ceil(length / SEGMENT_PX));
  const baseWidth = randomBetween(CLAW_SCRATCH_WIDTH_MIN_PX, CLAW_SCRATCH_WIDTH_MAX_PX);

  // 線全体のガタつき用の波（1本ごとに周波数と位相を変える）
  const waves = [SLOW_WAVE, FAST_WAVE].map((wave) => ({
    freq: randomBetween(wave.minFreq, wave.maxFreq),
    phase: randomBetween(0, Math.PI * 2),
    amp: wave.amp,
  }));

  // 凸凹は、それぞれ別のノイズで作る（左右の縁・めくれの幅・壁の境目がバラバラに動く）
  const leftRoughness = createRoughness();
  const rightRoughness = createRoughness();
  const lipRoughness = createRoughness();
  const wallRoughness = createRoughness();

  const points: ScratchPoint[] = [];
  for (let i = 0; i <= segmentCount; i++) {
    const t = i / segmentCount; // 0（刻み始め）〜 1（刻み終わり）

    // 横へのずれ = ガタつき + 真ん中ほど膨らむ弧
    let wobble = (Math.random() - 0.5) * WAVE_RANDOM_AMP;
    for (const wave of waves) wobble += Math.sin(t * wave.freq + wave.phase) * wave.amp;
    const sideOffset =
      wobble * CLAW_SCRATCH_JITTER_PX + Math.sin(Math.PI * t) * CLAW_SCRATCH_CURVE_PX;

    // 溝の半分の幅。両端に向かって細くなる（レンズ形）
    const halfWidth = (baseWidth / 2) * Math.sin(Math.PI * t) ** TAPER_POWER;

    points.push({
      x: startX + dir.x * length * t + normal.x * sideOffset,
      y: startY + dir.y * length * t + normal.y * sideOffset,
      leftHalfWidth:
        halfWidth * Math.max(MIN_WIDTH_SCALE, 1 + leftRoughness() * CLAW_SCRATCH_ROUGHNESS),
      rightHalfWidth:
        halfWidth * Math.max(MIN_WIDTH_SCALE, 1 + rightRoughness() * CLAW_SCRATCH_ROUGHNESS),
      lipWidth: Math.max(
        MIN_WIDTH_SCALE,
        LIP_WIDTH * (1 + lipRoughness() * CLAW_SCRATCH_ROUGHNESS * LIP_NOISE_SCALE),
      ),
      wallEnd: clamp(
        WALL_EDGE + wallRoughness() * CLAW_SCRATCH_ROUGHNESS * WALL_NOISE_SCALE,
        WALL_EDGE_MIN,
        WALL_EDGE_MAX,
      ),
      shine: Math.random() ** 2,
    });
  }

  const glintCount = Math.round(length * GLINTS_PER_PX);
  const glintIndices = Array.from({ length: glintCount }, () => randomInt(1, segmentCount - 1));

  return { points, normal, glintIndices, startMs };
}

// 画面の大きさ（px）から、並んだ爪痕を CLAW_SCRATCH_COUNT 本作る
export function createClawScratches(width: number, height: number): ClawScratchLine[] {
  const angleDeg =
    CLAW_SCRATCH_ANGLE_DEG +
    randomBetween(-CLAW_SCRATCH_ANGLE_JITTER_DEG, CLAW_SCRATCH_ANGLE_JITTER_DEG);
  const angleRad = angleDeg * DEG_TO_RAD;
  const jitter = CLAW_SCRATCH_CENTER_JITTER_RATIO;
  const center = {
    x: randomBetween(0.5 - jitter, 0.5 + jitter) * width,
    y: randomBetween(0.5 - jitter, 0.5 + jitter) * height,
  };
  const spacing = randomBetween(CLAW_SCRATCH_SPACING_MIN_PX, CLAW_SCRATCH_SPACING_MAX_PX);
  const diagonal = Math.hypot(width, height);

  return Array.from({ length: CLAW_SCRATCH_COUNT }, (_, index) => {
    // 真ん中の爪痕を 0 として、左右に spacing ずつ並べる（3本なら -1, 0, +1）
    const offset = (index - (CLAW_SCRATCH_COUNT - 1) / 2) * spacing;
    return createScratchLine(center, angleRad, offset, diagonal, index * CLAW_SCRATCH_DELAY_MS);
  });
}

// ───── 時間による動き ─────

// 演出が始まってから onFinish を呼ぶまでの、全体の時間（ミリ秒）
export function calcTotalDurationMs(scratches: ClawScratchLine[]): number {
  const lastStartMs = Math.max(...scratches.map((scratch) => scratch.startMs));
  return lastStartMs + CLAW_SCRATCH_SLASH_MS + CLAW_SCRATCH_HOLD_MS + CLAW_SCRATCH_FADE_OUT_MS;
}

// この1本が、いまどこまで刻まれているか（0 = まだ 〜 1 = 刻み終わった）
export function calcSlashProgress(scratch: ClawScratchLine, ageMs: number): number {
  return easeOutCubic(clamp((ageMs - scratch.startMs) / CLAW_SCRATCH_SLASH_MS, 0, 1));
}

// 進み具合（0 〜 1）から、描く点の数を出す（線を引くには最低2点いる）
export function calcVisiblePointCount(scratch: ClawScratchLine, progress: number): number {
  return Math.max(2, Math.round(progress * (scratch.points.length - 1)) + 1);
}

// 演出全体の不透明度（最後の CLAW_SCRATCH_FADE_OUT_MS で 1 → 0 に消えていく）
export function calcFadeOpacity(ageMs: number, totalMs: number): number {
  const fadeStartMs = totalMs - CLAW_SCRATCH_FADE_OUT_MS;
  return 1 - clamp((ageMs - fadeStartMs) / CLAW_SCRATCH_FADE_OUT_MS, 0, 1);
}
