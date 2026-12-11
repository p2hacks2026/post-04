/**
 * 【このファイルの役割】画面がガラスのようにひび割れる演出の部品（コンポーネント）
 *
 * 画面全体を覆う <canvas> を置き、そこに 2D でひびを描きます。
 *
 * 動き：
 *   1. 画面に出たら、canvas の準備をする（effects/GlassCrack/glassCrackCanvas.ts）
 *   2. ひびの形と衝撃点を、ランダムに決める（effects/GlassCrack/glassCrackShape.ts）
 *   3. 毎フレーム、その瞬間のひびを描く
 *        - 割れた瞬間に画面を揺らし、だんだんおさめる
 *        - ひびが衝撃点から画面の端へ、一気に走る
 *   4. 割れ終わってしばらくしたら、だんだん消える
 *   5. 全体の時間がたったら onFinish を呼ぶ → 画面から消える
 *   6. 画面から消えるときに、描くのをやめる
 *
 * 時間や色などの数値は effects/GlassCrack/glassCrackConfig.ts から読み込みます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import { GLASS_CRACK_SHAKE_DECAY_PER_SEC, GLASS_CRACK_SHAKE_PX } from './glassCrackConfig';
import type { EffectProps } from '../effectTypes';
import { drawGlassCrackFrame, setupGlassCanvas } from './glassCrackCanvas';
import { calcFadeOpacity, calcTotalDurationMs, createGlassCrack } from './glassCrackShape';
import './GlassCrack.css';

// 1秒 = 1000ミリ秒
const MS_PER_SECOND = 1000;

function GlassCrack({ onFinish }: EffectProps) {
  // 画面に置いた <canvas> を、あとで JS から触るための「取っ手」
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // onFinish を覚えておく箱。いつも最新の onFinish を呼べるように、描き直すたびに入れかえる
  // （LightningStrike.tsx・ClawScratch.tsx と同じ書き方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // 部品が画面に出たときに1回だけ動く（[] を渡しているため）
  useEffect(() => {
    // canvas の準備をする（失敗したら null。そのときは何も出ないが、時間がたてば終わる）
    const canvas = canvasRef.current;
    const glassCanvas = canvas ? setupGlassCanvas(canvas) : null;

    // この1回のひびの形と衝撃点を、ランダムに決める
    const shape = glassCanvas ? createGlassCrack(glassCanvas.width, glassCanvas.height) : null;
    const totalMs = calcTotalDurationMs();

    const startTime = performance.now(); // 演出が始まった時刻
    let frameId = 0; // 次のフレームの予約番号（取り消すときに使う）

    // 1フレーム分を描いて、次のフレームを予約する（これをくり返す）
    const renderFrame = (now: number) => {
      if (!glassCanvas || !shape || !canvas) return;

      const ageMs = now - startTime;

      // 揺れは割れた瞬間がいちばん強く、時間とともにおさまっていく
      const shake =
        GLASS_CRACK_SHAKE_PX * Math.exp((-GLASS_CRACK_SHAKE_DECAY_PER_SEC * ageMs) / MS_PER_SECOND);

      drawGlassCrackFrame(glassCanvas, shape, { ageMs, shake });

      // 最後は canvas ごと、だんだん透明にして消す
      canvas.style.opacity = String(calcFadeOpacity(ageMs));

      // 次の画面の書きかえのタイミングで、もう一度 renderFrame を呼んでもらう
      frameId = window.requestAnimationFrame(renderFrame);
    };

    // 準備ができていれば、描き始める
    if (glassCanvas) frameId = window.requestAnimationFrame(renderFrame);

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

  return <canvas ref={canvasRef} className="glass-crack" />;
}

export default GlassCrack;
