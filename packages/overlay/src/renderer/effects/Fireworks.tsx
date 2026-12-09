import { useRef, useEffect } from 'react';
import {
  FIREWORKS_ROCKET_SIZE,
  FIREWORKS_LAUNCH_DURATION_MS,
  FIREWORKS_TARGET_HEIGHT_RATIO,
  FIREWORKS_HUES,
  FIREWORKS_PARTICLE_COUNT,
  FIREWORKS_MIN_SPEED,
  FIREWORKS_MAX_SPEED,
  FIREWORKS_PARTICLE_SIZE,
  FIREWORKS_BURST_DURATION_MS,
  FIREWORKS_GRAVITY,
  FIREWORKS_TRAIL_WIDTH,
  FIREWORKS_TRAIL_LENGTH,
  FIREWORKS_TRAIL_OPACITY,
} from '../constants/fireworksConfig';
import './Fireworks.css';
import type { EffectProps } from './effectTypes';

// 火花1個分のデータの型
interface Particle {
  x: number; // 現在のX座標
  y: number; // 現在のY座標
  prevX: number; // 前回のX座標
  prevY: number; // 前回のY座標
  vx: number; // X方向の移動速度
  vy: number; // Y方向の移動速度
  hue: number; // 火花の色相
}

// 花火の中心から放射状に広がる火花を生成する
function createParticles(x: number, y: number, hue: number): Particle[] {
  // 火花を保存する配列
  const particles: Particle[] = [];

  // 設定された個数分の火花を生成する
  for (let i = 0; i < FIREWORKS_PARTICLE_COUNT; i++) {
    // 火花ごとの角度を計算する
    const angle = (Math.PI * 2 * i) / FIREWORKS_PARTICLE_COUNT;

    // 火花ごとに移動速度をランダムに設定する
    const speed = FIREWORKS_MIN_SPEED + Math.random() * (FIREWORKS_MAX_SPEED - FIREWORKS_MIN_SPEED);

    // 火花のデータを配列に追加する
    particles.push({
      x,
      y,
      prevX: x, // 最初は現在の座標と同じ
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      hue,
    });
  }

  // 生成したすべての火花を返す
  return particles;
}

function Fireworks({ onFinish }: EffectProps) {
  // Canvasを操作するための参照
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 最新の終了処理を保持する
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const canvas = canvasRef.current;

    // Canvasが取得できなければ演出を終了する
    if (!canvas) {
      onFinish();
      return;
    }

    const ctx = canvas.getContext('2d');

    // 描画機能が取得できなければ演出を終了する
    if (!ctx) {
      onFinish();
      return;
    }

    // Canvasの描画サイズを設定
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // 花火の横座標（画面中央）
    const x = canvas.width / 2;

    // 打ち上げ開始地点（画面下）
    const startY = canvas.height;

    // 打ち上げ終了地点
    const targetY = canvas.height * FIREWORKS_TARGET_HEIGHT_RATIO;

    // 花火の色相をランダムに選択
    const hue = FIREWORKS_HUES[Math.floor(Math.random() * FIREWORKS_HUES.length)];

    // アニメーションの開始時刻
    const startTime = performance.now();

    // アニメーションを管理するID
    let animationId: number;

    // 花火が開いたかどうかを管理する
    let hasExploded = false;

    // 生成した火花を保存する配列
    let particles: Particle[] = [];

    // 前回描画した時刻を記録する
    let lastTime = startTime;

    // 1フレームごとの描画処理
    function animate(currentTime: number) {
      if (!canvas || !ctx) return;

      // アニメーション開始からの経過時間（ミリ秒）
      const elapsed = currentTime - startTime;

      // 前回の描画から経過した時間（秒）
      const deltaTime = (currentTime - lastTime) / 1000;

      // 今回の描画時刻を保存する
      lastTime = currentTime;

      // 前のフレームで描いた図形を消す
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 打ち上げ中の処理
      if (elapsed < FIREWORKS_LAUNCH_DURATION_MS) {
        // 打ち上げの進行度を計算する
        const progress = elapsed / FIREWORKS_LAUNCH_DURATION_MS;

        // 現在のY座標を計算する
        const y = startY + (targetY - startY) * progress;

        // 打ち上げ弾を描画する
        ctx.beginPath();
        ctx.arc(x, y, FIREWORKS_ROCKET_SIZE, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${hue}, 90%, 75%)`;
        ctx.fill();
      } else {
        // まだ花火が開いていなければ火花を生成する
        if (!hasExploded) {
          particles = createParticles(x, targetY, hue);
          hasExploded = true;
        } else {
          // すべての火花の位置と速度を更新する
          for (const particle of particles) {
            // 移動する前の座標を保存する
            particle.prevX = particle.x;
            particle.prevY = particle.y;

            // 横方向の位置を更新する
            particle.x += particle.vx * deltaTime;

            // 縦方向の位置を更新する
            particle.y += particle.vy * deltaTime;

            // 重力によって下方向への速度を増加させる
            particle.vy += FIREWORKS_GRAVITY * deltaTime;
          }
        }

        // 花火が開いてからの経過時間（ミリ秒）
        const burstElapsed = elapsed - FIREWORKS_LAUNCH_DURATION_MS;

        // 開花アニメーションの進行度（0〜1）
        const burstProgress = Math.min(burstElapsed / FIREWORKS_BURST_DURATION_MS, 1);

        // 火花の不透明度（時間経過とともに減少する）
        const opacity = 1 - burstProgress;

        // すべての火花を描画する
        for (const particle of particles) {
          // 光の軌跡の終点を計算する
          const trailX = particle.x - (particle.x - particle.prevX) * FIREWORKS_TRAIL_LENGTH;

          const trailY = particle.y - (particle.y - particle.prevY) * FIREWORKS_TRAIL_LENGTH;

          // 光の軌跡を描画する
          ctx.beginPath();
          ctx.moveTo(trailX, trailY);
          ctx.lineTo(particle.x, particle.y);

          // 軌跡の太さと色を指定する
          ctx.lineWidth = FIREWORKS_TRAIL_WIDTH;
          ctx.strokeStyle = `hsla(${particle.hue}, 90%, 68%, ${opacity * FIREWORKS_TRAIL_OPACITY})`;

          // 線を描画する
          ctx.stroke();

          // 火花本体を描画する
          ctx.beginPath();

          ctx.arc(particle.x, particle.y, FIREWORKS_PARTICLE_SIZE, 0, Math.PI * 2);

          ctx.fillStyle = `hsla(${particle.hue}, 90%, 68%, ${opacity})`;
          ctx.fill();
        }
      }

      // 打ち上げ時間と開花時間を合計する
      const totalDuration = FIREWORKS_LAUNCH_DURATION_MS + FIREWORKS_BURST_DURATION_MS;

      // 演出時間が終了していなければ次の描画を行う
      if (elapsed < totalDuration) {
        animationId = requestAnimationFrame(animate);
      } else {
        // 演出が終了したらCanvasを透明に戻す
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 演出管理側に再生が終了したことを知らせる
        onFinish();
      }
    }

    // アニメーションを開始する
    animationId = requestAnimationFrame(animate);

    // コンポーネントが削除されたらアニメーションを停止
    return () => {
      cancelAnimationFrame(animationId);
    };
  }, []);

  return <canvas ref={canvasRef} className="fireworks" />;
}

export default Fireworks;
