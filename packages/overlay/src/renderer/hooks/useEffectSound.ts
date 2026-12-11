import { createContext, useContext, useEffect, useRef } from 'react';
import {
  EFFECT_SOUND_FADE_OUT_MS,
  EFFECT_SOUND_MASTER_VOLUME,
  EFFECT_SOUNDS,
} from '../constants/effectSounds';
import type { EffectName } from '../effects/effectRegistry';

const FADE_VOLUME_UPDATE_MS = 16;

export const FadingSoundsContext = createContext<Set<() => void> | null>(null);

export function useEffectSound(name: EffectName): () => void {
  const fadingSounds = useContext(FadingSoundsContext);
  const finishSound = useRef<(() => void) | null>(null);

  useEffect(() => {
    const { src, volume, muted = false, delayMs = 0 } = EFFECT_SOUNDS[name];
    const playbackVolume = EFFECT_SOUND_MASTER_VOLUME * volume;
    if (muted || !src || !Number.isFinite(playbackVolume) || playbackVolume <= 0) return;

    let audio: HTMLAudioElement | undefined;
    let hasStarted = false;
    let fadeTimerId: number | undefined;

    function stopSound() {
      window.clearTimeout(startTimerId);
      window.clearTimeout(fadeTimerId);
      fadingSounds?.delete(stopSound);
      const currentAudio = audio;
      audio = undefined;
      if (!currentAudio) return;
      currentAudio.removeEventListener('ended', stopSound);
      currentAudio.pause();
      currentAudio.removeAttribute('src');
      currentAudio.load();
    }

    // 遅延が 0 でも予約にして、StrictMode の初回セットアップを取り消せるようにする。
    const startTimerId = window.setTimeout(() => {
      audio = new Audio(src);
      audio.volume = Math.min(1, playbackVolume);
      audio.addEventListener('ended', stopSound);
      void audio.play().then(
        () => {
          hasStarted = true;
        },
        (error: unknown) => {
          if (!audio) return;
          console.warn(`[effectSound] ${name} の効果音を再生できません`, error);
          stopSound();
        },
      );
    }, delayMs);

    finishSound.current = () => {
      const currentAudio = audio;
      if (fadingSounds?.has(stopSound)) return;
      if (
        !fadingSounds ||
        !currentAudio ||
        !hasStarted ||
        currentAudio.paused ||
        currentAudio.ended
      ) {
        stopSound();
        return;
      }

      const remainingMs =
        ((currentAudio.duration - currentAudio.currentTime) / currentAudio.playbackRate) * 1_000;
      const fadeDurationMs = Number.isFinite(remainingMs)
        ? Math.min(EFFECT_SOUND_FADE_OUT_MS, remainingMs)
        : EFFECT_SOUND_FADE_OUT_MS;
      if (fadeDurationMs <= 0) {
        stopSound();
        return;
      }

      const initialVolume = currentAudio.volume;
      const fadeStart = performance.now();
      const updateVolume = () => {
        const timeLeft = Math.max(0, fadeDurationMs - (performance.now() - fadeStart));
        currentAudio.volume = initialVolume * (timeLeft / fadeDurationMs);
        if (timeLeft === 0) {
          stopSound();
          return;
        }
        fadeTimerId = window.setTimeout(updateVolume, Math.min(FADE_VOLUME_UPDATE_MS, timeLeft));
      };

      // 演出が消えても、フェード中の音は演出レイヤーが管理する。
      fadingSounds.add(stopSound);
      fadeTimerId = window.setTimeout(
        updateVolume,
        Math.min(FADE_VOLUME_UPDATE_MS, fadeDurationMs),
      );
    };

    return () => {
      finishSound.current = null;
      if (!fadingSounds?.has(stopSound)) stopSound();
    };
  }, [name, fadingSounds]);

  return () => finishSound.current?.();
}
