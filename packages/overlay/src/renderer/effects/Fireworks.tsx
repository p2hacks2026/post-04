import { useRef, useEffect } from 'react';
import {
  FIREWORKS_ROCKET_SIZE,
  FIREWORKS_LAUNCH_DURATION_MS,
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
  FIREWORKS_COUNT,
  FIREWORKS_LAUNCH_INTERVAL_MS,
  FIREWORKS_MIN_X_RATIO,
  FIREWORKS_MAX_X_RATIO,
  FIREWORKS_MIN_Y_RATIO,
  FIREWORKS_MAX_Y_RATIO,
  FIREWORKS_PARTICLE_GLOW,
  FIREWORKS_TRAIL_GLOW,
  FIREWORKS_SINGLE_COLOR_RATE,
  FIREWORKS_DUAL_COLOR_RATE,
  FIREWORKS_SECOND_HUE_OFFSET,
  FIREWORKS_HUE_RANGE,
} from '../constants/fireworksConfig';
import './Fireworks.css';
import type { EffectProps } from './effectTypes';

// 花火の色の種類
type FireworkColorMode = 'single' | 'dual' | 'rainbow';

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

// 花火1個分のデータの型
interface Firework {
  x: number; // 花火の横座標
  startY: number; // 打ち上げ開始地点
  targetY: number; // 開花する高さ
  hue: number; // 花火の色相
  colorMode: FireworkColorMode; // 花火の色の種類
  delayMs: number; // 打ち上げ開始までの待機時間
  hasExploded: boolean; // 開花したかどうか
  particles: Particle[]; // 花火に含まれる火花
}

// 花火の色の種類をランダムに決定する
function getRandomColorMode(): FireworkColorMode {
  const random = Math.random();

  // 単色花火
  if (random < FIREWORKS_SINGLE_COLOR_RATE) {
    return 'single';
  }

  // 2色花火
  if (random < FIREWORKS_SINGLE_COLOR_RATE + FIREWORKS_DUAL_COLOR_RATE) {
    return 'dual';
  }

  // レインボー花火
  return 'rainbow';
}

// 花火の中心から放射状に広がる火花を生成する
function createParticles(
  x: number,
  y: number,
  hue: number,
  colorMode: FireworkColorMode,
): Particle[] {
  // 火花を保存する配列
  const particles: Particle[] = [];

  // 設定された個数分の火花を生成する
  for (let i = 0; i < FIREWORKS_PARTICLE_COUNT; i++) {
    // 火花ごとの角度を計算する
    const angle = (Math.PI * 2 * i) / FIREWORKS_PARTICLE_COUNT;

    // 火花ごとに移動速度をランダムに設定する
    const speed = FIREWORKS_MIN_SPEED + Math.random() * (FIREWORKS_MAX_SPEED - FIREWORKS_MIN_SPEED);

    // 火花の色相を決定する
    let particleHue = hue;

    // 2色花火の場合
    if (colorMode === 'dual') {
      if (i % 2 === 0) {
        particleHue = (hue + FIREWORKS_SECOND_HUE_OFFSET) % FIREWORKS_HUE_RANGE;
      }
    }

    // レインボー花火の場合
    if (colorMode === 'rainbow') {
      particleHue =
        (hue + (i / FIREWORKS_PARTICLE_COUNT) * FIREWORKS_HUE_RANGE) % FIREWORKS_HUE_RANGE;
    }

    // 火花のデータを配列に追加する
    particles.push({
      x,
      y,
      prevX: x, // 最初は現在の座標と同じ
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      hue: particleHue,
    });
  }

  // 生成したすべての火花を返す
  return particles;
}

// 複数の花火を生成する
function createFireworks(width: number, height: number): Firework[] {
  // 花火を保存する配列
  const fireworks: Firework[] = [];

  // 設定された個数分の花火を生成する
  for (let i = 0; i < FIREWORKS_COUNT; i++) {
    // 横方向の位置をランダムに決める
    const xRatio =
      FIREWORKS_MIN_X_RATIO + Math.random() * (FIREWORKS_MAX_X_RATIO - FIREWORKS_MIN_X_RATIO);

    // 開花する高さをランダムに決める
    const yRatio =
      FIREWORKS_MIN_Y_RATIO + Math.random() * (FIREWORKS_MAX_Y_RATIO - FIREWORKS_MIN_Y_RATIO);

    // 花火の色をランダムに決める
    const hue = FIREWORKS_HUES[Math.floor(Math.random() * FIREWORKS_HUES.length)];

    // 花火のデータを配列に追加する
    fireworks.push({
      x: width * xRatio,
      startY: height,
      targetY: height * yRatio,
      hue,
      colorMode: getRandomColorMode(),
      delayMs: i * FIREWORKS_LAUNCH_INTERVAL_MS,
      hasExploded: false,
      particles: [],
    });
  }

  // 生成したすべての花火を返す
  return fireworks;
}

function Fireworks({ onFinish }: EffectProps) {
  // Canvasを操作するための参照
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 最新の終了処理を保持する
  const onFinishRef = useRef(onFinish);

  // 終了処理が変更されたら最新の関数に更新する
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  // ここから下は既存の描画処理
  useEffect(() => {
    const canvas = canvasRef.current;

    // Canvasが取得できなければ演出を終了する
    if (!canvas) {
      onFinishRef.current();
      return;
    }

    const ctx = canvas.getContext('2d');

    // 描画機能が取得できなければ演出を終了する
    if (!ctx) {
      onFinishRef.current();
      return;
    }

    // Canvasの描画サイズを設定
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // 複数の花火のデータを生成する
    const fireworks = createFireworks(canvas.width, canvas.height);

    // アニメーションの開始時刻
    const startTime = performance.now();

    // アニメーションを管理するID
    let animationId: number;

    // 前回描画した時刻を記録する
    let lastTime = startTime;

    // 1フレームごとの描画処理
    function animate(currentTime: number) {
      if (!canvas || !ctx) return;

      // 演出全体の経過時間（ミリ秒）
      const elapsed = currentTime - startTime;

      // 前回の描画から経過した時間（秒）
      const deltaTime = (currentTime - lastTime) / 1000;

      // 今回の描画時刻を保存する
      lastTime = currentTime;

      // 前のフレームの描画を消す
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1個の花火の演出時間
      const singleDuration = FIREWORKS_LAUNCH_DURATION_MS + FIREWORKS_BURST_DURATION_MS;

      // すべての花火を順番に処理する
      for (const firework of fireworks) {
        // 花火ごとの経過時間を計算する
        const fireworkElapsed = elapsed - firework.delayMs;

        // 打ち上げ前、または演出終了後の花火は描画しない
        if (fireworkElapsed < 0 || fireworkElapsed >= singleDuration) {
          continue;
        }

        // 打ち上げ中の処理
        if (fireworkElapsed < FIREWORKS_LAUNCH_DURATION_MS) {
          // 打ち上げの進行度
          const progress = fireworkElapsed / FIREWORKS_LAUNCH_DURATION_MS;

          // 現在のY座標
          const y = firework.startY + (firework.targetY - firework.startY) * progress;

          // 打ち上げ弾を描画する
          ctx.beginPath();
          ctx.arc(firework.x, y, FIREWORKS_ROCKET_SIZE, 0, Math.PI * 2);

          ctx.fillStyle = `hsl(${firework.hue}, 100%, 60%)`;
          ctx.fill();
        } else {
          // まだ開花していなければ火花を生成する
          if (!firework.hasExploded) {
            firework.particles = createParticles(
              firework.x,
              firework.targetY,
              firework.hue,
              firework.colorMode,
            );

            firework.hasExploded = true;
          } else {
            // 火花の位置と速度を更新する
            for (const particle of firework.particles) {
              particle.prevX = particle.x;
              particle.prevY = particle.y;

              particle.x += particle.vx * deltaTime;
              particle.y += particle.vy * deltaTime;

              // 重力による落下
              particle.vy += FIREWORKS_GRAVITY * deltaTime;
            }
          }

          // 開花してからの経過時間
          const burstElapsed = fireworkElapsed - FIREWORKS_LAUNCH_DURATION_MS;

          // 開花アニメーションの進行度
          const burstProgress = Math.min(burstElapsed / FIREWORKS_BURST_DURATION_MS, 1);

          // 火花の不透明度
          const opacity = 1 - burstProgress;

          // すべての火花を描画する
          for (const particle of firework.particles) {
            // 光の軌跡の座標を計算する
            const trailX = particle.x - (particle.x - particle.prevX) * FIREWORKS_TRAIL_LENGTH;

            const trailY = particle.y - (particle.y - particle.prevY) * FIREWORKS_TRAIL_LENGTH;

            // 光の軌跡を描画する
            ctx.beginPath();
            ctx.moveTo(trailX, trailY);
            ctx.lineTo(particle.x, particle.y);

            ctx.lineWidth = FIREWORKS_TRAIL_WIDTH;

            // 光の軌跡をネオン風に発光させる
            ctx.shadowBlur = FIREWORKS_TRAIL_GLOW;
            ctx.shadowColor = `hsla(${particle.hue}, 100%, 50%, ${opacity})`;

            ctx.strokeStyle = `hsla(${particle.hue}, 100%, 50%, ${opacity * FIREWORKS_TRAIL_OPACITY})`;

            ctx.stroke();

            // 火花本体を描画する
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, FIREWORKS_PARTICLE_SIZE, 0, Math.PI * 2);

            // 火花の周囲にネオン風の光を追加する
            ctx.shadowBlur = FIREWORKS_PARTICLE_GLOW;
            ctx.shadowColor = `hsla(${particle.hue}, 100%, 50%, ${opacity})`;

            // 火花本体を描画する
            ctx.fillStyle = `hsla(${particle.hue}, 100%, 55%, ${opacity})`;

            ctx.fill();

            // 発光設定をリセットする
            ctx.shadowBlur = 0;
          }
        }
      }

      // 最後の花火が消えるまでの合計演出時間
      const totalDuration = singleDuration + (FIREWORKS_COUNT - 1) * FIREWORKS_LAUNCH_INTERVAL_MS;

      // 演出が終了していなければ次の描画を行う
      if (elapsed < totalDuration) {
        animationId = requestAnimationFrame(animate);
      } else {
        // Canvasを透明に戻す
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 演出管理側に終了を知らせる
        onFinishRef.current();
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
