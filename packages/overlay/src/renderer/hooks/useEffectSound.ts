import { useEffect } from 'react';
import { EFFECT_SOUND_MASTER_VOLUME, EFFECT_SOUNDS } from '../constants/effectSounds';
import type { EffectName } from '../effects/effectRegistry';

export function useEffectSound(name: EffectName): void {
  useEffect(() => {
    const { src, volume, muted = false, delayMs = 0 } = EFFECT_SOUNDS[name];
    const playbackVolume = EFFECT_SOUND_MASTER_VOLUME * volume;
    if (muted || !src || !Number.isFinite(playbackVolume) || playbackVolume <= 0) return;

    let audio: HTMLAudioElement | undefined;
    // 遅延が 0 でも予約にして、StrictMode の初回セットアップを取り消せるようにする。
    const timerId = window.setTimeout(() => {
      audio = new Audio(src);
      audio.volume = Math.min(1, playbackVolume);
      void audio.play().catch((error: unknown) => {
        if (audio) console.warn(`[effectSound] ${name} の効果音を再生できません`, error);
      });
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
      if (!audio) return;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio = undefined;
    };
  }, [name]);
}
