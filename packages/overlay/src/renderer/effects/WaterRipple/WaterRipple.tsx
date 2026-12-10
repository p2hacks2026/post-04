/**
 * 【このファイルの役割】水たまりに水滴が落ちて、波紋が広がる演出の部品（コンポーネント）
 *
 * 画面全体を覆う <canvas> を置き、そこに WebGL で波紋を描きます。
 * 背景は透明のままで、波で傾いた水面に光が当たったときの「明るい所」と「暗い所」だけを描きます。
 *
 * 動き：
 *   1. 画面に出たら、canvas から WebGL の準備をする（effects/WaterRipple/waterRippleWebGl.ts）
 *   2. この1回で落ちる水滴（場所・時間・大きさ）を、ランダムに決める（effects/WaterRipple/waterRippleMotion.ts）
 *   3. 毎フレーム、
 *        - 落ちる時間になった水滴を落とす
 *        - 経過時間ぶんだけ水面の計算をすすめる（波が広がる）
 *        - いまの水面を画面に描く
 *   4. 最後はだんだん消えて、WATER_RIPPLE_DURATION_MS がたったら onFinish を呼ぶ → 画面から消える
 *   5. 画面から消えるときに、描くのをやめて WebGL の後片付けをする
 *
 * 時間や色などの数値は effects/WaterRipple/waterRippleConfig.ts から読み込みます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import { WATER_RIPPLE_DURATION_MS } from './waterRippleConfig';
import type { EffectProps } from '../effectTypes';
import { calcFadeOpacity, calcTargetSteps, createWaterDrops } from './waterRippleMotion';
import {
  addDrop,
  disposeRippleGl,
  drawRippleFrame,
  setupRippleGl,
  stepSurface,
} from './waterRippleWebGl';
import './WaterRipple.css';

function WaterRipple({ onFinish }: EffectProps) {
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
    // canvas から WebGL の準備をする（失敗したら null。そのときは何も出ないが、時間がたてば終わる）
    const canvas = canvasRef.current;
    const rippleGl = canvas ? setupRippleGl(canvas) : null;

    // この1回で落ちる水滴の一覧（落ちる順）
    const drops = canvas ? createWaterDrops(canvas.clientWidth, canvas.clientHeight) : [];
    let nextDropIndex = 0; // 次に落とす水滴の番号
    let doneSteps = 0; // ここまでに水面を計算した回数

    const startTime = performance.now(); // 演出が始まった時刻
    let frameId = 0; // 次のフレームの予約番号（取り消すときに使う）

    // 1フレーム分を描いて、次のフレームを予約する（これをくり返す）
    const renderFrame = (now: number) => {
      if (!rippleGl) return;
      const ageMs = now - startTime;

      // 落ちる時間になった水滴を落とす
      while (nextDropIndex < drops.length && drops[nextDropIndex].atMs <= ageMs) {
        addDrop(rippleGl, drops[nextDropIndex]);
        nextDropIndex++;
      }

      // 経過時間ぶんだけ、水面の計算をすすめる
      const targetSteps = calcTargetSteps(ageMs, doneSteps);
      while (doneSteps < targetSteps) {
        stepSurface(rippleGl);
        doneSteps++;
      }

      // いまの水面を描く（最後はだんだん薄くする）
      drawRippleFrame(rippleGl, calcFadeOpacity(ageMs));

      // 次の画面の書きかえのタイミングで、もう一度 renderFrame を呼んでもらう
      frameId = window.requestAnimationFrame(renderFrame);
    };

    // WebGL の準備ができていれば、描き始める
    if (rippleGl) frameId = window.requestAnimationFrame(renderFrame);

    // WATER_RIPPLE_DURATION_MS がたったら、onFinish を呼ぶ予約をする
    const timerId = window.setTimeout(() => {
      onFinishRef.current();
    }, WATER_RIPPLE_DURATION_MS);

    // 部品が画面から消えるときの後片付け
    return () => {
      window.clearTimeout(timerId); // まだ待っている予約を取り消す
      window.cancelAnimationFrame(frameId); // 次のフレームを描くのをやめる
      if (rippleGl) disposeRippleGl(rippleGl); // GPU から消す
    };
  }, []);

  return <canvas ref={canvasRef} className="water-ripple" />;
}

export default WaterRipple;
