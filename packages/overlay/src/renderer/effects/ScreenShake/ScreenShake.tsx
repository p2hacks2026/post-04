/**
 * 【このファイルの役割】画面全体がガタガタ揺れる演出の部品（コンポーネント）
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回揺れるか」は書きません。
 * （何回揺れるかは constants/effectPresets.ts、いつ揺れるかは constants/effectRules.ts で決める）
 *
 * オーバーレイは透明な窓なので、下のデスクトップやほかのアプリを直接は動かせません。
 * そこで、次のしくみで「画面が揺れた」ように見せています。
 *
 * 動き：
 *   1. EffectLayer から、再生1回ごとにこの部品が1つ作られる
 *   2. main プロセスに頼んで、いまの画面を1枚撮ってもらう（main/services/screenCapture.ts）
 *   3. 撮った写真を画面全体に貼る（本物の画面とぴったり重なるので、貼った瞬間は見分けがつかない）
 *   4. その写真を上下左右にずらしたり、かたむけたりして揺らす。揺れはだんだん小さくなる
 *   5. 揺れがおさまったら onFinish を呼ぶ → 写真が消えて、本物の画面に戻る
 *
 * 注意：
 *   - 画面を撮るのに少し時間がかかるので、合図から揺れ始めまで、ほんの少し遅れます
 *   - 揺れている間に画面が変わっても、写真のほうは変わりません（揺れは一瞬なので気にならない）
 *   - Mac では「画面収録」の許可が必要です（くわしくは main/services/screenCapture.ts）
 *     撮れなかったときは、何もせずに終わります
 *
 * 強さ・時間は同じフォルダの shakeConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import { useEffect, useRef, useState } from 'react';
import type { EffectProps } from '../effectTypes';
import {
  SHAKE_AMPLITUDE_PX,
  SHAKE_BACKGROUND_COLOR,
  SHAKE_DECAY_POWER,
  SHAKE_DURATION_MS,
  SHAKE_ROTATE_DEG,
  SHAKE_STEP_MS,
  SHAKE_ZOOM,
} from './shakeConfig';
import './ScreenShake.css';

/** min 以上 max 未満のランダムな数 */
const random = (min: number, max: number) => min + Math.random() * (max - min);

function ScreenShake({ onFinish }: EffectProps) {
  // 撮った画面の写真（まだ撮れていないときは null）
  const [image, setImage] = useState<string | null>(null);
  // 写真の読み込みが終わったか（終わってから揺らし始める）
  const [loaded, setLoaded] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  // onFinish は再描画のたびに新しくなることがあるので、いつも最新のものを ref に入れておく
  // （hooks/useGitCommandEvent.ts、GlassShatter.tsx と同じやり方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // 1. 部品が出たら、main プロセスに画面を撮ってもらう
  useEffect(() => {
    let cancelled = false; // 撮っている間に部品が消えたら、結果を使わない
    window.overlayApi.captureScreen().then((dataUrl) => {
      if (cancelled) return;
      if (dataUrl) {
        setImage(dataUrl);
      } else {
        onFinishRef.current(); // 撮れなかったときは、何もせずに終わる
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. 写真の読み込みが終わったら、揺らし始める
  useEffect(() => {
    const img = imageRef.current;
    if (!loaded || !img) return;

    const startTime = performance.now();
    let lastStep = -Infinity; // 最後に揺れの向きを変えた時刻
    let frameId = 0;

    // 1コマぶん動かす（requestAnimationFrame から毎コマ呼ばれる）
    const drawFrame = (now: number) => {
      const elapsed = now - startTime;

      // 時間が来たら終わり
      if (elapsed >= SHAKE_DURATION_MS) {
        onFinishRef.current();
        return;
      }

      // 決まった間隔ごとに、新しい向きへずらす（毎コマ変えると細かすぎて、揺れに見えない）
      if (now - lastStep >= SHAKE_STEP_MS) {
        lastStep = now;
        // 揺れの強さ：最初が 1、時間がたつほど 0 に近づく
        const strength = (1 - elapsed / SHAKE_DURATION_MS) ** SHAKE_DECAY_POWER;
        const x = random(-1, 1) * SHAKE_AMPLITUDE_PX * strength;
        const y = random(-1, 1) * SHAKE_AMPLITUDE_PX * strength;
        const rotate = random(-1, 1) * SHAKE_ROTATE_DEG * strength;
        // 画面の描き直しをせずに動かすため、React の state ではなく直接 style を変える
        img.style.transform = `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${SHAKE_ZOOM})`;
      }

      frameId = requestAnimationFrame(drawFrame);
    };

    frameId = requestAnimationFrame(drawFrame);

    // この部品が画面から消えるとき（途中で止められたときも）、動かすのをやめる
    return () => cancelAnimationFrame(frameId);
  }, [loaded]);

  // まだ写真が無いあいだは、何も出さない
  if (!image) return null;

  return (
    <div className="screen-shake" style={{ backgroundColor: SHAKE_BACKGROUND_COLOR }}>
      <img
        ref={imageRef}
        className="screen-shake__image"
        src={image}
        alt=""
        style={{ transform: `scale(${SHAKE_ZOOM})` }}
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}

export default ScreenShake;
