/**
 * 【このファイルの役割】ブラウン管テレビの電源を切ったように画面が一瞬で消え、最後に「ぷっちゅん」と光が弾ける演出の部品
 *
 * CrtOff（いずみさん作）をもとにした別の演出です。CrtOff はそのまま残しています。
 * 見た目はパチスロの「プチュン」風：一瞬で線 → 点になり、横一線のピンクの光と青白い光がはじけて消える。
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回出すか」は書きません。
 * （何回出すかは constants/effectPresets.ts、いつ出すかは constants/effectRules.ts で決める）
 *
 * 動き：
 *   1. EffectLayer から、再生1回ごとにこの部品が1つ作られる
 *   2. main プロセスに頼んで、いまの画面を1枚撮ってもらう（CrtOff・ScreenShake と同じしくみ）
 *   3. 撮った写真を画面全体に貼り、上下からつぶして、白く光る横1本の線にする
 *   4. 線を左右から縮めて、光る点にする
 *   5. 点がキュッと小さく・まぶしくなる（ぷっ）
 *   6. 弾ける（ちゅん）：横一線の光・中心の光・光の筋・青いもやを canvas に描く（crtOffPopFlare.ts）
 *   7. 真っ暗のまま少し止まったあと、元の画面へ戻る
 *   8. 戻りきったら onFinish を呼ぶ → 一覧から消えて、画面からなくなる
 *
 * 画面を撮れなかったとき（Mac の画面収録の許可が無いときなど）は、写真の代わりに
 * crtOffPopConfig.ts の CRT_POP_FALLBACK_COLOR の板を使って、同じ動きをします。
 *
 * 色・時間・形は同じフォルダの crtOffPopConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import { useEffect, useRef, useState } from 'react';
import type { EffectProps } from '../effectTypes';
import { startCrtOffPopFlare } from './crtOffPopFlare';
import {
  CRT_POP_AT_MS,
  CRT_POP_BACKGROUND_COLOR,
  CRT_POP_BRIGHTNESS,
  CRT_POP_BURST_MS,
  CRT_POP_DOT_GLOW_SCALE,
  CRT_POP_DOT_PX,
  CRT_POP_DOT_SIZE,
  CRT_POP_DOT_VANISH_MS,
  CRT_POP_FALLBACK_COLOR,
  CRT_POP_GLOW_BLUR_PX,
  CRT_POP_GLOW_COLOR,
  CRT_POP_GLOW_SPREAD_RATIO,
  CRT_POP_HOLD_MS,
  CRT_POP_LINE_MIN_PX,
  CRT_POP_LINE_THICKNESS,
  CRT_POP_RETURN_MS,
  CRT_POP_SHRINK_MS,
  CRT_POP_SPARK_FADE_IN_START_RATIO,
  CRT_POP_SQUASH_MS,
} from './crtOffPopConfig';
import './CrtOffPop.css';

// 割合（0〜1）を CSS の % にするための数
const PERCENT = 100;

/** 画面を撮り終わったか（isReady）と、撮れた写真（撮れなかったときは null） */
type Capture = { isReady: false } | { isReady: true; image: string | null };

function CrtOffPop({ onFinish }: EffectProps) {
  const [capture, setCapture] = useState<Capture>({ isReady: false });
  const rootRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const sparkRef = useRef<HTMLDivElement>(null);
  const flareRef = useRef<HTMLCanvasElement>(null); // 弾ける光を描く canvas

  // onFinish は再描画のたびに新しくなることがあるので、いつも最新のものを ref に入れておく
  // （CrtOff.tsx、GlassShatter.tsx と同じやり方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // 1. 部品が出たら、main プロセスに画面を撮ってもらい、写真の読み込みまで済ませる
  useEffect(() => {
    let isCancelled = false; // 撮っている間に部品が消えたら、結果を使わない
    window.overlayApi.captureScreen().then((dataUrl) => {
      if (isCancelled) return;
      if (!dataUrl) {
        setCapture({ isReady: true, image: null }); // 撮れなかったときは、代わりの色の板で動かす
        return;
      }
      // 写真を先に読み込んでおく（読み込み前に動かし始めると、一瞬なにも映らないため）
      const img = new Image();
      img.onload = img.onerror = () => {
        if (!isCancelled) setCapture({ isReady: true, image: dataUrl });
      };
      img.src = dataUrl;
    });
    return () => {
      isCancelled = true;
    };
  }, []);

  // 2. 準備ができたら、つぶす → 縮める → ためる → 弾ける → 止める → 戻す を動かす
  useEffect(() => {
    const root = rootRef.current;
    const screen = screenRef.current;
    const spark = sparkRef.current;
    if (!capture.isReady || !root || !screen || !spark) return;

    // 全体の時間と、それぞれの区切りが全体のどのあたりか（0 〜 1）
    const total = CRT_POP_AT_MS + CRT_POP_BURST_MS + CRT_POP_HOLD_MS + CRT_POP_RETURN_MS;
    const lineAt = CRT_POP_SQUASH_MS / total; // 横1本の線になった
    const dotAt = (CRT_POP_SQUASH_MS + CRT_POP_SHRINK_MS) / total; // 点になった
    const popAt = CRT_POP_AT_MS / total; // 弾けた
    const goneAt = (CRT_POP_AT_MS + CRT_POP_DOT_VANISH_MS) / total; // 点そのものが消えた
    const returnAt = (total - CRT_POP_RETURN_MS) / total; // 元の画面へ戻り始める

    // 線の太さ（px）。細すぎると見えないので、最低 CRT_POP_LINE_MIN_PX にする
    const lineHeight = `${Math.max(CRT_POP_LINE_MIN_PX, window.innerHeight * CRT_POP_LINE_THICKNESS)}px`;
    const dotWidth = `${CRT_POP_DOT_SIZE * PERCENT}%`;
    const popDot = `${CRT_POP_DOT_PX}px`;
    const bright = `brightness(${CRT_POP_BRIGHTNESS})`;
    const squashed = `scale(${CRT_POP_DOT_SIZE}, ${CRT_POP_LINE_THICKNESS})`;
    const options: KeyframeAnimationOptions = { duration: total, fill: 'forwards' };

    // 写真：上下からつぶれて（だんだん明るく）→ 左右から縮んで → 弾けたら消える
    const screenAnimation = screen.animate(
      [
        {
          offset: 0,
          transform: 'scale(1, 1)',
          filter: 'brightness(1)',
          opacity: 1,
          easing: 'ease-in',
        },
        {
          offset: lineAt,
          transform: `scale(1, ${CRT_POP_LINE_THICKNESS})`,
          filter: bright,
          opacity: 1,
          easing: 'ease-in',
        },
        { offset: dotAt, transform: squashed, filter: bright, opacity: 1 },
        { offset: goneAt, transform: squashed, filter: bright, opacity: 0 },
        { offset: 1, transform: squashed, filter: bright, opacity: 0 },
      ],
      options,
    );

    // 光る線と点：つぶれ終わるころに光り始め、縮んで点になり、キュッとまぶしくなってから消える
    const glow = (scale: number) =>
      `0 0 ${CRT_POP_GLOW_BLUR_PX * scale}px ${CRT_POP_GLOW_BLUR_PX * scale * CRT_POP_GLOW_SPREAD_RATIO}px ${CRT_POP_GLOW_COLOR}`;
    const sparkAnimation = spark.animate(
      [
        { offset: 0, width: '100%', height: lineHeight, opacity: 0, boxShadow: glow(1) },
        {
          offset: lineAt * CRT_POP_SPARK_FADE_IN_START_RATIO,
          width: '100%',
          height: lineHeight,
          opacity: 0,
          boxShadow: glow(1),
        },
        {
          offset: lineAt,
          width: '100%',
          height: lineHeight,
          opacity: 1,
          boxShadow: glow(1),
          easing: 'ease-in',
        },
        { offset: dotAt, width: dotWidth, height: lineHeight, opacity: 1, boxShadow: glow(1) },
        // ぷっ：点がまるく小さくなり、まわりの光がぐっと強くなる
        {
          offset: popAt,
          width: popDot,
          height: popDot,
          opacity: 1,
          boxShadow: glow(CRT_POP_DOT_GLOW_SCALE),
        },
        { offset: goneAt, width: popDot, height: popDot, opacity: 0, boxShadow: glow(1) },
        { offset: 1, width: popDot, height: popDot, opacity: 0, boxShadow: glow(1) },
      ],
      options,
    );

    // ちゅん：弾ける瞬間に、canvas へ弾ける光を描き始める
    let stopFlare = () => {};
    const popTimer = window.setTimeout(() => {
      if (flareRef.current) stopFlare = startCrtOffPopFlare(flareRef.current);
    }, CRT_POP_AT_MS);

    // 黒い板：最後まで真っ暗のまま → 最後にだんだん透明にして、元の画面へ戻す
    const rootAnimation = root.animate(
      [
        { offset: 0, opacity: 1 },
        { offset: returnAt, opacity: 1, easing: 'ease-out' },
        { offset: 1, opacity: 0 },
      ],
      options,
    );

    // 黒い板が透明になりきったら onFinish を呼ぶ → 一覧から消える
    rootAnimation.onfinish = () => onFinishRef.current();

    // この部品が画面から消えるとき（途中で止められたときも）、アニメーションを止める
    return () => {
      window.clearTimeout(popTimer);
      stopFlare();
      screenAnimation.cancel();
      sparkAnimation.cancel();
      rootAnimation.cancel();
    };
  }, [capture]);

  // まだ画面を撮っているあいだは、何も出さない
  if (!capture.isReady) return null;

  return (
    <div
      ref={rootRef}
      className="crt-off-pop"
      style={{ backgroundColor: CRT_POP_BACKGROUND_COLOR }}
    >
      <div
        ref={screenRef}
        className="crt-off-pop__screen"
        style={
          capture.image
            ? { backgroundImage: `url(${capture.image})` }
            : { backgroundColor: CRT_POP_FALLBACK_COLOR }
        }
      />
      <div
        ref={sparkRef}
        className="crt-off-pop__spark"
        style={{
          backgroundColor: CRT_POP_GLOW_COLOR,
          boxShadow: `0 0 ${CRT_POP_GLOW_BLUR_PX}px ${CRT_POP_GLOW_BLUR_PX * CRT_POP_GLOW_SPREAD_RATIO}px ${CRT_POP_GLOW_COLOR}`,
        }}
      />
      <canvas ref={flareRef} className="crt-off-pop__flare" />
    </div>
  );
}

export default CrtOffPop;
