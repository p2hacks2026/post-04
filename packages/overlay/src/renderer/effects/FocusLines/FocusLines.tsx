/**
 * 【このファイルの役割】マンガの「集中線」を画面全体に出す演出の部品（コンポーネント）
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回出すか」は書きません。
 * （何回出すかは constants/effectPresets.ts、いつ出すかは constants/effectRules.ts で決める）
 *
 * 動き：
 *   1. EffectLayer から、再生1回ごとにこの部品が1つ作られる
 *   2. 画面のふちから中心へ向かう、先のとがった線（細長い三角形）をたくさん描く
 *      中心のまわりは線が入らない「抜け」にして、そこへ目が行くようにする
 *   3. 一定の間隔で線の並びを描き直して、アニメのように線をチラチラ動かす
 *   4. 最初にだんだん濃くなり、最後にだんだん薄くなって、時間が来たら onFinish を呼ぶ
 *      → 一覧から消えて、画面からなくなる
 *
 * 線1本1本の形は CSS では書けないので、canvas に描いています（requestAnimationFrame）。
 * 色・時間・形は 同じフォルダの focusLinesConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import {
  FOCUS_LINES_ANGLE_JITTER,
  FOCUS_LINES_COLOR,
  FOCUS_LINES_COUNT,
  FOCUS_LINES_DURATION_MS,
  FOCUS_LINES_FADE_IN_MS,
  FOCUS_LINES_FADE_OUT_MS,
  FOCUS_LINES_FIT_SCREEN,
  FOCUS_LINES_INNER_MAX,
  FOCUS_LINES_INNER_MIN,
  FOCUS_LINES_REDRAW_MS,
  FOCUS_LINES_WIDTH_MAX,
  FOCUS_LINES_WIDTH_MIN,
} from './focusLinesConfig';
import type { EffectProps } from '../effectTypes';
import './FocusLines.css';

/** min 以上 max 未満のランダムな数 */
const random = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * 集中線を1回ぶん描く
 * 線は「抜けのふち（とがった先）」から「画面の外（太いほう）」へ向かう細長い三角形
 */
function drawLines(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const cx = width / 2;
  const cy = height / 2;
  // 画面のすみまでの距離。線の太いほうは、必ず画面の外に出るようにここまで伸ばす
  const outer = Math.hypot(cx, cy);
  // 抜けの形：画面に合わせるなら楕円（横と縦で大きさを変える）、合わせないなら円
  const scaleX = FOCUS_LINES_FIT_SCREEN ? cx : outer;
  const scaleY = FOCUS_LINES_FIT_SCREEN ? cy : outer;

  ctx.fillStyle = FOCUS_LINES_COLOR;
  ctx.beginPath();
  for (let i = 0; i < FOCUS_LINES_COUNT; i++) {
    // 線の向き：等間隔から少しずらして、自然なばらつきを出す
    const step = (Math.PI * 2) / FOCUS_LINES_COUNT;
    const angle = i * step + random(-0.5, 0.5) * step * FOCUS_LINES_ANGLE_JITTER * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // とがった先の位置（抜けのふち。1本ずつ長さをばらつかせる）
    const inner = random(FOCUS_LINES_INNER_MIN, FOCUS_LINES_INNER_MAX);
    const tipX = cx + cos * scaleX * inner;
    const tipY = cy + sin * scaleY * inner;

    // 太いほうの両はし（向きと直角の方向に、太さの半分ずつ広げる）
    const half = random(FOCUS_LINES_WIDTH_MIN, FOCUS_LINES_WIDTH_MAX) / 2;
    const baseX = cx + cos * outer;
    const baseY = cy + sin * outer;

    ctx.moveTo(tipX, tipY);
    ctx.lineTo(baseX - sin * half, baseY + cos * half);
    ctx.lineTo(baseX + sin * half, baseY - cos * half);
    ctx.closePath();
  }
  ctx.fill(); // 全部の線を1回で塗る（1本ずつ塗るより速い）
}

function FocusLines({ onFinish }: EffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // onFinish は再描画のたびに新しくなることがあるので、いつも最新のものを ref に入れておく
  // （hooks/useGitCommandEvent.ts、GlassShatter.tsx と同じやり方）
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

    const startTime = performance.now();
    let lastRedraw = -Infinity; // 最後に線の並びを描き直した時刻
    let frameId = 0;

    // 1コマぶん描く（requestAnimationFrame から毎コマ呼ばれる）
    const drawFrame = (now: number) => {
      const elapsed = now - startTime;

      // 時間が来たら終わり
      if (elapsed >= FOCUS_LINES_DURATION_MS) {
        ctx.clearRect(0, 0, width, height);
        onFinishRef.current();
        return;
      }

      // 濃さ：最初はだんだん濃く、最後はだんだん薄く。canvas ごと透明度を変える
      // （線を描き直さないコマでも、なめらかに薄くなる）
      const fadeIn = Math.min(1, elapsed / FOCUS_LINES_FADE_IN_MS);
      const fadeOut = Math.min(1, (FOCUS_LINES_DURATION_MS - elapsed) / FOCUS_LINES_FADE_OUT_MS);
      canvas.style.opacity = String(Math.min(fadeIn, fadeOut));

      // 決まった間隔ごとに、線の並びを新しく描き直す（チラチラ動いて見える）
      if (now - lastRedraw >= FOCUS_LINES_REDRAW_MS) {
        lastRedraw = now;
        ctx.clearRect(0, 0, width, height);
        drawLines(ctx, width, height);
      }

      frameId = requestAnimationFrame(drawFrame);
    };

    frameId = requestAnimationFrame(drawFrame);

    // この部品が画面から消えるとき（途中で止められたときも）、描くのをやめる
    return () => cancelAnimationFrame(frameId);
  }, []);

  return <canvas ref={canvasRef} className="focus-lines" />;
}

export default FocusLines;
