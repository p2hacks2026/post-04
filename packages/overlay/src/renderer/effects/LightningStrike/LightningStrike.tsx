/**
 * 【このファイルの役割】雷が1回落ちる演出の部品（コンポーネント）
 *
 * 画面全体を覆う <canvas> を置き、そこに WebGL で雷を描きます。
 * 雷の形と光り方は、React Bits の Lightning のシェーダー（effects/LightningStrike/lightningShader.ts）を借りています。
 *
 * 動き：
 *   1. 画面に出たら、canvas から WebGL の準備をする（effects/LightningStrike/lightningWebGl.ts）
 *   2. 落ちる場所と稲妻の形を、ランダムに決める
 *   3. 毎フレーム、その瞬間の雷の状態を計算して描く（effects/LightningStrike/lightningMotion.ts）
 *   4. LIGHTNING_DURATION_MS（ミリ秒）がたったら onFinish を呼ぶ → 画面から消える
 *   5. 画面から消えるときに、描くのをやめて WebGL の後片付けをする
 *
 * 時間や色などの数値は effects/LightningStrike/lightningConfig.ts から読み込みます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import {
  LIGHTNING_DURATION_MS,
  LIGHTNING_STRIKE_X_MAX_RATIO,
  LIGHTNING_STRIKE_X_MIN_RATIO,
  LIGHTNING_STRIKE_Y_RATIO,
} from './lightningConfig';
import type { EffectProps } from '../effectTypes';
import { advancePhase, calcStrikeEnvelope, createStrikeSeed } from './lightningMotion';
import { disposeLightningGl, drawLightningFrame, setupLightningGl } from './lightningWebGl';
import './LightningStrike.css';

function LightningStrike({ onFinish }: EffectProps) {
  // 画面に置いた <canvas> を、あとで JS から触るための「取っ手」
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // onFinish を覚えておく箱。いつも最新の onFinish を呼べるように、描き直すたびに入れかえる
  // （hooks/useGitCommandEvent.ts の onEventRef と同じ書き方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // 部品が画面に出たときに1回だけ動く（[] を渡しているため）
  useEffect(() => {
    // canvas から WebGL の準備をする（失敗したら null。そのときは雷は出ないが、時間がたてば終わる）
    const canvas = canvasRef.current;
    const lightningGl = canvas ? setupLightningGl(canvas) : null;

    // この1回の雷の「落ちる場所」と「形のもと」を、ランダムに決める
    const strikeXRatio =
      LIGHTNING_STRIKE_X_MIN_RATIO +
      Math.random() * (LIGHTNING_STRIKE_X_MAX_RATIO - LIGHTNING_STRIKE_X_MIN_RATIO);
    const seed = createStrikeSeed();
    let phase = Math.random(); // 揺れのスタート地点もランダムにする

    const startTime = performance.now(); // 落ち始めた時刻
    let lastTime = startTime; // 前のフレームの時刻
    let frameId = 0; // 次のフレームの予約番号（取り消すときに使う）

    // 1フレーム分を描いて、次のフレームを予約する（これをくり返す）
    const renderFrame = (now: number) => {
      if (!lightningGl) return;

      phase = advancePhase(phase, now - lastTime);
      lastTime = now;

      drawLightningFrame(lightningGl, {
        phase,
        strikeXRatio,
        strikeYRatio: LIGHTNING_STRIKE_Y_RATIO,
        seed,
        envelope: calcStrikeEnvelope(now - startTime),
      });

      // 次の画面の書きかえのタイミングで、もう一度 renderFrame を呼んでもらう
      frameId = window.requestAnimationFrame(renderFrame);
    };

    // WebGL の準備ができていれば、描き始める
    if (lightningGl) frameId = window.requestAnimationFrame(renderFrame);

    // LIGHTNING_DURATION_MS がたったら、onFinish を呼ぶ予約をする
    const timerId = window.setTimeout(() => {
      onFinishRef.current();
    }, LIGHTNING_DURATION_MS);

    // 部品が画面から消えるときの後片付け
    return () => {
      window.clearTimeout(timerId); // まだ待っている予約を取り消す
      window.cancelAnimationFrame(frameId); // 次のフレームを描くのをやめる
      if (lightningGl) disposeLightningGl(lightningGl); // GPU から消す
    };
  }, []);

  return <canvas ref={canvasRef} className="lightning-strike" />;
}

export default LightningStrike;
