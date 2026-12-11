import { useEffect, useRef } from 'react';

import {
  MOVING_SPOTLIGHT_DURATION_MS,
  MOVING_SPOTLIGHT_COUNT,
  MOVING_SPOTLIGHT_INTENSITY,
  MOVING_SPOTLIGHT_WIDTH_RATIO,
  MOVING_SPOTLIGHT_SWING_CYCLES,
  MOVING_SPOTLIGHT_SWING_RANGE,
  MOVING_SPOTLIGHT_LAYER_COUNT,
  MOVING_SPOTLIGHT_HUE_SHIFT,
  MOVING_SPOTLIGHT_SATURATION,
  MOVING_SPOTLIGHT_BASE_WIDTH,
  MOVING_SPOTLIGHT_BASE_HEIGHT,
  MOVING_SPOTLIGHT_SOURCE_RADIUS,
} from '../constants/movingSpotlightConfig';

import type { EffectProps } from './effectTypes';

import './MovingSpotlight.css';

function MovingSpotlight({ onFinish }: EffectProps) {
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

    // Canvasを実際の画面サイズに合わせる
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // 基準となる描画サイズ
    const width = MOVING_SPOTLIGHT_BASE_WIDTH;
    const height = MOVING_SPOTLIGHT_BASE_HEIGHT;

    // 実際の画面サイズへの拡大率
    const scaleX = canvas.width / width;
    const scaleY = canvas.height / height;

    let animationFrameId = 0;

    const startTime = performance.now();

    // ========================================
    // 虹色の生成
    // ========================================

    function createColor(hue: number, lightness: number, opacity: number): string {
      return `hsla(
        ${hue % 360},
        ${MOVING_SPOTLIGHT_SATURATION}%,
        ${lightness}%,
        ${opacity}
      )`;
    }

    // ========================================
    // ライト1本分の描画
    // ========================================

    function drawSpotlight(index: number, progress: number, intensity: number) {
      if (!context) return;

      // 光源を画面下部に均等に配置する
      const sourceX = (width * (index + 0.5)) / MOVING_SPOTLIGHT_COUNT;

      const sourceY = height + 12;

      // ライトごとに動くタイミングをずらす
      const phase =
        progress * Math.PI * 2 * MOVING_SPOTLIGHT_SWING_CYCLES +
        (index * Math.PI * 2) / MOVING_SPOTLIGHT_COUNT;

      // sin関数を使用して左右に滑らかに動かす
      const targetX = width * 0.5 + Math.sin(phase) * width * MOVING_SPOTLIGHT_SWING_RANGE;

      const targetY = -60;

      // 光源から照射先までの角度を計算する
      const angle = Math.atan2(targetY - sourceY, targetX - sourceX);

      // 光の長さを計算する
      const length = Math.hypot(targetX - sourceX, targetY - sourceY) + height * 0.35;

      // 光の横幅を計算する
      const halfWidth = length * MOVING_SPOTLIGHT_WIDTH_RATIO * 0.5;

      // ライトごとに色相を変えて虹色にする
      const hue = (index * 360) / MOVING_SPOTLIGHT_COUNT + progress * MOVING_SPOTLIGHT_HUE_SHIFT;

      // 現在の描画状態を保存する
      context.save();

      // 光源を中心に描画座標を移動する
      context.translate(sourceX, sourceY);

      // 光を照射方向に回転させる
      context.rotate(angle - Math.PI / 2);

      // ========================================
      // 柔らかい光の描画
      // ========================================

      // 太さの異なる光を重ねることで、
      // 中央が明るく外側が薄い光を表現する
      for (let layer = 0; layer < MOVING_SPOTLIGHT_LAYER_COUNT; layer++) {
        const layerScale = 1 - layer * 0.065;

        // 光源から離れるほど薄くなるグラデーション
        const gradient = context.createLinearGradient(0, 0, 0, length);

        gradient.addColorStop(0, createColor(hue, 70, intensity * 0.065));

        gradient.addColorStop(0.38, createColor(hue, 60, intensity * 0.036));

        gradient.addColorStop(1, createColor(hue, 60, 0));

        context.fillStyle = gradient;

        // 光源から先端に向かって広がる光を描画する
        context.beginPath();

        context.moveTo(-5, 0);
        context.lineTo(5, 0);

        context.lineTo(halfWidth * layerScale, length);

        context.lineTo(-halfWidth * layerScale, length);

        context.closePath();
        context.fill();
      }

      // ========================================
      // 光の中心部分の描画
      // ========================================

      // 光の中心を明るくして立体感を出す
      const coreGradient = context.createLinearGradient(0, 0, 0, length);

      coreGradient.addColorStop(0, createColor(hue, 88, intensity * 0.5));

      coreGradient.addColorStop(1, createColor(hue, 70, 0));

      context.fillStyle = coreGradient;

      context.beginPath();

      context.moveTo(-3, 0);
      context.lineTo(3, 0);
      context.lineTo(halfWidth * 0.1, length);
      context.lineTo(-halfWidth * 0.1, length);

      context.closePath();
      context.fill();

      // 描画座標を元に戻す
      context.restore();

      // ========================================
      // 光源部分の発光
      // ========================================

      const radius = MOVING_SPOTLIGHT_SOURCE_RADIUS;

      const sourceGlow = context.createRadialGradient(
        sourceX,
        sourceY,
        0,
        sourceX,
        sourceY,
        radius,
      );

      sourceGlow.addColorStop(0, createColor(hue, 85, intensity));

      sourceGlow.addColorStop(1, createColor(hue, 60, 0));

      context.fillStyle = sourceGlow;

      context.fillRect(sourceX - radius, sourceY - radius, radius * 2, radius * 2);
    }

    // ========================================
    // 1フレーム分の描画処理
    // ========================================

    function draw(progress: number) {
      if (!canvas || !context) return;

      // 座標変換を初期化する
      context.setTransform(1, 0, 0, 1, 0, 0);

      // 前のフレームを消去する
      context.clearRect(0, 0, canvas.width, canvas.height);

      // 実際の画面サイズに合わせて拡大する
      context.setTransform(scaleX, 0, 0, scaleY, 0, 0);

      // 演出の開始時と終了時に光を徐々に変化させる
      const envelope = Math.max(0, Math.min(1, progress * 7, (1 - progress) * 5));

      // 現在の光の強さ
      const intensity = MOVING_SPOTLIGHT_INTENSITY * envelope;

      // 設定された本数分のライトを描画する
      for (let index = 0; index < MOVING_SPOTLIGHT_COUNT; index++) {
        drawSpotlight(index, progress, intensity);
      }
    }

    // ========================================
    // アニメーションの進行管理
    // ========================================

    function animate(currentTime: number) {
      // 演出開始からの経過時間
      const elapsed = currentTime - startTime;

      // 演出の進行度（0〜1）
      const progress = Math.min(elapsed / MOVING_SPOTLIGHT_DURATION_MS, 1);

      // 指定時間に到達したら演出を終了する
      if (progress >= 1) {
        if (canvas && context) {
          context.setTransform(1, 0, 0, 1, 0, 0);

          context.clearRect(0, 0, canvas.width, canvas.height);
        }

        // 管理システムに演出終了を通知する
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

    // コンポーネント削除時にアニメーションを停止する
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="moving-spotlight-canvas" aria-hidden="true" />;
}

export default MovingSpotlight;
