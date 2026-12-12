/**
 * 【このファイルの役割】虹色の尾の流れ星が流れる演出の部品（コンポーネント）
 *
 * 画面全体を覆う <canvas> を置き、そこに 2D で流れ星を描きます。
 * 見た目は Magic UI の Meteors をもとにしています（https://magicui.design/docs/components/meteors）。
 * 背景は透明で光を足すだけなので、ほかの演出と重ねても邪魔をしません。
 *
 * 動き：
 *   1. 画面に出たら、canvas の準備をする（effects/Meteors/meteorsCanvas.ts）
 *   2. 流れ星の場所・時間・色を、ランダムに決める（effects/Meteors/meteorsShape.ts）
 *   3. 毎フレーム、その瞬間の流れ星を描く（1本ずつ少しずつ遅れて流れる）
 *   4. METEORS_TOTAL_MS（ミリ秒）がたったら onFinish を呼ぶ → 画面から消える
 *   5. 画面から消えるときに、描くのをやめる
 *
 * 時間や色などの数値は effects/Meteors/meteorsConfig.ts から読み込みます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import { METEORS_TOTAL_MS } from './meteorsConfig';
import { drawMeteorsFrame, setupMeteorsCanvas } from './meteorsCanvas';
import { createMeteors } from './meteorsShape';
import type { EffectProps } from '../effectTypes';
import './Meteors.css';

function Meteors({ onFinish }: EffectProps) {
  // 画面に置いた <canvas> を、あとで JS から触るための「取っ手」
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // いつも最新の onFinish を呼べるように、描き直すたびに入れかえる
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // 部品が画面に出たときに1回だけ動く
  useEffect(() => {
    // canvas の準備をする（失敗したら null。そのときは何も出ないが、時間がたてば終わる）
    const canvas = canvasRef.current;
    const meteorsCanvas = canvas ? setupMeteorsCanvas(canvas) : null;

    // この1回で流れる流れ星を、ランダムに決める
    const meteors = meteorsCanvas ? createMeteors(meteorsCanvas.width, meteorsCanvas.height) : [];

    const startTime = performance.now(); // 演出が始まった時刻
    let frameId = 0; // 次のフレームの予約番号（取り消すときに使う）

    // 1フレーム分を描いて、次のフレームを予約する（これをくり返す）
    const renderFrame = (now: number) => {
      if (!meteorsCanvas) return;
      drawMeteorsFrame(meteorsCanvas, meteors, now - startTime);
      frameId = window.requestAnimationFrame(renderFrame);
    };
    if (meteorsCanvas) frameId = window.requestAnimationFrame(renderFrame);

    // 全部が流れきったら、onFinish を呼ぶ予約をする
    const timerId = window.setTimeout(() => {
      onFinishRef.current();
    }, METEORS_TOTAL_MS);

    // 部品が画面から消えるときの後片付け
    return () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="meteors" />;
}

export default Meteors;
