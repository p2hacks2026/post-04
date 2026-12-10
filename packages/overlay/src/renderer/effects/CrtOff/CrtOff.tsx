/**
 * 【このファイルの役割】ブラウン管テレビの電源を切ったときのように、画面が消える演出（暗転）の部品
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回出すか」は書きません。
 * （何回出すかは constants/effectPresets.ts、いつ出すかは constants/effectRules.ts で決める）
 *
 * 動き：
 *   1. EffectLayer から、再生1回ごとにこの部品が1つ作られる
 *   2. main プロセスに頼んで、いまの画面を1枚撮ってもらう（ScreenShake と同じしくみ）
 *   3. 撮った写真を画面全体に貼り、上下からつぶして、白く光る横1本の線にする
 *   4. 線を左右から縮めて、光る点にする
 *   5. 点が消えて真っ暗になり、少し止まったあと、元の画面へ戻る
 *   6. 戻りきったら onFinish を呼ぶ → 一覧から消えて、画面からなくなる
 *
 * 画面を撮れなかったとき（Mac の画面収録の許可が無いときなど）は、写真の代わりに
 * crtOffConfig.ts の CRT_FALLBACK_COLOR の板を使って、同じ動きをします。
 *
 * 「つぶれる・縮む・消える・止まる・戻る」の5つの時間をそれぞれ設定ファイルで変えられるように、
 * CSS の @keyframes ではなく JavaScript（Web Animations API）で動かしています。
 *
 * 色・時間・形は同じフォルダの crtOffConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import { useEffect, useRef, useState } from 'react';
import type { EffectProps } from '../effectTypes';
import {
  CRT_BACKGROUND_COLOR,
  CRT_BRIGHTNESS,
  CRT_DOT_FADE_MS,
  CRT_DOT_SIZE,
  CRT_FALLBACK_COLOR,
  CRT_GLOW_BLUR_PX,
  CRT_GLOW_COLOR,
  CRT_HOLD_MS,
  CRT_LINE_THICKNESS,
  CRT_RETURN_MS,
  CRT_SHRINK_MS,
  CRT_SQUASH_MS,
} from './crtOffConfig';
import './CrtOff.css';

/** 画面を撮り終わったか（ready）と、撮れた写真（撮れなかったときは null） */
type Capture = { ready: false } | { ready: true; image: string | null };

function CrtOff({ onFinish }: EffectProps) {
  const [capture, setCapture] = useState<Capture>({ ready: false });
  const rootRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const sparkRef = useRef<HTMLDivElement>(null);

  // onFinish は再描画のたびに新しくなることがあるので、いつも最新のものを ref に入れておく
  // （hooks/useGitCommandEvent.ts、GlassShatter.tsx と同じやり方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // 1. 部品が出たら、main プロセスに画面を撮ってもらい、写真の読み込みまで済ませる
  useEffect(() => {
    let cancelled = false; // 撮っている間に部品が消えたら、結果を使わない
    window.overlayApi.captureScreen().then((dataUrl) => {
      if (cancelled) return;
      if (!dataUrl) {
        setCapture({ ready: true, image: null }); // 撮れなかったときは、代わりの色の板で動かす
        return;
      }
      // 写真を先に読み込んでおく（読み込み前に動かし始めると、一瞬なにも映らないため）
      const img = new Image();
      img.onload = img.onerror = () => {
        if (!cancelled) setCapture({ ready: true, image: dataUrl });
      };
      img.src = dataUrl;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. 準備ができたら、つぶす → 縮める → 消す → 止める → 戻す を動かす
  useEffect(() => {
    const root = rootRef.current;
    const screen = screenRef.current;
    const spark = sparkRef.current;
    if (!capture.ready || !root || !screen || !spark) return;

    // 全体の時間と、それぞれの区切りが全体のどのあたりか（0 〜 1）
    const total = CRT_SQUASH_MS + CRT_SHRINK_MS + CRT_DOT_FADE_MS + CRT_HOLD_MS + CRT_RETURN_MS;
    const lineAt = CRT_SQUASH_MS / total; // 横1本の線になった
    const dotAt = (CRT_SQUASH_MS + CRT_SHRINK_MS) / total; // 点になった
    const goneAt = (CRT_SQUASH_MS + CRT_SHRINK_MS + CRT_DOT_FADE_MS) / total; // 点が消えた
    const returnAt = (total - CRT_RETURN_MS) / total; // 元の画面へ戻り始める

    // 線の太さ（px）。細すぎると見えないので、最低 2px にする
    const lineHeight = `${Math.max(2, window.innerHeight * CRT_LINE_THICKNESS)}px`;
    const dotWidth = `${CRT_DOT_SIZE * 100}%`;
    const bright = `brightness(${CRT_BRIGHTNESS})`;
    const options: KeyframeAnimationOptions = { duration: total, fill: 'forwards' };

    // 写真：上下からつぶれて（だんだん明るく）→ 左右から縮んで → 消える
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
          transform: `scale(1, ${CRT_LINE_THICKNESS})`,
          filter: bright,
          opacity: 1,
          easing: 'ease-in',
        },
        {
          offset: dotAt,
          transform: `scale(${CRT_DOT_SIZE}, ${CRT_LINE_THICKNESS})`,
          filter: bright,
          opacity: 1,
        },
        {
          offset: goneAt,
          transform: `scale(${CRT_DOT_SIZE}, ${CRT_LINE_THICKNESS})`,
          filter: bright,
          opacity: 0,
        },
        {
          offset: 1,
          transform: `scale(${CRT_DOT_SIZE}, ${CRT_LINE_THICKNESS})`,
          filter: bright,
          opacity: 0,
        },
      ],
      options,
    );

    // 光る線と点：つぶれ終わるころに光り始め、写真と同じように縮んで、消える
    const sparkAnimation = spark.animate(
      [
        { offset: 0, width: '100%', height: lineHeight, opacity: 0 },
        { offset: lineAt * 0.6, width: '100%', height: lineHeight, opacity: 0 },
        { offset: lineAt, width: '100%', height: lineHeight, opacity: 1, easing: 'ease-in' },
        { offset: dotAt, width: dotWidth, height: lineHeight, opacity: 1 },
        { offset: goneAt, width: dotWidth, height: lineHeight, opacity: 0 },
        { offset: 1, width: dotWidth, height: lineHeight, opacity: 0 },
      ],
      options,
    );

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
      screenAnimation.cancel();
      sparkAnimation.cancel();
      rootAnimation.cancel();
    };
  }, [capture]);

  // まだ画面を撮っているあいだは、何も出さない
  if (!capture.ready) return null;

  return (
    <div ref={rootRef} className="crt-off" style={{ backgroundColor: CRT_BACKGROUND_COLOR }}>
      <div
        ref={screenRef}
        className="crt-off__screen"
        style={
          capture.image
            ? { backgroundImage: `url(${capture.image})` }
            : { backgroundColor: CRT_FALLBACK_COLOR }
        }
      />
      <div
        ref={sparkRef}
        className="crt-off__spark"
        style={{
          backgroundColor: CRT_GLOW_COLOR,
          boxShadow: `0 0 ${CRT_GLOW_BLUR_PX}px ${CRT_GLOW_BLUR_PX / 2}px ${CRT_GLOW_COLOR}`,
        }}
      />
    </div>
  );
}

export default CrtOff;
