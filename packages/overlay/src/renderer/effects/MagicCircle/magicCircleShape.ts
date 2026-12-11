/**
 * 【このファイルの役割】魔法陣の模様（円・目盛り・六芒星・ルーン文字の輪）を描く
 *
 * 模様の組み合わせは esnya/magic-circle-renderer（MIT）の魔法陣をもとにしています。
 * 大きさは「外側の円の半径 = OUTER_RADIUS」とした割合で書き、描くときに unit（px）をかけます。
 * 「描かれていく途中」も描けるように、進み具合（0 〜 1）を受け取ります。
 */

// 六芒星1つ
interface Hexagram {
  radius: number; // 大きさ
  turnSec: number; // 1回転にかかる秒数
  direction: 1 | -1; // 1 = 時計回り、-1 = 反時計回り
}

// 魔法陣1段分の模様
export interface CircleParts {
  circles: number[]; // 円の半径の一覧（外側から）
  ticks: { radius: number; count: number; length: number } | null; // 外側の目盛り
  hexagrams: Hexagram[];
  text: { radius: number; size: number; turnSec: number; direction: 1 | -1 }; // ルーン文字の輪
}

// 外側の円の半径（magic-circle-renderer と同じ割合）
export const OUTER_RADIUS = 0.8;

// 下の段（大きい魔法陣）
export const BASE_PARTS: CircleParts = {
  circles: [0.8, 0.74, 0.65],
  ticks: { radius: 0.8, count: 72, length: 0.04 },
  hexagrams: [{ radius: 0.65, turnSec: 7, direction: 1 }],
  text: { radius: 0.695, size: 0.075, turnSec: 14, direction: -1 },
};

// 上の段（浮いている小さい魔法陣）。下の段と逆向きに回る
export const UPPER_PARTS: CircleParts = {
  circles: [0.8, 0.5],
  ticks: null,
  hexagrams: [{ radius: 0.5, turnSec: 5, direction: -1 }],
  text: { radius: 0.65, size: 0.11, turnSec: 9, direction: 1 },
};

// 輪に並べるルーン文字（magic-circle-renderer と同じ「HELLOWORLD」）
const RUNES = 'ᚺᛖᛚᛚᛟᚹᛟᚱᛚᛞ'.repeat(7);

// ── 描かれていく順番（進み具合 0 〜 1 のどこで描き始めて、どれだけかけて描くか） ──
const CIRCLE_STAGGER = 0.1; // 円は外側から、この分ずつ遅れて描き始める
const CIRCLE_DRAW_SPAN = 0.5;
const TICKS_START = 0.15;
const TICKS_DRAW_SPAN = 0.6;
const HEXAGRAM_START = 0.3;
const HEXAGRAM_STAGGER = 0.1;
const HEXAGRAM_DRAW_SPAN = 0.5;
const TEXT_START = 0.4;
const TEXT_DRAW_SPAN = 0.6;

// 目盛りは 1 秒あたりこの角度（ラジアン）だけ回る。6本ごとに長い目盛りにする
const TICKS_TURN_PER_SEC = 0.15;
const LONG_TICK_EVERY = 6;
const LONG_TICK_RATIO = 2;

// 角度の計算に使う数
const FULL_TURN = Math.PI * 2;
const TOP_ANGLE = -Math.PI / 2; // 円を、真上から描き始める
const TRIANGLE_POINTS = 4; // 三角形を閉じるため、始点をもう一度通る
const TRIANGLE_SIDES = 3;
const SQRT_3 = Math.sqrt(3); // 正三角形の1辺 = 外接円の半径 × √3

// 「はじめ速く、だんだんゆっくり」のカーブ（0 〜 1）
function easeOut(value: number): number {
  const x = Math.min(1, Math.max(0, value));
  return 1 - Math.pow(1 - x, 3);
}

// 正三角形の頂点（始点に戻るまで）。offset だけ回した向き
function trianglePoints(radius: number, offset: number): Array<[number, number]> {
  return Array.from({ length: TRIANGLE_POINTS }, (_, index) => {
    const angle = (index * FULL_TURN) / TRIANGLE_SIDES + offset;
    return [Math.sin(angle) * radius, -Math.cos(angle) * radius];
  });
}

/**
 * 魔法陣1段分の模様を描く。
 * context は「中心が原点」になっている前提。unit は半径 1 の長さ（px）。
 *   drawProgress … 描かれていく進み具合（0 〜 1。1 をこえたら全部描く）
 *   timeSec      … 回転に使う時間（秒）
 *   lineWidthRatio … 線の太さ（unit に対する割合）
 *   rgb          … 色 'r,g,b'
 */
export function drawCircleParts(
  context: CanvasRenderingContext2D,
  parts: CircleParts,
  unit: number,
  drawProgress: number,
  timeSec: number,
  lineWidthRatio: number,
  rgb: string,
): void {
  context.strokeStyle = `rgb(${rgb})`;
  context.fillStyle = `rgb(${rgb})`;
  context.lineWidth = Math.max(1, lineWidthRatio * unit);
  context.lineCap = 'round';

  // 円：外側から順に、真上からぐるっと描かれる
  parts.circles.forEach((radius, index) => {
    const progress = easeOut((drawProgress - index * CIRCLE_STAGGER) / CIRCLE_DRAW_SPAN);
    if (progress <= 0) return;
    context.beginPath();
    context.arc(0, 0, radius * unit, TOP_ANGLE, TOP_ANGLE + FULL_TURN * progress);
    context.stroke();
  });

  // 外側の目盛り：1本ずつ増えながら、ゆっくり回る
  if (parts.ticks) {
    const { radius, count, length } = parts.ticks;
    const shown = Math.floor(count * easeOut((drawProgress - TICKS_START) / TICKS_DRAW_SPAN));
    const turn = timeSec * TICKS_TURN_PER_SEC;
    for (let index = 0; index < shown; index += 1) {
      const angle = turn + (index / count) * FULL_TURN;
      const tickLength = index % LONG_TICK_EVERY === 0 ? length * LONG_TICK_RATIO : length;
      const inner = radius * unit;
      const outer = (radius + tickLength) * unit;
      context.beginPath();
      context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      context.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      context.stroke();
    }
  }

  // 六芒星：線を引くように描かれ、回り続ける
  parts.hexagrams.forEach((hexagram, index) => {
    const progress = easeOut(
      (drawProgress - HEXAGRAM_START - index * HEXAGRAM_STAGGER) / HEXAGRAM_DRAW_SPAN,
    );
    if (progress <= 0) return;
    const radius = hexagram.radius * unit;
    const perimeter = radius * SQRT_3 * TRIANGLE_SIDES;
    const turn = (timeSec / hexagram.turnSec) * FULL_TURN * hexagram.direction;
    for (const offset of [0, Math.PI]) {
      // 点線の「線の部分」を伸ばしていくことで、描かれていくように見せる
      context.setLineDash([perimeter * progress, perimeter]);
      context.beginPath();
      trianglePoints(radius, offset + turn).forEach(([x, y], pointIndex) => {
        if (pointIndex === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.stroke();
    }
    context.setLineDash([]);
  });

  // ルーン文字の輪：1文字ずつ現れて、回り続ける
  const { text } = parts;
  const shown = Math.floor(RUNES.length * easeOut((drawProgress - TEXT_START) / TEXT_DRAW_SPAN));
  if (shown > 0) {
    const turn = (timeSec / text.turnSec) * FULL_TURN * text.direction;
    context.font = `${text.size * unit}px serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (let index = 0; index < shown; index += 1) {
      context.save();
      context.rotate(turn + (index / RUNES.length) * FULL_TURN);
      context.translate(0, -text.radius * unit);
      context.fillText(RUNES.charAt(index), 0, 0);
      context.restore();
    }
  }
}
