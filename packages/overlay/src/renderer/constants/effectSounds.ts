import type { EffectName } from '../effects/effectRegistry';
import blackout from '../assets/sounds/Blackout.wav?no-inline';
import clawScratch from '../assets/sounds/ClawScratch.wav?no-inline';
import crtOff from '../assets/sounds/CrtOff.wav?no-inline';
import flameBurst from '../assets/sounds/FlameBurst.wav?no-inline';
import focusLines from '../assets/sounds/FocusLines.wav?no-inline';
import glassCrack from '../assets/sounds/GlassCrack.wav?no-inline';
import glassShatter from '../assets/sounds/GlassShatter.wav?no-inline';
import ledTicker from '../assets/sounds/LedTicker.wav?no-inline';
import lightningStrike from '../assets/sounds/LightningStrike.wav?no-inline';
import neonRing from '../assets/sounds/NeonRing.wav?no-inline';
import pushLogo from '../assets/sounds/PushLogo.wav?no-inline';
import pushCutIn from '../assets/sounds/PushCutIn.wav?no-inline';
import screenFlash from '../assets/sounds/ScreenFlash.wav?no-inline';
import screenShake from '../assets/sounds/ScreenShake.wav?no-inline';
import sideCannon from '../assets/sounds/SideCannon.wav?no-inline';
import waterRipple from '../assets/sounds/WaterRipple.wav?no-inline';
import BranchSwitch from '../assets/sounds/BranchSwitch.wav?no-inline';

interface EffectSound {
  src?: string;
  volume: number; // エフェクトごとの音量（0〜1）
  muted?: boolean; // 省略時は false
  delayMs?: number; // 演出開始から発音までの時間（省略時は 0）
}

export const EFFECT_SOUND_MASTER_VOLUME: number = 0.5; // 全体の音量（0〜1）
export const EFFECT_SOUND_FADE_OUT_MS = 1_000; // 演出の終了後に音量を下げる時間

export const EFFECT_SOUNDS: Record<EffectName, EffectSound> = {
  ScreenFlash: { src: screenFlash, volume: 0.6 },
  GlassShatter: { src: glassShatter, volume: 0.65 },
  FocusLines: { src: focusLines, volume: 0.55 },
  ScreenShake: { src: screenShake, volume: 0.65 },
  Blackout: { src: blackout, volume: 0.55 },
  CrtOff: { src: crtOff, volume: 0.6 },
  LedTicker: { src: ledTicker, volume: 0.5 },
  PushLogo: { src: pushLogo, volume: 0.7 },
  PushCutIn: { src: pushCutIn, volume: 0.65 },
  LightningStrike: { src: lightningStrike, volume: 0.65 },
  ClawScratch: { src: clawScratch, volume: 0.65 },
  GlassCrack: { src: glassCrack, volume: 0.6 },
  WaterRipple: { src: waterRipple, volume: 0.65 },
  SideCannon: { src: sideCannon, volume: 0.65 },
  FlameBurst: { src: flameBurst, volume: 0.6 },
  NeonRing: { src: neonRing, volume: 0.6 },
  LightRays: { volume: 0, muted: true },
  Meteors: { volume: 0, muted: true },
  GlitchNoise: { volume: 0, muted: true },
  EdgeGlow: { volume: 0, muted: true },
  EdgeFlow: { volume: 0, muted: true },
  BranchSwitch: { src: BranchSwitch, volume: 1 },
  MagicCircle: { volume: 0, muted: true }, // 音はまだない
};
