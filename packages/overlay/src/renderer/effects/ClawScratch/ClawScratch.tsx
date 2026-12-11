/**
 * 【このファイルの役割】画面に爪痕が3本刻まれる演出の部品（コンポーネント）
 *
 * 画面全体を覆う <canvas> を置き、そこに 2D で爪痕を描きます。
 *
 * 動き：
 *   1. 画面に出たら、canvas の準備をする（effects/ClawScratch/clawScratchCanvas.ts）
 *   2. 爪痕3本の形と場所を、ランダムに決める（effects/ClawScratch/clawScratchShape.ts）
 *   3. 毎フレーム、その瞬間の爪痕を描く
 *        - 刻み始めた瞬間に、画面を揺らして白くフラッシュさせる
 *        - 刃先が右上から左下へ走り、えぐれた溝が残っていく
 *   4. 刻み終わってしばらくしたら、だんだん消える
 *   5. 全体の時間がたったら onFinish を呼ぶ → 画面から消える
 *   6. 画面から消えるときに、描くのをやめる
 *
 * 時間や色などの数値は effects/ClawScratch/clawScratchConfig.ts から読み込みます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import {
  CLAW_SCRATCH_FLASH_DECAY_PER_SEC,
  CLAW_SCRATCH_FLASH_OPACITY,
  CLAW_SCRATCH_SHAKE_DECAY_PER_SEC,
  CLAW_SCRATCH_SHAKE_PX,
} from './clawScratchConfig';
import { drawClawScratchFrame, setupClawCanvas } from './clawScratchCanvas';
import {
  calcFadeOpacity,
  calcTotalDurationMs,
  createClawScratches,
  type ClawScratchLine,
} from './clawScratchShape';
import type { EffectProps } from '../effectTypes';
import './ClawScratch.css';

// 1秒 = 1000ミリ秒
const MS_PER_SECOND = 1000;

// タブが裏に回って久しぶりに描くときなどに、時間が一気に進みすぎないようにする上限（ミリ秒）
const MAX_FRAME_DELTA_MS = 50;

// 「value が、1秒あたり decayPerSec の速さで、deltaMs のあいだに減った値」を出す
function decay(value: number, decayPerSec: number, deltaMs: number): number {
  return value * Math.exp((-decayPerSec * deltaMs) / MS_PER_SECOND);
}

function ClawScratch({ onFinish }: EffectProps) {
  // 画面に置いた <canvas> を、あとで JS から触るための「取っ手」
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // onFinish を覚えておく箱。いつも最新の onFinish を呼べるように、描き直すたびに入れかえる
  // （LightningStrike.tsx と同じ書き方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // 部品が画面に出たときに1回だけ動く（[] を渡しているため）
  useEffect(() => {
    // canvas の準備をする（失敗したら null。そのときは何も出ないが、時間がたてば終わる）
    const canvas = canvasRef.current;
    const clawCanvas = canvas ? setupClawCanvas(canvas) : null;

    // この1回の爪痕の形と場所を、ランダムに決める
    const scratches = clawCanvas ? createClawScratches(clawCanvas.width, clawCanvas.height) : [];
    const totalMs = scratches.length > 0 ? calcTotalDurationMs(scratches) : 0;

    const startedScratches = new Set<ClawScratchLine>(); // もう刻み始めた爪痕（揺れを1回だけ起こすため）
    let shake = 0; // いまの揺れの強さ（px）
    let flashOpacity = 0; // いまのフラッシュの濃さ

    const startTime = performance.now(); // 演出が始まった時刻
    let lastTime = startTime; // 前のフレームの時刻
    let frameId = 0; // 次のフレームの予約番号（取り消すときに使う）

    // 1フレーム分を描いて、次のフレームを予約する（これをくり返す）
    const renderFrame = (now: number) => {
      if (!clawCanvas || !canvas) return;

      const deltaMs = Math.min(now - lastTime, MAX_FRAME_DELTA_MS);
      lastTime = now;
      const ageMs = now - startTime;

      // 揺れとフラッシュは、時間とともに弱まっていく
      shake = decay(shake, CLAW_SCRATCH_SHAKE_DECAY_PER_SEC, deltaMs);
      flashOpacity = decay(flashOpacity, CLAW_SCRATCH_FLASH_DECAY_PER_SEC, deltaMs);

      // 刻み始めた瞬間の爪痕があれば、揺れとフラッシュを最大にする
      for (const scratch of scratches) {
        if (ageMs >= scratch.startMs && !startedScratches.has(scratch)) {
          startedScratches.add(scratch);
          shake = CLAW_SCRATCH_SHAKE_PX;
          flashOpacity = CLAW_SCRATCH_FLASH_OPACITY;
        }
      }

      drawClawScratchFrame(clawCanvas, scratches, { ageMs, shake, flashOpacity });

      // 最後は canvas ごと、だんだん透明にして消す
      canvas.style.opacity = String(calcFadeOpacity(ageMs, totalMs));

      // 次の画面の書きかえのタイミングで、もう一度 renderFrame を呼んでもらう
      frameId = window.requestAnimationFrame(renderFrame);
    };

    // 準備ができていれば、描き始める
    if (clawCanvas) frameId = window.requestAnimationFrame(renderFrame);

    // 全体の時間がたったら、onFinish を呼ぶ予約をする
    const timerId = window.setTimeout(() => {
      onFinishRef.current();
    }, totalMs);

    // 部品が画面から消えるときの後片付け
    return () => {
      window.clearTimeout(timerId); // まだ待っている予約を取り消す
      window.cancelAnimationFrame(frameId); // 次のフレームを描くのをやめる
    };
  }, []);

  return <canvas ref={canvasRef} className="claw-scratch" />;
}

export default ClawScratch;
