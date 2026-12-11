/**
 * 【このファイルの役割】光の筋の中に、光へ続く階段が現れる演出の部品（コンポーネント）
 *
 * 光の筋は、今ある LightRays（effects/LightRays/）をそのまま使います（中身は変えていません）。
 * そのまわりに、WebGL で描いた「雲」と「階段」を重ねます。重なる順番は下のとおりです。
 *   1. うしろの雲（canvas）
 *   2. 光の筋（LightRays）
 *   3. 階段と、階段の手前にかかる雲（canvas）
 * 背景は透明なので、まわりは下の画面がそのまま見えます。
 *
 * 動き：
 *   1. 雲がわき出て、光が差し込む
 *   2. 階段が下から1段ずつ現れ、上のほうは光に溶ける。連なったら下の段から1段ずつ消えていく
 *   3. 光が消えるのに合わせて全部消え、LightRays が onFinish を呼ぶ → 画面から消える
 *
 * 時間や色などの数値は effects/LightRaysStairs/lightRaysStairsConfig.ts から読み込みます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import LightRays from '../LightRays/LightRays';
import { LIGHT_RAYS_SPEED } from '../LightRays/lightRaysConfig';
import type { EffectProps } from '../effectTypes';
import { calcStairsEnvelope } from './lightRaysStairsMotion';
import {
  disposeStairsGl,
  drawStairsFrame,
  setupStairsGl,
  type StairsGl,
} from './lightRaysStairsWebGl';
import './LightRaysStairs.css';

// ミリ秒を秒にするための数
const MS_PER_SECOND = 1000;

function LightRaysStairs({ onFinish, event }: EffectProps) {
  // 画面に置いた2枚の <canvas> を、あとで JS から触るための「取っ手」
  const backCanvasRef = useRef<HTMLCanvasElement>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement>(null);

  // 部品が画面に出たときに1回だけ動く
  useEffect(() => {
    // canvas から WebGL の準備をする（失敗したら null。そのときは雲や階段は出ないが、光は出る）
    const layers = [
      backCanvasRef.current ? setupStairsGl(backCanvasRef.current, 'back') : null,
      frontCanvasRef.current ? setupStairsGl(frontCanvasRef.current, 'front') : null,
    ].filter((layer): layer is StairsGl => layer !== null);

    const startTime = performance.now(); // 始まった時刻
    let frameId = 0; // 次のフレームの予約番号（取り消すときに使う）

    // 1フレーム分を描いて、次のフレームを予約する（これをくり返す）
    const renderFrame = (now: number) => {
      const ageMs = now - startTime;
      const env = calcStairsEnvelope(ageMs);
      const timeSec = (ageMs / MS_PER_SECOND) * LIGHT_RAYS_SPEED;
      layers.forEach((layer) => drawStairsFrame(layer, timeSec, env));
      frameId = window.requestAnimationFrame(renderFrame);
    };
    if (layers.length > 0) frameId = window.requestAnimationFrame(renderFrame);

    // 部品が画面から消えるときの後片付け
    return () => {
      window.cancelAnimationFrame(frameId);
      layers.forEach(disposeStairsGl);
    };
  }, []);

  // 終わりの合図（onFinish）は、光（LightRays）が消えたときに LightRays から呼ばれる
  return (
    <>
      <canvas ref={backCanvasRef} className="light-rays-stairs" />
      <LightRays onFinish={onFinish} event={event} />
      <canvas ref={frontCanvasRef} className="light-rays-stairs" />
    </>
  );
}

export default LightRaysStairs;
