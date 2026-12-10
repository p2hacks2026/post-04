/**
 * 【このファイルの役割】魔法陣が現れて、右上から光が降りて爆発する演出の部品（コンポーネント）
 *
 * 魔法陣の形と光り方は esnya/magic-circle-renderer（MIT）をもとにしています。
 *
 * 画面の作り：
 *   - 3D の舞台（.magic-circle__scene）の中に、斜めに倒した魔法陣の板（.magic-circle__plate）
 *       - 下の段の canvas（大きい魔法陣 ＋ 床の光・衝撃波）
 *       - 上の段の canvas（浮いている小さい魔法陣。CSS で持ち上げる）
 *   - その上に、光の柱と爆発を描く canvas（.magic-circle__light）
 *
 * 動き：
 *   1. 画面に出たら、置き場所と canvas の準備をする（effects/MagicCircle/magicCircleLayout.ts）
 *   2. 毎フレーム、その瞬間の状態を計算して（magicCircleMotion.ts）、魔法陣（magicCircleLayer.ts）と
 *      光・爆発（magicCircleLight.ts）を描く
 *   3. MAGIC_CIRCLE_DURATION_MS（ミリ秒）がたったら onFinish を呼ぶ → 画面から消える
 *   4. 画面から消えるときに、描くのをやめる
 *
 * 時間や色などの数値は effects/MagicCircle/magicCircleConfig.ts から読み込みます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import {
  MAGIC_CIRCLE_DRAW_MS,
  MAGIC_CIRCLE_DURATION_MS,
  MAGIC_CIRCLE_UPPER_HEIGHT_RATIO,
  MAGIC_CIRCLE_UPPER_RISE_START_MS,
  MAGIC_CIRCLE_UPPER_SCALE,
} from './magicCircleConfig';
import {
  clearCircleLayer,
  createCircleLayer,
  renderCircleLayer,
  resizeCircleLayer,
} from './magicCircleLayer';
import { applyCircleLayout, calcCircleLayout } from './magicCircleLayout';
import { createBurst, drawFloorBurst, drawSkyLight, type Burst } from './magicCircleLight';
import { calcCircleMotion } from './magicCircleMotion';
import { BASE_PARTS, OUTER_RADIUS, UPPER_PARTS } from './magicCircleShape';
import type { EffectProps } from '../effectTypes';
import './MagicCircle.css';

// ミリ秒を秒にするための数
const MS_PER_SECOND = 1000;

// ゆれの向きをランダムにするための幅（-1 〜 1）
function randomSign(): number {
  return Math.random() * 2 - 1;
}

function MagicCircle({ onFinish }: EffectProps) {
  // 画面に置いた要素を、あとで JS から触るための「取っ手」
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const upperRef = useRef<HTMLCanvasElement>(null);
  const lightRef = useRef<HTMLCanvasElement>(null);

  // いつも最新の onFinish を呼べるように、描き直すたびに入れかえる
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // 部品が画面に出たときに1回だけ動く
  useEffect(() => {
    const root = rootRef.current;
    const scene = sceneRef.current;
    const plate = plateRef.current;
    const lightCanvas = lightRef.current;
    const baseLayer = baseRef.current ? createCircleLayer(baseRef.current) : null;
    const upperLayer = upperRef.current ? createCircleLayer(upperRef.current) : null;
    const lightContext = lightCanvas?.getContext('2d') ?? null;
    const isReady =
      root && scene && plate && lightCanvas && baseLayer && upperLayer && lightContext;

    // 置き場所と大きさを決めて、要素と canvas に当てはめる
    const layout = calcCircleLayout(window.innerWidth, window.innerHeight);
    if (isReady) {
      applyCircleLayout(layout, scene, plate);
      resizeCircleLayer(baseLayer, layout);
      resizeCircleLayer(upperLayer, layout);
      lightCanvas.width = Math.round(layout.width * layout.pixelRatio);
      lightCanvas.height = Math.round(layout.height * layout.pixelRatio);
    }
    const unit = layout.radius / OUTER_RADIUS; // 模様の「半径 1」の長さ（px）

    let burst: Burst | null = null; // 爆発の部品（突き刺さった瞬間に作る）
    const startTime = performance.now();
    let frameId = 0;

    // 1フレーム分を描いて、次のフレームを予約する（これをくり返す）
    const renderFrame = (now: number) => {
      if (!isReady) return;
      const motion = calcCircleMotion(now - startTime);
      const timeSec = motion.ageMs / MS_PER_SECOND;
      if (motion.sinceImpactMs >= 0 && !burst) burst = createBurst(layout);

      // 爆発の瞬間だけ、この演出全体をゆらす
      root.style.transform = motion.shakePx
        ? `translate(${randomSign() * motion.shakePx}px, ${randomSign() * motion.shakePx}px)`
        : '';

      // 下の段：魔法陣 ＋ 同じ床の上に、照らされる光と衝撃波
      renderCircleLayer(
        baseLayer,
        layout,
        {
          parts: BASE_PARTS,
          unit,
          drawProgress: motion.ageMs / MAGIC_CIRCLE_DRAW_MS,
          timeSec,
          glow: motion.glow,
          alpha: motion.fade,
        },
        (context) => drawFloorBurst(context, layout, motion),
      );

      // 上の段：下の段からせり上がって、浮かんで回る
      upperLayer.canvas.style.transform = `translateZ(${
        layout.radius * MAGIC_CIRCLE_UPPER_HEIGHT_RATIO * motion.upperRise
      }px) scale(${MAGIC_CIRCLE_UPPER_SCALE * motion.upperScale})`;
      renderCircleLayer(upperLayer, layout, {
        parts: UPPER_PARTS,
        unit,
        drawProgress: (motion.ageMs - MAGIC_CIRCLE_UPPER_RISE_START_MS) / MAGIC_CIRCLE_DRAW_MS,
        timeSec,
        glow: motion.glow,
        alpha: motion.fade * Math.min(1, Math.max(0, motion.upperRise)),
      });

      // 光の柱と爆発
      drawSkyLight(lightContext, layout, motion, burst);

      frameId = window.requestAnimationFrame(renderFrame);
    };
    if (isReady) frameId = window.requestAnimationFrame(renderFrame);

    // MAGIC_CIRCLE_DURATION_MS がたったら、onFinish を呼ぶ予約をする
    const timerId = window.setTimeout(() => {
      onFinishRef.current();
    }, MAGIC_CIRCLE_DURATION_MS);

    // 部品が画面から消えるときの後片付け
    return () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(frameId);
      if (baseLayer) clearCircleLayer(baseLayer);
      if (upperLayer) clearCircleLayer(upperLayer);
    };
  }, []);

  return (
    <div ref={rootRef} className="magic-circle">
      <div ref={sceneRef} className="magic-circle__scene">
        <div ref={plateRef} className="magic-circle__plate">
          <canvas ref={baseRef} className="magic-circle__layer" />
          <canvas ref={upperRef} className="magic-circle__layer" />
        </div>
      </div>
      <canvas ref={lightRef} className="magic-circle__light" />
    </div>
  );
}

export default MagicCircle;
