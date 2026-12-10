import { useEffect, useRef } from 'react';

import {
  EDGE_GLOW_DURATION_MS,
  EDGE_GLOW_INTENSITY,
  EDGE_GLOW_WIDTH_RATIO,
  EDGE_GLOW_HUE_SHIFT,
  EDGE_GLOW_HUE_OFFSETS,
  EDGE_GLOW_SATURATION,
  EDGE_GLOW_LIGHTNESS,
} from '../constants/edgeGlowConfig';

import type { EffectProps } from './effectTypes';

import './EdgeGlow.css';

function EdgeGlow({ onFinish }: EffectProps) {
  // 描画先のCanvasを保持する
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 演出終了時に呼び出す関数を保持する
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    // Canvasが使用できない場合は演出を終了する
    if (!canvas || !context) {
      onFinishRef.current();
      return;
    }

    // アニメーション軽減設定に対応する
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onFinishRef.current();
      return;
    }

    // Canvasを画面全体のサイズに合わせる
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const width = canvas.width;
    const height = canvas.height;

    // 画面の高さを基準に光の広がりを計算する
    const depth = height * EDGE_GLOW_WIDTH_RATIO;

    let animationFrameId = 0;
    const startTime = performance.now();

    // ========================================
    // 虹色の生成
    // ========================================

    function createColor(hue: number, opacity: number): string {
      return `hsla(
        ${hue % 360},
        ${EDGE_GLOW_SATURATION}%,
        ${EDGE_GLOW_LIGHTNESS}%,
        ${opacity}
      )`;
    }

    // ========================================
    // 一辺分の発光処理
    // ========================================

    function drawEdge(
      startX: number,
      startY: number,
      endX: number,
      endY: number,
      rectX: number,
      rectY: number,
      rectWidth: number,
      rectHeight: number,
      hue: number,
      opacity: number,
    ) {
      if (!context) return;

      // 外側から内側に向かって透明になる
      // グラデーションを生成する
      const gradient = context.createLinearGradient(startX, startY, endX, endY);

      gradient.addColorStop(0, createColor(hue, opacity * 0.85));

      gradient.addColorStop(0.16, createColor(hue, opacity * 0.5));

      gradient.addColorStop(0.55, createColor(hue, opacity * 0.17));

      gradient.addColorStop(1, createColor(hue, 0));

      // グラデーションを描画する
      context.fillStyle = gradient;

      context.fillRect(rectX, rectY, rectWidth, rectHeight);
    }

    // ========================================
    // 1フレーム分の描画処理
    // ========================================

    function draw(progress: number) {
      if (!context) return;

      // 前のフレームを消去する
      context.clearRect(0, 0, width, height);

      // 徐々に発光し、演出後半で消えていく
      const envelope = Math.max(0, Math.min(1, progress * 7, (1 - progress) * 3));

      // 現在の光の強さ
      const opacity = EDGE_GLOW_INTENSITY * envelope;

      // 時間経過に応じて虹色を変化させる
      const hue = progress * EDGE_GLOW_HUE_SHIFT;

      // 上辺から内側への発光
      drawEdge(0, 0, 0, depth, 0, 0, width, depth, hue + EDGE_GLOW_HUE_OFFSETS[0], opacity);

      // 右辺から内側への発光
      drawEdge(
        width,
        0,
        width - depth,
        0,
        width - depth,
        0,
        depth,
        height,
        hue + EDGE_GLOW_HUE_OFFSETS[1],
        opacity,
      );

      // 下辺から内側への発光
      drawEdge(
        0,
        height,
        0,
        height - depth,
        0,
        height - depth,
        width,
        depth,
        hue + EDGE_GLOW_HUE_OFFSETS[2],
        opacity,
      );

      // 左辺から内側への発光
      drawEdge(0, 0, depth, 0, 0, 0, depth, height, hue + EDGE_GLOW_HUE_OFFSETS[3], opacity);
    }

    // ========================================
    // アニメーションの進行管理
    // ========================================

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime;

      // 演出の進行度を0〜1で計算する
      const progress = Math.min(elapsed / EDGE_GLOW_DURATION_MS, 1);

      // 指定時間に到達したら演出を終了する
      if (progress >= 1) {
        context?.clearRect(0, 0, width, height);

        onFinishRef.current();
        return;
      }

      // 現在の進行度に応じて描画する
      draw(progress);

      // 次のフレームを予約する
      animationFrameId = requestAnimationFrame(animate);
    }

    // アニメーションを開始する
    animationFrameId = requestAnimationFrame(animate);

    // コンポーネント削除時に処理を停止する
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="edge-glow-canvas" aria-hidden="true" />;
}

export default EdgeGlow;
