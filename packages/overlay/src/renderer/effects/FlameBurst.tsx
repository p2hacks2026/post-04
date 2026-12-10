import { useEffect, useRef } from 'react';
import type { EffectProps } from './effectTypes';
import {
  FLAME_BURST_RISE_DURATION_MS,
  FLAME_BURST_FADE_DURATION_MS,
  FLAME_BURST_HEIGHT_RATIO,
  FLAME_BURST_RENDER_WIDTH,
  FLAME_BURST_RENDER_HEIGHT,
  FLAME_BURST_GLOW_OPACITY,
  FLAME_BURST_GLOW_BLUR_PX,
  FLAME_BURST_SPARK_COUNT,
  FLAME_BURST_SPARK_COLORS,
  FLAME_BURST_SHOW_SPARKS,
  FLAME_BURST_HOLD_DURATION_MS,
} from '../constants/flameBurstConfig';
import './FlameBurst.css';

// 数値を指定範囲内に収める
function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

// 疑似乱数を生成する
function hash(x: number, y: number): number {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

// 滑らかなノイズを生成する
function noise(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);

  let a = x - i;
  let b = y - j;

  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);

  return (
    (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) +
    (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
  );
}

// 複数のノイズを重ねて炎の形状を生成する
function fbm(x: number, y: number): number {
  return (
    noise(x, y) * 0.52 +
    noise(x * 2.05 + 13, y * 2.05) * 0.28 +
    noise(x * 4.1, y * 4.1 + 7) * 0.14 +
    noise(x * 8.2 + 5, y * 8.2) * 0.06
  );
}

function FlameBurst({ onFinish }: EffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) {
      onFinishRef.current();
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onFinishRef.current();
      return;
    }

    // 画面サイズに合わせる
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = width;
    canvas.height = height;

    // 内部描画用Canvas
    const buffer = document.createElement('canvas');

    const renderWidth = FLAME_BURST_RENDER_WIDTH;
    const renderHeight = FLAME_BURST_RENDER_HEIGHT;

    buffer.width = renderWidth;
    buffer.height = renderHeight;

    const bufferContext = buffer.getContext('2d');

    if (!bufferContext) {
      onFinishRef.current();
      return;
    }

    const imageData = bufferContext.createImageData(renderWidth, renderHeight);

    const totalDuration =
      FLAME_BURST_RISE_DURATION_MS + FLAME_BURST_HOLD_DURATION_MS + FLAME_BURST_FADE_DURATION_MS;

    let animationId = 0;

    // 炎を描画する
    function draw(progress: number, opacity: number, elapsed: number) {
      if (!context || !bufferContext) return;

      context.clearRect(0, 0, width, height);

      if (opacity <= 0 || progress <= 0) return;

      const rise = 1 - Math.pow(1 - clamp(progress), 1.7);

      const flameHeight = FLAME_BURST_HEIGHT_RATIO * rise;
      const time = (elapsed / FLAME_BURST_RISE_DURATION_MS) * 2.6;

      const pixels = imageData.data;

      // 炎の形状と色を生成する
      for (let y = 0; y < renderHeight; y++) {
        const v = 1 - y / (renderHeight - 1);

        for (let x = 0; x < renderWidth; x++) {
          const index = (y * renderWidth + x) * 4;

          if (v > flameHeight + 0.01) {
            pixels[index + 3] = 0;
            continue;
          }

          const u = x / (renderWidth - 1);
          const q = v / Math.max(0.001, flameHeight);

          // 炎の揺らめき
          const warp = fbm(u * 9 + time * 0.4, q * 5 - time * 2);

          const n = fbm(u * 19 + (warp - 0.5) * 3, q * 4.8 - time * 3);

          // 炎の先端の形状
          const tip = 0.48 + 0.52 * fbm(u * 18 + time * 0.6, -time * 1.5);

          const edge = clamp((tip - q) * 10);
          const tongue = clamp((n - q * 0.52 + 0.14) * 2.4);

          const density = edge * tongue;

          // 炎の熱量による色の変化
          const heat = clamp((1 - q) * 0.7 + n * 0.72 - 0.18);

          pixels[index] = 255 * clamp(0.65 + heat * 0.65);
          pixels[index + 1] = 255 * Math.pow(heat, 1.7);
          pixels[index + 2] = 190 * Math.pow(clamp((heat - 0.65) / 0.35), 1.4);

          pixels[index + 3] = 255 * density * opacity;
        }
      }

      bufferContext.putImageData(imageData, 0, 0);

      // 炎の発光
      context.save();

      context.globalAlpha = FLAME_BURST_GLOW_OPACITY;
      context.filter = `blur(${FLAME_BURST_GLOW_BLUR_PX}px)`;

      context.drawImage(buffer, 0, 0, width, height);

      context.restore();

      // 炎本体
      context.drawImage(buffer, 0, 0, width, height);

      // 火の粉
      if (FLAME_BURST_SHOW_SPARKS) {
        context.save();

        context.globalCompositeOperation = 'lighter';

        for (let i = 0; i < FLAME_BURST_SPARK_COUNT; i++) {
          const q = hash(i, 3);

          const x = hash(i, 9) * width + Math.sin(i + progress * 4) * 18 * progress;

          const y = height - progress * height * (0.3 + q * 0.95) * FLAME_BURST_HEIGHT_RATIO;

          if (y < 0 || y > height) continue;

          context.globalAlpha =
            opacity * Math.sin(Math.PI * clamp(progress * 0.8)) * (0.2 + q * 0.6);

          context.fillStyle = FLAME_BURST_SPARK_COLORS[i % FLAME_BURST_SPARK_COLORS.length];

          context.beginPath();

          context.ellipse(x, y, 0.7 + q * 1.5, 1 + q * 4, 0.1, 0, Math.PI * 2);

          context.fill();
        }

        context.restore();
      }
    }

    const startTime = performance.now();

    // アニメーション処理
    function frame(currentTime: number) {
      const elapsed = currentTime - startTime;

      if (elapsed >= totalDuration) {
        context?.clearRect(0, 0, width, height);
        onFinishRef.current();
        return;
      }

      // 炎の高さを制御する
      const progress = clamp(elapsed / FLAME_BURST_RISE_DURATION_MS);

      // 炎の維持が終了する時刻
      const fadeStartTime = FLAME_BURST_RISE_DURATION_MS + FLAME_BURST_HOLD_DURATION_MS;

      // 維持時間が終了したら炎を消す
      const opacity =
        elapsed < fadeStartTime
          ? 1
          : clamp(1 - (elapsed - fadeStartTime) / FLAME_BURST_FADE_DURATION_MS);

      draw(progress, opacity, elapsed);

      animationId = requestAnimationFrame(frame);
    }

    animationId = requestAnimationFrame(frame);

    // 終了時の後処理
    return () => {
      cancelAnimationFrame(animationId);
      context.clearRect(0, 0, width, height);
    };
  }, []);

  return <canvas ref={canvasRef} className="flame-burst" />;
}

export default FlameBurst;
