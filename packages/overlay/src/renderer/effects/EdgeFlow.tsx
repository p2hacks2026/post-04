import { useEffect, useRef } from 'react';

import {
  EDGE_FLOW_DURATION_MS,
  EDGE_FLOW_INTENSITY,
  EDGE_FLOW_WIDTH_RATIO,
  EDGE_FLOW_ROTATIONS,
  EDGE_FLOW_PARTICLE_COUNT,
  EDGE_FLOW_PARTICLE_SPACING,
  EDGE_FLOW_HUE_STEP,
  EDGE_FLOW_HUE_SHIFT,
  EDGE_FLOW_SATURATION,
  EDGE_FLOW_LIGHTNESS,
  EDGE_FLOW_PARTICLE_OPACITY,
  EDGE_FLOW_BASE_WIDTH,
  EDGE_FLOW_BASE_HEIGHT,
} from '../constants/edgeFlowConfig';

import type { EffectProps } from './effectTypes';

import './EdgeFlow.css';

// 光の描画位置
interface Point {
  x: number;
  y: number;
}

// ========================================
// 外枠に沿った座標の計算
// ========================================

function getEdgePosition(distance: number, width: number, height: number): Point {
  // 画面の外枠1周分の長さ
  const perimeter = (width + height) * 2;

  // 距離を外枠1周分の範囲に収める
  const position = ((distance % perimeter) + perimeter) % perimeter;

  // 上辺：左から右へ移動
  if (position < width) {
    return {
      x: position,
      y: 0,
    };
  }

  // 右辺：上から下へ移動
  if (position < width + height) {
    return {
      x: width,
      y: position - width,
    };
  }

  // 下辺：右から左へ移動
  if (position < width * 2 + height) {
    return {
      x: width * 2 + height - position,
      y: height,
    };
  }

  // 左辺：下から上へ移動
  return {
    x: 0,
    y: perimeter - position,
  };
}

// ========================================
// エフェクト本体
// ========================================

function EdgeFlow({ onFinish }: EffectProps) {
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
    const width = EDGE_FLOW_BASE_WIDTH;
    const height = EDGE_FLOW_BASE_HEIGHT;

    // 実際の画面サイズへの拡大率
    const scaleX = canvas.width / width;
    const scaleY = canvas.height / height;

    // 画面の外枠1周分の長さ
    const perimeter = (width + height) * 2;

    // 光の広がる範囲を計算する
    const radius = height * EDGE_FLOW_WIDTH_RATIO;

    let animationFrameId = 0;

    const startTime = performance.now();

    // ========================================
    // 虹色の生成
    // ========================================

    function createColor(hue: number, opacity: number): string {
      return `hsla(
        ${hue % 360},
        ${EDGE_FLOW_SATURATION}%,
        ${EDGE_FLOW_LIGHTNESS}%,
        ${opacity}
      )`;
    }

    // ========================================
    // 1フレーム分の描画処理
    // ========================================

    function draw(progress: number) {
      if (!canvas || !context) return;

      // 座標変換を初期化する
      context.setTransform(1, 0, 0, 1, 0, 0);

      // 前のフレームの描画を消去する
      context.clearRect(0, 0, canvas.width, canvas.height);

      // 基準サイズから実際の画面サイズに拡大する
      context.setTransform(scaleX, 0, 0, scaleY, 0, 0);

      // 徐々に発光し、演出後半で消えていく
      const envelope = Math.max(0, Math.min(1, progress * 7, (1 - progress) * 3));

      // 現在の光の強さ
      const intensity = EDGE_FLOW_INTENSITY * envelope;

      // 時間経過に応じて虹色を変化させる
      const hue = progress * EDGE_FLOW_HUE_SHIFT;

      // 先頭の光が移動した距離
      const headDistance = progress * perimeter * EDGE_FLOW_ROTATIONS;

      // ========================================
      // 外枠に沿った光と残光の描画
      // ========================================

      for (let index = 0; index < EDGE_FLOW_PARTICLE_COUNT; index++) {
        // 先頭の光から少しずつ位置をずらす
        const distance = headDistance - index * EDGE_FLOW_PARTICLE_SPACING;

        // 外枠に沿った描画位置を取得する
        const { x, y } = getEdgePosition(distance, width, height);

        // 後方の光ほど弱くして残光を表現する
        const particleOpacity =
          intensity * (1 - index / EDGE_FLOW_PARTICLE_COUNT) * EDGE_FLOW_PARTICLE_OPACITY;

        // 光ごとに色相をずらして虹色にする
        const particleHue = hue + index * EDGE_FLOW_HUE_STEP;

        // 中心から外側に向かって透明になる
        // 円形のグラデーションを生成する
        const gradient = context.createRadialGradient(x, y, 0, x, y, radius);

        gradient.addColorStop(0, createColor(particleHue, particleOpacity));

        gradient.addColorStop(1, createColor(particleHue, 0));

        // 光を描画する
        context.fillStyle = gradient;

        context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }

    // ========================================
    // アニメーションの進行管理
    // ========================================

    function animate(currentTime: number) {
      // 演出開始からの経過時間
      const elapsed = currentTime - startTime;

      // 演出の進行度を0〜1で計算する
      const progress = Math.min(elapsed / EDGE_FLOW_DURATION_MS, 1);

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

    // コンポーネント削除時に処理を停止する
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="edge-flow-canvas" aria-hidden="true" />;
}

export default EdgeFlow;
