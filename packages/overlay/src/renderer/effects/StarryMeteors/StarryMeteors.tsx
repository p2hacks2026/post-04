/**
 * 【このファイルの役割】瞬く星空に、白い流れ星がたくさん流れる演出の部品（コンポーネント）
 *
 * 画面全体を覆う <canvas> を置き、そこに 2D で星と流れ星を描きます。
 * 流れ星の動きは effects/Meteors（Kouske さん作）と同じ作りで、星・白い尾・本数・出る範囲を変えた別の演出です。
 * 背景は透明で光を足すだけなので、ほかの演出と重ねても邪魔をしません。
 *
 * 動き：
 *   1. 画面に出たら、canvas の準備をする（effects/StarryMeteors/starryMeteorsCanvas.ts）
 *   2. 星と流れ星の場所・時間を、ランダムに決める（effects/StarryMeteors/starryMeteorsShape.ts）
 *   3. 毎フレーム、その瞬間の星（瞬く）と流れ星を描く
 *   4. STARRY_METEORS_TOTAL_MS（ミリ秒）がたったら onFinish を呼ぶ → 画面から消える
 *   5. 画面から消えるときに、描くのをやめる
 *
 * 時間や色などの数値は effects/StarryMeteors/starryMeteorsConfig.ts から読み込みます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import { STARRY_METEORS_TOTAL_MS } from './starryMeteorsConfig';
import { drawStarryMeteorsFrame, setupStarryMeteorsCanvas } from './starryMeteorsCanvas';
import { createStarryMeteors, createTwinkleStars } from './starryMeteorsShape';
import type { EffectProps } from '../effectTypes';
import './StarryMeteors.css';

function StarryMeteors({ onFinish }: EffectProps) {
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
    const starryCanvas = canvas ? setupStarryMeteorsCanvas(canvas) : null;

    // この1回で出す星と流れ星を、ランダムに決める
    const stars = starryCanvas ? createTwinkleStars(starryCanvas.width, starryCanvas.height) : [];
    const meteors = starryCanvas
      ? createStarryMeteors(starryCanvas.width, starryCanvas.height)
      : [];

    const startTime = performance.now(); // 演出が始まった時刻
    let frameId = 0; // 次のフレームの予約番号（取り消すときに使う）

    // 1フレーム分を描いて、次のフレームを予約する（これをくり返す）
    const renderFrame = (now: number) => {
      if (!starryCanvas) return;
      drawStarryMeteorsFrame(starryCanvas, stars, meteors, now - startTime);
      frameId = window.requestAnimationFrame(renderFrame);
    };
    if (starryCanvas) frameId = window.requestAnimationFrame(renderFrame);

    // 全部が流れきったら、onFinish を呼ぶ予約をする
    const timerId = window.setTimeout(() => {
      onFinishRef.current();
    }, STARRY_METEORS_TOTAL_MS);

    // 部品が画面から消えるときの後片付け
    return () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="starry-meteors" />;
}

export default StarryMeteors;
