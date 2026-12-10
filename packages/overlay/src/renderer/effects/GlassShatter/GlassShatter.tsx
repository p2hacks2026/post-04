/**
 * 【このファイルの役割】画面が割れて、破片が飛び散る演出の部品（コンポーネント）
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回割れるか」は書きません。
 * （何回割れるかは constants/effectPresets.ts、いつ割れるかは constants/effectRules.ts で決める）
 *
 * 動き：
 *   1. EffectLayer から、再生1回ごとにこの部品が1つ作られる
 *   2. 画面全体にガラスの板を描き、割れる場所から放射状にヒビを伸ばす（ほんの一瞬）
 *      ヒビは途中で枝分かれし、となりのヒビどうしは横のヒビでつながる（クモの巣のような割れ方）
 *   3. ガラスを「ピザの切り分け × 輪切り」の形の破片に分け、外へ飛ばして重力で落とす
 *      破片には、その場所に入っていたヒビがそのまま残る
 *   4. 破片が全部画面の下へ消えたら（または最長時間が来たら）onFinish を呼ぶ
 *      → 一覧から消えて、画面からなくなる
 *
 * ScreenFlash と違って、破片1枚1枚の動きは CSS では書けないので、
 * canvas に毎コマ描いています（requestAnimationFrame）。
 *
 * 色・時間・形は constants/shatterConfig.ts から読み込んでいます（ここに数値は書かない）。
 * 割れた瞬間に光らせたいときは、ScreenFlash を同時に再生してください。
 *
 * 注意：下の画面を本当に割っているわけではありません。
 * ガラスの色の板が割れて落ち、その下から元の画面が見える仕組みです。
 */
import { useEffect, useRef } from 'react';
import {
  SHATTER_BRANCH_CHANCE,
  SHATTER_BRANCH_LENGTH,
  SHATTER_CENTER_JITTER,
  SHATTER_CRACK_COLOR,
  SHATTER_CRACK_COUNT,
  SHATTER_CRACK_GLOW_BLUR,
  SHATTER_CRACK_GLOW_COLOR,
  SHATTER_CRACK_GROW_MS,
  SHATTER_CRACK_LENGTH,
  SHATTER_CRACK_MS,
  SHATTER_CRACK_WIDTH,
  SHATTER_DURATION_MS,
  SHATTER_EDGE_COLOR,
  SHATTER_FADE_MS,
  SHATTER_GLASS_COLOR,
  SHATTER_GRAVITY,
  SHATTER_IMPACT_COLOR,
  SHATTER_IMPACT_RADIUS,
  SHATTER_LIFT,
  SHATTER_RING_RADII,
  SHATTER_SLICES,
  SHATTER_SPEED_MAX,
  SHATTER_SPEED_MIN,
  SHATTER_SPIN,
  SHATTER_WEB_CHANCE,
  SHATTER_WEB_RADII,
  SHATTER_WEB_ROUGHNESS,
} from './shatterConfig';
import type { EffectProps } from '../effectTypes';
import './GlassShatter.css';

/** 点の位置 [x, y]（px） */
type Point = [number, number];

/** 破片1枚の情報 */
type Shard = {
  points: Point[]; // 破片の角の位置（破片の中心から見た位置）
  radius: number; // 破片の中心から、いちばん遠い角までの距離（画面外に出たかの判定に使う）
  x: number; // 破片の中心の位置
  y: number;
  vx: number; // 1コマで進む量
  vy: number;
  angle: number; // いまの回転角度
  spin: number; // 1コマで回る量
  cracks: Path2D; // この破片の上に入っていたヒビ（破片の中心から見た位置。破片といっしょに飛ぶ）
};

/** min 以上 max 未満のランダムな数 */
const random = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * (x, y) から angle の向きへ、曲がりながら length ぶん伸びるヒビの線を作る
 * 途中で枝分かれしたヒビは branches に足す
 */
function growCrack(
  x: number,
  y: number,
  angle: number,
  length: number,
  branches: Point[][] | null,
): Point[] {
  const line: Point[] = [[x, y]];
  let rest = length;
  while (rest > 0) {
    const step = random(8, 30); // 1回に伸ばす長さ
    angle += random(-0.3, 0.3); // 少しだけ曲げる
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    line.push([x, y]);
    rest -= step;

    // ときどき、横へ枝分かれする（枝からさらに枝分かれはしない）
    if (branches && Math.random() < SHATTER_BRANCH_CHANCE) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const branchAngle = angle + side * random(0.4, 0.9);
      branches.push(growCrack(x, y, branchAngle, SHATTER_BRANCH_LENGTH * random(0.5, 1.2), null));
    }
  }
  return line;
}

/** ヒビの線の上で、割れる場所 (cx, cy) から距離 r をはじめて超えた点（届かなければ null） */
function pointAtDistance(line: Point[], cx: number, cy: number, r: number): Point | null {
  return line.find(([x, y]) => Math.hypot(x - cx, y - cy) >= r) ?? null;
}

/**
 * 2つの点 from と to を、ギザギザの線でつなぐ（クモの巣の横のヒビ）
 * 本物の割れ方に近づけるため、まん中を少しだけ割れる場所のほうへへこませる
 */
function makeWebCrack(from: Point, to: Point, cx: number, cy: number): Point[] {
  const pieces = Math.max(2, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 12));
  const line: Point[] = [];
  for (let i = 0; i <= pieces; i++) {
    const t = i / pieces;
    const sag = 1 - 0.08 * Math.sin(Math.PI * t); // まん中ほど内側へ（最大 8%）
    const jitter = i === 0 || i === pieces ? 0 : SHATTER_WEB_ROUGHNESS; // 両はしはずらさない
    const x = cx + (from[0] + (to[0] - from[0]) * t - cx) * sag + random(-jitter, jitter);
    const y = cy + (from[1] + (to[1] - from[1]) * t - cy) * sag + random(-jitter, jitter);
    line.push([x, y]);
  }
  return line;
}

/** 割れる場所 (cx, cy) から放射状に伸びるヒビ・枝分かれ・クモの巣の横のヒビを、まとめて作る */
function makeCracks(cx: number, cy: number): Point[][] {
  const branches: Point[][] = [];
  const radials: Point[][] = [];
  for (let i = 0; i < SHATTER_CRACK_COUNT; i++) {
    // ヒビが均等に広がるように、向きを少しずつずらす
    const angle = (i / SHATTER_CRACK_COUNT) * Math.PI * 2 + random(0, 0.5);
    // このヒビの長さ（1本ずつばらつかせる）
    radials.push(growCrack(cx, cy, angle, SHATTER_CRACK_LENGTH * random(0.5, 1.5), branches));
  }

  // となりどうしの放射状のヒビを、同じ距離のところで横につなぐ（クモの巣）
  const webs: Point[][] = [];
  SHATTER_WEB_RADII.forEach((r) => {
    radials.forEach((line, i) => {
      if (Math.random() >= SHATTER_WEB_CHANCE) return;
      const next = radials[(i + 1) % radials.length];
      const from = pointAtDistance(line, cx, cy, r);
      const to = pointAtDistance(next, cx, cy, r);
      if (from && to) webs.push(makeWebCrack(from, to, cx, cy));
    });
  });

  return [...radials, ...branches, ...webs];
}

/**
 * ヒビの線のうち、割れる場所から reach px 以内の部分だけをつなぐ（ヒビが伸びていく途中を描くため）
 * 線がまだ1本も届いていなければ、何もしない
 */
function traceCrackUntil(
  ctx: CanvasRenderingContext2D,
  line: Point[],
  cx: number,
  cy: number,
  reach: number,
) {
  let started = false;
  for (const [x, y] of line) {
    if (Math.hypot(x - cx, y - cy) > reach) break;
    if (started) {
      ctx.lineTo(x, y);
    } else {
      ctx.moveTo(x, y);
      started = true;
    }
  }
}

/**
 * ヒビの線のうち、破片の上にありそうな部分だけを集める（破片の中心 (mx, my) から見た位置に直す）
 * 破片からはみ出した部分は、描くときに破片の形で切り取る
 */
function collectShardCracks(cracks: Point[][], mx: number, my: number, radius: number): Path2D {
  const path = new Path2D();
  cracks.forEach((line) => {
    for (let i = 1; i < line.length; i++) {
      const [x0, y0] = line[i - 1];
      const [x1, y1] = line[i];
      // 線の両はしのどちらかが、破片のまわりにあれば使う（30 = ヒビ1回ぶんの長さのゆとり）
      const near = Math.min(Math.hypot(x0 - mx, y0 - my), Math.hypot(x1 - mx, y1 - my));
      if (near > radius + 30) continue;
      path.moveTo(x0 - mx, y0 - my);
      path.lineTo(x1 - mx, y1 - my);
    }
  });
  return path;
}

/** 割れる場所 (cx, cy) を中心に、画面を破片に分ける（ヒビも破片ごとに分けて持たせる） */
function makeShards(cx: number, cy: number, screenDiagonal: number, cracks: Point[][]): Shard[] {
  // 輪切りの位置：中心（0）から、設定の位置、最後は画面のすみまで
  const radii = [0, ...SHATTER_RING_RADII, screenDiagonal];
  // ピザの切り分けの向き（少しランダムにずらして、割れ方を自然にする）
  const angles = Array.from(
    { length: SHATTER_SLICES },
    (_, i) => (i / SHATTER_SLICES) * Math.PI * 2 + random(-0.15, 0.15),
  );

  const shards: Shard[] = [];
  for (let r = 0; r < radii.length - 1; r++) {
    for (let a = 0; a < SHATTER_SLICES; a++) {
      const a0 = angles[a];
      // 最後の1切れは、最初の向きに 1周（2π）足して閉じる
      const a1 = a === SHATTER_SLICES - 1 ? angles[0] + Math.PI * 2 : angles[a + 1];
      const inner = radii[r];
      const outer = radii[r + 1];

      // 破片の4つの角（画面上の位置）
      const corners: Point[] = [
        [cx + Math.cos(a0) * inner, cy + Math.sin(a0) * inner],
        [cx + Math.cos(a1) * inner, cy + Math.sin(a1) * inner],
        [cx + Math.cos(a1) * outer, cy + Math.sin(a1) * outer],
        [cx + Math.cos(a0) * outer, cy + Math.sin(a0) * outer],
      ];
      // 破片の中心（4つの角の平均）
      const mx = corners.reduce((sum, p) => sum + p[0], 0) / corners.length;
      const my = corners.reduce((sum, p) => sum + p[1], 0) / corners.length;
      // 角の位置を「破片の中心から見た位置」に直す（回転させやすくするため）
      const points = corners.map(([px, py]): Point => [px - mx, py - my]);
      const radius = Math.max(...points.map(([px, py]) => Math.hypot(px, py)));

      // 割れる場所から外へ向かって飛ばす
      const direction = Math.atan2(my - cy, mx - cx);
      const speed = random(SHATTER_SPEED_MIN, SHATTER_SPEED_MAX);
      shards.push({
        points,
        radius,
        x: mx,
        y: my,
        vx: Math.cos(direction) * speed,
        vy: Math.sin(direction) * speed - SHATTER_LIFT,
        angle: 0,
        spin: random(-SHATTER_SPIN, SHATTER_SPIN),
        cracks: collectShardCracks(cracks, mx, my, radius),
      });
    }
  }
  return shards;
}

/** 点のならびを、線でつないだ形にする（塗る・線を引くのはこのあと） */
function tracePath(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
}

function GlassShatter({ onFinish }: EffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // onFinish は再描画のたびに新しくなることがあるので、いつも最新のものを ref に入れておく
  // （アニメーションの useEffect をやり直さずに、最新の onFinish を呼べる）
  // 描画中に ref を書きかえると eslint（react-hooks）に怒られるので、useEffect の中で入れかえる
  // （hooks/useGitCommandEvent.ts と同じやり方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      onFinishRef.current(); // 描けない環境では、何もせずすぐ終わる
      return;
    }

    // 画面の大きさに合わせる（高解像度の画面でもくっきり見えるように、画素数を増やす）
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    ctx.scale(pixelRatio, pixelRatio);

    // 割れる場所（画面の中心から少しずらす）
    const cx = width / 2 + random(-0.5, 0.5) * width * SHATTER_CENTER_JITTER;
    const cy = height / 2 + random(-0.5, 0.5) * height * SHATTER_CENTER_JITTER;
    const cracks = makeCracks(cx, cy);
    // ヒビのいちばん遠い点までの距離（ヒビが伸びきったかの目安）
    const crackReachMax = Math.max(...cracks.flat().map(([x, y]) => Math.hypot(x - cx, y - cy)));
    const shards = makeShards(cx, cy, Math.hypot(width, height), cracks);

    const startTime = performance.now();
    let lastTime = startTime;
    let frameId = 0;
    let finished = false;

    const finish = () => {
      if (finished) return; // 2回呼ばないようにする
      finished = true;
      ctx.clearRect(0, 0, width, height);
      onFinishRef.current();
    };

    // 1コマぶん描く（requestAnimationFrame から毎コマ呼ばれる）
    const drawFrame = () => {
      // 開始時刻と同じ時計を使い、フレーム時刻との差で経過時間が負になるのを防ぐ。
      const now = performance.now();
      const elapsed = now - startTime;
      // 画面の書きかえ速度（60fps / 120fps）が違っても同じ速さで動くように、
      // 「60fps の何コマぶん進んだか」を計算する（止まっていたときに飛びすぎないよう上限 3）
      const step = Math.min(3, (now - lastTime) / (1000 / 60));
      lastTime = now;
      ctx.clearRect(0, 0, width, height);

      if (elapsed < SHATTER_CRACK_MS) {
        // ---- 割れる直前：ガラスの板に、割れる場所からヒビが伸びていく ----
        // 伸び方：最初は速く、だんだんゆっくり（1 - (1 - t)^3）
        const growth = Math.min(1, elapsed / SHATTER_CRACK_GROW_MS);
        const eased = 1 - (1 - growth) ** 3;

        ctx.fillStyle = SHATTER_GLASS_COLOR;
        ctx.fillRect(0, 0, width, height);

        // 割れる場所の白い衝撃の光（ヒビが伸びるのに合わせて広がり、だんだん弱まる）
        const impactRadius = SHATTER_IMPACT_RADIUS * (0.5 + eased);
        const impact = ctx.createRadialGradient(cx, cy, 0, cx, cy, impactRadius);
        impact.addColorStop(0, SHATTER_IMPACT_COLOR);
        impact.addColorStop(1, 'transparent');
        ctx.globalAlpha = 1 - 0.6 * eased;
        ctx.fillStyle = impact;
        ctx.fillRect(cx - impactRadius, cy - impactRadius, impactRadius * 2, impactRadius * 2);
        ctx.globalAlpha = 1;

        // ヒビの線（全部を1つの形にまとめて、1回で描く。光のぼかしは重いので1回だけにする）
        ctx.strokeStyle = SHATTER_CRACK_COLOR;
        ctx.lineWidth = SHATTER_CRACK_WIDTH;
        ctx.lineJoin = 'round';
        ctx.shadowColor = SHATTER_CRACK_GLOW_COLOR;
        ctx.shadowBlur = SHATTER_CRACK_GLOW_BLUR;
        ctx.beginPath();
        cracks.forEach((line) => traceCrackUntil(ctx, line, cx, cy, crackReachMax * eased));
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        // ---- 割れた瞬間から：破片が飛び散って落ちる ----
        const fadeStart = SHATTER_DURATION_MS - SHATTER_FADE_MS;
        ctx.globalAlpha = 1 - Math.max(0, (elapsed - fadeStart) / SHATTER_FADE_MS);
        ctx.fillStyle = SHATTER_GLASS_COLOR;
        ctx.strokeStyle = SHATTER_EDGE_COLOR;
        ctx.lineWidth = 1.2;

        let anyVisible = false;
        shards.forEach((shard) => {
          shard.vy += SHATTER_GRAVITY * step;
          shard.x += shard.vx * step;
          shard.y += shard.vy * step;
          shard.angle += shard.spin * step;
          if (shard.y - shard.radius < height) anyVisible = true; // まだ画面に少しでも残っている

          ctx.save();
          ctx.translate(shard.x, shard.y);
          ctx.rotate(shard.angle);
          tracePath(ctx, shard.points);
          ctx.closePath();
          ctx.fill();

          // 破片の上のヒビ（破片の形で切り取って、はみ出さないようにする）
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = SHATTER_CRACK_COLOR;
          ctx.lineWidth = SHATTER_CRACK_WIDTH;
          ctx.stroke(shard.cracks);
          ctx.restore();

          ctx.stroke(); // 破片のふち
          ctx.restore();
        });
        ctx.globalAlpha = 1;

        // 破片が全部落ちたか、最長時間が来たら終わり
        if (!anyVisible || elapsed >= SHATTER_DURATION_MS) {
          finish();
          return;
        }
      }
      frameId = requestAnimationFrame(drawFrame);
    };

    frameId = requestAnimationFrame(drawFrame);

    // この部品が画面から消えるとき（途中で止められたときも）、描くのをやめる
    return () => cancelAnimationFrame(frameId);
  }, []);

  return <canvas ref={canvasRef} className="glass-shatter" />;
}

export default GlassShatter;
