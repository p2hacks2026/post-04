import { useEffect, useRef } from 'react';
import type { EffectProps } from './effectTypes';
import {
  NEON_RING_DURATION_MS,
  NEON_RING_PARTICLE_COUNT,
  NEON_RING_MIN_RADIUS,
  NEON_RING_MAX_RADIUS,
  NEON_RING_MIN_SIZE,
  NEON_RING_MAX_SIZE,
  NEON_RING_STAR_RATIO,
  NEON_RING_MAX_DELAY_RATIO,
  NEON_RING_VERTICAL_RATIO,
  NEON_RING_BASE_WIDTH,
  NEON_RING_BASE_HEIGHT,
  NEON_RING_COLORS,
} from '../constants/neonRingConfig';
import './NeonRing.css';

// 粒子の情報
interface Particle {
  angle: number;
  radius: number;
  size: number;
  delay: number;
  color: string;
  isStar: boolean;
}

// 指定範囲の乱数を生成する
function random(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

// 数値を0〜1の範囲に収める
function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

// 粒子を生成する
function createParticles(): Particle[] {
  return Array.from({ length: NEON_RING_PARTICLE_COUNT }, (_, index) => ({
    // 飛び出す方向はランダム
    angle: random(0, Math.PI * 2),

    // 拡散距離はランダム
    radius: random(NEON_RING_MIN_RADIUS, NEON_RING_MAX_RADIUS),

    // 粒子の大きさを3段階に固定
    size: NEON_RING_MIN_SIZE + (index % 3) * ((NEON_RING_MAX_SIZE - NEON_RING_MIN_SIZE) / 2),

    // 出現タイミングを均等に分散
    delay: (index / NEON_RING_PARTICLE_COUNT) * NEON_RING_MAX_DELAY_RATIO,

    // 色を順番に割り当てる
    color: NEON_RING_COLORS[index % NEON_RING_COLORS.length],

    // 星型と丸型の割合を固定
    isStar: index % Math.round(1 / NEON_RING_STAR_RATIO) === 0,
  }));
}

// 発光する粒子を描画する
function drawParticle(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  opacity: number,
  isStar: boolean,
) {
  if (opacity <= 0 || size <= 0) return;

  context.save();

  context.translate(x, y);
  context.globalAlpha = opacity;

  // 粒子の周囲に広がるネオン光
  const glowRadius = size * 4;

  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, glowRadius);

  gradient.addColorStop(0, color);
  gradient.addColorStop(0.2, `${color}99`);
  gradient.addColorStop(1, `${color}00`);

  context.fillStyle = gradient;

  context.fillRect(-glowRadius, -glowRadius, glowRadius * 2, glowRadius * 2);

  // 粒子本体の発光
  context.shadowBlur = size * 2;
  context.shadowColor = color;
  context.fillStyle = color;

  context.beginPath();
  context.arc(0, 0, size * 0.7, 0, Math.PI * 2);
  context.fill();

  // 白く輝く中心部分
  context.fillStyle = '#FFFFFF';

  if (isStar) {
    // 十字型の星を描画する
    context.beginPath();

    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 - Math.PI / 2;

      const radius = i % 2 === 0 ? size * 3.2 : size * 0.35;

      const pointX = Math.cos(angle) * radius;
      const pointY = Math.sin(angle) * radius;

      if (i === 0) {
        context.moveTo(pointX, pointY);
      } else {
        context.lineTo(pointX, pointY);
      }
    }

    context.closePath();
    context.fill();
  } else {
    // 丸い光の粒子
    context.beginPath();
    context.arc(0, 0, size * 0.33, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function NeonRing({ onFinish }: EffectProps) {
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

    // 視覚効果を減らす設定への対応
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onFinishRef.current();
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = width;
    canvas.height = height;

    // 画面中央を演出の発生位置にする
    const centerX = width / 2;
    const centerY = height / 2;

    // 画面サイズに応じて拡散距離を調整する
    const scaleX = width / NEON_RING_BASE_WIDTH;
    const scaleY = height / NEON_RING_BASE_HEIGHT;
    const particleScale = Math.min(scaleX, scaleY);

    const particles = createParticles();

    let animationId = 0;

    const startTime = performance.now();

    // アニメーション処理
    function frame(currentTime: number) {
      if (!context) return;

      const elapsed = currentTime - startTime;

      const progress = elapsed / NEON_RING_DURATION_MS;

      context.clearRect(0, 0, width, height);

      // 演出終了
      if (progress >= 1) {
        onFinishRef.current();
        return;
      }

      // 光が重なった部分を明るくする
      context.globalCompositeOperation = 'lighter';

      for (const particle of particles) {
        // 粒子ごとに発生時間をずらす
        if (progress < particle.delay) continue;

        const particleProgress = clamp((progress - particle.delay) / (0.93 - particle.delay));

        // 円状に外側へ広がる
        const radius = particle.radius * particleProgress;

        const x = centerX + Math.cos(particle.angle) * radius * scaleX;

        const y = centerY + Math.sin(particle.angle) * radius * scaleY * NEON_RING_VERTICAL_RATIO;

        // 徐々に明るくなり、自然に消える
        const opacity = Math.sin(particleProgress * Math.PI);

        drawParticle(
          context,
          x,
          y,
          particle.size * particleScale,
          particle.color,
          opacity,
          particle.isStar,
        );
      }

      context.globalCompositeOperation = 'source-over';

      animationId = requestAnimationFrame(frame);
    }

    animationId = requestAnimationFrame(frame);

    // 終了時の後処理
    return () => {
      cancelAnimationFrame(animationId);
      context.clearRect(0, 0, width, height);
    };
  }, []);

  return <canvas ref={canvasRef} className="neon-ring" />;
}

export default NeonRing;
