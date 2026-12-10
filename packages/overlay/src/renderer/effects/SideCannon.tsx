import { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  SIDE_CANNON_DURATION_MS,
  SIDE_CANNON_EMISSION_INTERVAL_MS,
  SIDE_CANNON_PARTICLE_COUNT,
  SIDE_CANNON_LEFT_ANGLE,
  SIDE_CANNON_RIGHT_ANGLE,
  SIDE_CANNON_SPREAD,
  SIDE_CANNON_START_VELOCITY,
  SIDE_CANNON_ORIGIN_Y,
  SIDE_CANNON_COLORS,
} from '../constants/sideCannonConfig';
import type { EffectProps } from './effectTypes';
import './SideCannon.css';

function SideCannon({ onFinish }: EffectProps) {
  // Canvasを操作するための参照
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 最新の終了処理を保持する
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      onFinishRef.current();
      return;
    }

    // サイドキャノン専用の紙吹雪インスタンス
    const cannon = confetti.create(canvas, {
      resize: true,
      useWorker: false,
    });

    // 発射終了時刻
    const endTime = performance.now() + SIDE_CANNON_DURATION_MS;

    let animationId: number;
    let isDisposed = false;
    let lastEmissionTime = -Infinity;
    let lastEmission: ReturnType<typeof cannon> = null;

    // 紙吹雪を発射する処理
    function frame(currentTime: number) {
      // 発射時間が終了した場合
      if (currentTime >= endTime) {
        // 残った紙吹雪が消えてから演出を終了する
        void Promise.resolve(lastEmission).then(() => {
          if (!isDisposed) {
            onFinishRef.current();
          }
        });

        return;
      }

      // 発射間隔を制御する
      if (currentTime - lastEmissionTime >= SIDE_CANNON_EMISSION_INTERVAL_MS) {
        lastEmissionTime = currentTime;

        // 画面左側から紙吹雪を発射する
        cannon({
          particleCount: SIDE_CANNON_PARTICLE_COUNT,
          angle: SIDE_CANNON_LEFT_ANGLE,
          spread: SIDE_CANNON_SPREAD,
          startVelocity: SIDE_CANNON_START_VELOCITY,
          origin: {
            x: 0,
            y: SIDE_CANNON_ORIGIN_Y,
          },
          colors: SIDE_CANNON_COLORS,
        });

        // 画面右側から紙吹雪を発射する
        lastEmission = cannon({
          particleCount: SIDE_CANNON_PARTICLE_COUNT,
          angle: SIDE_CANNON_RIGHT_ANGLE,
          spread: SIDE_CANNON_SPREAD,
          startVelocity: SIDE_CANNON_START_VELOCITY,
          origin: {
            x: 1,
            y: SIDE_CANNON_ORIGIN_Y,
          },
          colors: SIDE_CANNON_COLORS,
        });
      }

      animationId = requestAnimationFrame(frame);
    }

    // アニメーションを開始する
    animationId = requestAnimationFrame(frame);

    // コンポーネント削除時の後処理
    return () => {
      isDisposed = true;
      cancelAnimationFrame(animationId);
      cannon.reset();
    };
  }, []);

  return <canvas ref={canvasRef} className="side-cannon" />;
}

export default SideCannon;
