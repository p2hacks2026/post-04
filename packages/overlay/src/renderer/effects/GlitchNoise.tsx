import { useEffect, useRef } from 'react';

// グリッチ・ノイズ演出に使用する設定値
import {
  GLITCH_NOISE_DURATION_MS,
  GLITCH_NOISE_BASE_WIDTH,
  GLITCH_NOISE_BASE_HEIGHT,
  GLITCH_NOISE_LINE_COUNT,
  GLITCH_NOISE_OPACITY,
  GLITCH_NOISE_BAND_COUNT,
  GLITCH_NOISE_STRENGTH,
  GLITCH_NOISE_RGB_STRENGTH,
  GLITCH_NOISE_RGB_COLORS,
} from '../constants/glitchNoiseConfig';

// 各エフェクトで共通して使用する型
import type { EffectProps } from './effectTypes';

import './GlitchNoise.css';

// 横線ノイズ1本分の情報
interface NoiseLine {
  x: number; // 横方向の位置
  y: number; // 縦方向の位置
  width: number; // 横線の長さ
  height: number; // 横線の太さ
  velocity: number; // 横方向への移動量
  gray: number; // 白黒の明るさ
  opacity: number; // 不透明度
}

// グリッチを表現する帯1本分の情報
interface GlitchBand {
  x: number; // 横方向の位置
  y: number; // 縦方向の位置
  width: number; // 帯の横幅
  height: number; // 帯の高さ
  offset: number; // 横方向のずれ幅
  phase: number; // 動きのタイミングをずらす値
}

// ========================================
// 横線ノイズの生成
// ========================================

function createNoiseLines(): NoiseLine[] {
  // 設定された本数分の横線ノイズを生成する
  return Array.from({ length: GLITCH_NOISE_LINE_COUNT }, () => ({
    // 画面全体にランダムに配置する
    x: Math.random() * GLITCH_NOISE_BASE_WIDTH,
    y: Math.random() * GLITCH_NOISE_BASE_HEIGHT,

    // 長さや太さをランダムにして砂嵐を表現する
    width: 5 + Math.random() ** 2 * 850,
    height: Math.random() > 0.88 ? 2 : 1,

    // 左右それぞれ異なる方向に移動させる
    velocity: (Math.random() - 0.5) * 1300,

    // 白黒の明るさにばらつきを持たせる
    gray: 40 + Math.floor(Math.random() * 180),

    // 横線ごとに不透明度を変える
    opacity: 0.4 + Math.random() * 0.6,
  }));
}

// ========================================
// グリッチ帯の生成
// ========================================

function createGlitchBands(): GlitchBand[] {
  return Array.from({ length: GLITCH_NOISE_BAND_COUNT }, (_, index) => ({
    x: Math.random() * GLITCH_NOISE_BASE_WIDTH,

    // 画面の上から下まで均等に配置する
    y: (index * GLITCH_NOISE_BASE_HEIGHT) / GLITCH_NOISE_BAND_COUNT,

    // 帯のサイズをランダムにする
    width: 100 + Math.random() * 700,
    height: 7 + Math.random() * 24,

    // 横方向へのずれ幅をランダムにする
    offset: (Math.random() - 0.5) * 150,

    // 各グリッチ帯の動きをずらす
    phase: Math.random() * Math.PI * 2,
  }));
}

// ========================================
// グリッチ・ノイズエフェクト本体
// ========================================

function GlitchNoise({ onFinish }: EffectProps) {
  // 描画先のCanvasを参照する
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 演出終了時に呼び出す関数を保持する
  const onFinishRef = useRef(onFinish);

  // 最新のonFinishを保持する
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  // コンポーネントが表示されたときに演出を開始する
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    // Canvasが使用できない場合は演出を終了する
    if (!canvas || !context) {
      onFinishRef.current();
      return;
    }

    // OSでアニメーション軽減が設定されている場合は
    // 演出をスキップする
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onFinishRef.current();
      return;
    }

    // Canvasを実際のウィンドウサイズに合わせる
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // 基準となる描画サイズ
    const width = GLITCH_NOISE_BASE_WIDTH;
    const height = GLITCH_NOISE_BASE_HEIGHT;

    // 実際の画面サイズに合わせるための拡大率
    const scaleX = canvas.width / width;
    const scaleY = canvas.height / height;

    // 演出に使用する横線ノイズとグリッチ帯を生成する
    // 毎フレーム生成せず、同じデータを使い回す
    const lines = createNoiseLines();
    const bands = createGlitchBands();

    // アニメーションの管理用ID
    let animationFrameId = 0;

    // 演出開始時刻
    const startTime = performance.now();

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

      // 演出の開始時と終了時に透明度を変化させる
      // progressは演出の進行度（0〜1）
      const envelope = Math.max(0, Math.min(1, progress * 9, (1 - progress) * 7));

      // 現在のグリッチの強さ
      const strength = GLITCH_NOISE_STRENGTH * envelope;

      // ========================================
      // RGBグリッチの描画
      // ========================================

      for (const band of bands) {
        // sin関数を使って横方向のずれを変化させる
        const offset =
          band.offset * strength * (0.75 + 0.25 * Math.sin(progress * 10 + band.phase));

        // RGBそれぞれの色をずらす距離
        const rgbSplit = GLITCH_NOISE_RGB_STRENGTH * strength * 25;

        // 3色の帯を少しずつ位置をずらして描画する
        // 実際の画面を変形させずに色ずれを表現する
        GLITCH_NOISE_RGB_COLORS.forEach((color, index) => {
          context.globalAlpha = strength * 0.18;
          context.fillStyle = color;

          context.fillRect(
            band.x + offset + (index - 1) * rgbSplit,
            band.y + index,
            band.width,
            band.height,
          );
        });

        // 暗い横線を追加して映像の乱れを表現する
        context.globalAlpha = strength * 0.25;
        context.fillStyle = '#111111';

        context.fillRect(0, band.y, width, band.height * 0.3);
      }

      // ========================================
      // 白黒ノイズの描画
      // ========================================

      // 現在のノイズの不透明度を計算する
      const noiseOpacity = GLITCH_NOISE_OPACITY * envelope;

      // 画面全体に薄い灰色を重ねる
      // 背景のコードが見えるように透明度を抑える
      context.globalAlpha = noiseOpacity * 0.18;
      context.fillStyle = '#777777';
      context.fillRect(0, 0, width, height);

      // 生成した横線ノイズを1本ずつ描画する
      for (const line of lines) {
        // 演出の進行度に応じて横線を移動させる
        // 画面の外に出た場合は反対側に戻す
        const x = (((line.x + line.velocity * progress) % width) + width) % width;

        // 横線ごとの不透明度を設定する
        context.globalAlpha = noiseOpacity * line.opacity * 0.7;

        // RGBを同じ値にすることで白黒を表現する
        context.fillStyle = `rgb(${line.gray}, ${line.gray}, ${line.gray})`;

        // 横線を描画する
        context.fillRect(x, line.y, line.width, line.height);

        // 画面右端からはみ出した部分を左端に描画する
        // これにより横線が途中で途切れないようにする
        if (x + line.width > width) {
          context.fillRect(0, line.y, x + line.width - width, line.height);
        }
      }

      // 不透明度を初期状態に戻す
      context.globalAlpha = 1;
    }

    // ========================================
    // アニメーションの進行管理
    // ========================================

    function animate(currentTime: number) {
      // 演出開始からの経過時間を計算する
      const elapsed = currentTime - startTime;

      // 演出の進行度を0〜1で計算する
      const progress = Math.min(elapsed / GLITCH_NOISE_DURATION_MS, 1);

      // 指定された演出時間に到達した場合
      if (progress >= 1) {
        if (canvas && context) {
          context.setTransform(1, 0, 0, 1, 0, 0);

          // 描画をすべて消去して透明な状態に戻す
          context.clearRect(0, 0, canvas.width, canvas.height);
        }

        // エフェクトの終了を管理システムに通知する
        onFinishRef.current();
        return;
      }

      // 現在の進行度に応じた描画を行う
      draw(progress);

      // 次のフレームの描画を予約する
      animationFrameId = requestAnimationFrame(animate);
    }

    // アニメーションを開始する
    animationFrameId = requestAnimationFrame(animate);

    // コンポーネントが削除された際に
    // アニメーションを停止して不要な処理を防ぐ
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // 画面全体にエフェクトを描画するCanvas
  return <canvas ref={canvasRef} className="glitch-noise-canvas" aria-hidden="true" />;
}

export default GlitchNoise;
