import { useEffect, useRef } from 'react';

import {
  FLOOR_LIGHTS_DURATION_MS,
  FLOOR_LIGHTS_COUNT,
  FLOOR_LIGHTS_INTENSITY,
  FLOOR_LIGHTS_SIZE_RATIO,
  FLOOR_LIGHTS_CYCLES,
  FLOOR_LIGHTS_HORIZONTAL_RANGE,
  FLOOR_LIGHTS_VERTICAL_RANGE,
  FLOOR_LIGHTS_HUES,
  FLOOR_LIGHTS_HUE_SHIFT,
  FLOOR_LIGHTS_SATURATION,
  FLOOR_LIGHTS_LIGHTNESS,
  FLOOR_LIGHTS_BASE_WIDTH,
  FLOOR_LIGHTS_BASE_HEIGHT,
} from '../constants/floorLightsConfig';

import type { EffectProps } from './effectTypes';

import './FloorLights.css';

function FloorLights({ onFinish }: EffectProps) {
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
    const width = FLOOR_LIGHTS_BASE_WIDTH;
    const height = FLOOR_LIGHTS_BASE_HEIGHT;

    // 実際の画面サイズへの拡大率
    const scaleX = canvas.width / width;
    const scaleY = canvas.height / height;

    // 円の直径から半径を計算する
    const radius = (height * FLOOR_LIGHTS_SIZE_RATIO) / 2;

    let animationFrameId = 0;

    // 演出開始時刻
    const startTime = performance.now();

    // ========================================
    // ライトの色を生成する処理
    // ========================================

    function createColor(hue: number, opacity: number): string {
      return `hsla(
        ${hue % 360},
        ${FLOOR_LIGHTS_SATURATION}%,
        ${FLOOR_LIGHTS_LIGHTNESS}%,
        ${opacity}
      )`;
    }

    // ========================================
    // 円形ライト1個分の描画
    // ========================================

    function drawLight(index: number, progress: number, intensity: number) {
      if (!context) return;

      // ライトごとに動くタイミングをずらす
      const phase =
        progress * Math.PI * 2 * FLOOR_LIGHTS_CYCLES + (index * Math.PI * 2) / FLOOR_LIGHTS_COUNT;

      // sinとcosを組み合わせることで、
      // ライトごとに異なる滑らかな軌道を作る
      const x =
        width * 0.5 +
        Math.sin(phase * (1 + (index % 3) * 0.22) + index * 1.7) *
          width *
          FLOOR_LIGHTS_HORIZONTAL_RANGE;

      const y =
        height * 0.5 + Math.cos(phase * 0.84 + index * 2.1) * height * FLOOR_LIGHTS_VERTICAL_RANGE;

      // ライトごとに異なる色を割り当てる
      // 時間経過に応じて少しずつ色も変化させる
      const hue =
        FLOOR_LIGHTS_HUES[index % FLOOR_LIGHTS_HUES.length] + progress * FLOOR_LIGHTS_HUE_SHIFT;

      // ========================================
      // スポットライトのグラデーション
      // ========================================

      // 円の中心から外側に向かって
      // 徐々に透明になる光を生成する
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);

      // 円の中心部分
      gradient.addColorStop(0, createColor(hue, intensity * 0.63));

      // 円の内側の明るさを維持する
      gradient.addColorStop(0.65, createColor(hue, intensity * 0.53));

      // 円の外側を徐々に薄くする
      gradient.addColorStop(0.86, createColor(hue, intensity * 0.35));

      // 円の端は完全に透明にする
      gradient.addColorStop(1, createColor(hue, 0));

      // 円形のスポットライトを描画する
      context.fillStyle = gradient;

      context.beginPath();

      context.arc(x, y, radius, 0, Math.PI * 2);

      context.fill();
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

      // 実際の画面サイズに合わせて拡大する
      context.setTransform(scaleX, 0, 0, scaleY, 0, 0);

      // 演出開始時に徐々に発光し、
      // 終了時に徐々に消えるようにする
      const envelope = Math.max(0, Math.min(1, progress * 7, (1 - progress) * 4));

      // 現在の光の強さ
      const intensity = FLOOR_LIGHTS_INTENSITY * envelope;

      // 光が重なった部分を明るくする
      context.globalCompositeOperation = 'screen';

      // 設定された個数分のライトを描画する
      for (let index = 0; index < FLOOR_LIGHTS_COUNT; index++) {
        drawLight(index, progress, intensity);
      }

      // 描画の合成方法を元に戻す
      context.globalCompositeOperation = 'source-over';
    }

    // ========================================
    // アニメーションの進行管理
    // ========================================

    function animate(currentTime: number) {
      // 演出開始からの経過時間
      const elapsed = currentTime - startTime;

      // 演出の進行度を0〜1で計算する
      const progress = Math.min(elapsed / FLOOR_LIGHTS_DURATION_MS, 1);

      // 指定された時間に到達したら演出を終了する
      if (progress >= 1) {
        if (canvas && context) {
          context.setTransform(1, 0, 0, 1, 0, 0);

          // 描画をすべて消去する
          context.clearRect(0, 0, canvas.width, canvas.height);
        }

        // 管理システムに演出終了を通知する
        onFinishRef.current();
        return;
      }

      // 現在の進行度に応じて描画する
      draw(progress);

      // 次のフレームの描画を予約する
      animationFrameId = requestAnimationFrame(animate);
    }

    // アニメーションを開始する
    animationFrameId = requestAnimationFrame(animate);

    // コンポーネント削除時に処理を停止する
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // 画面全体に円形ライトを描画するCanvas
  return <canvas ref={canvasRef} className="floor-lights-canvas" aria-hidden="true" />;
}

export default FloorLights;
