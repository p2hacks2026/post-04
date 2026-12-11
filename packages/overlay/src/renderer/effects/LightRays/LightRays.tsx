/**
 * 【このファイルの役割】光の筋が差し込む演出の部品（コンポーネント）
 *
 * 画面全体を覆う <canvas> を置き、そこに WebGL で光の筋を描きます。
 * 光の形と揺れ方は、React Bits の Light Rays のシェーダー（effects/LightRays/lightRaysShader.ts）を借りています。
 * 背景は透明で光を足すだけなので、ほかの演出と重ねても邪魔をしません。
 *
 * 動き：
 *   1. 画面に出たら、canvas から WebGL の準備をする（effects/LightRays/lightRaysWebGl.ts）
 *   2. 毎フレーム、その瞬間の伸び具合と濃さを計算して描く（effects/LightRays/lightRaysMotion.ts）
 *   3. LIGHT_RAYS_DURATION_MS（ミリ秒）がたったら onFinish を呼ぶ → 画面から消える
 *   4. 画面から消えるときに、描くのをやめて WebGL の後片付けをする
 *
 * 時間や色などの数値は effects/LightRays/lightRaysConfig.ts から読み込みます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import { LIGHT_RAYS_DURATION_MS, LIGHT_RAYS_SPEED } from './lightRaysConfig';
import type { EffectProps } from '../effectTypes';
import { calcRaysEnvelope } from './lightRaysMotion';
import { disposeRaysGl, drawRaysFrame, setupRaysGl } from './lightRaysWebGl';
import './LightRays.css';

// ミリ秒を秒にするための数
const MS_PER_SECOND = 1000;

function LightRays({ onFinish }: EffectProps) {
  // 画面に置いた <canvas> を、あとで JS から触るための「取っ手」
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // いつも最新の onFinish を呼べるように、描き直すたびに入れかえる
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // 部品が画面に出たときに1回だけ動く
  useEffect(() => {
    // canvas から WebGL の準備をする（失敗したら null。そのときは光は出ないが、時間がたてば終わる）
    const canvas = canvasRef.current;
    const raysGl = canvas ? setupRaysGl(canvas) : null;

    const startTime = performance.now(); // 始まった時刻
    let frameId = 0; // 次のフレームの予約番号（取り消すときに使う）

    // 1フレーム分を描いて、次のフレームを予約する（これをくり返す）
    const renderFrame = (now: number) => {
      if (!raysGl) return;
      const ageMs = now - startTime;
      drawRaysFrame(raysGl, (ageMs / MS_PER_SECOND) * LIGHT_RAYS_SPEED, calcRaysEnvelope(ageMs));
      frameId = window.requestAnimationFrame(renderFrame);
    };
    if (raysGl) frameId = window.requestAnimationFrame(renderFrame);

    // LIGHT_RAYS_DURATION_MS がたったら、onFinish を呼ぶ予約をする
    const timerId = window.setTimeout(() => {
      onFinishRef.current();
    }, LIGHT_RAYS_DURATION_MS);

    // 部品が画面から消えるときの後片付け
    return () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(frameId);
      if (raysGl) disposeRaysGl(raysGl);
    };
  }, []);

  return <canvas ref={canvasRef} className="light-rays" />;
}

export default LightRays;
