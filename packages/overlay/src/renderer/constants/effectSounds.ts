import type { EffectName } from '../effects/effectRegistry';
import blackout from '../assets/sounds/Blackout.wav?no-inline';
import clawScratch from '../assets/sounds/ClawScratch.wav?no-inline';
import crtOff from '../assets/sounds/CrtOff.wav?no-inline';
import edgeFlow from '../assets/sounds/EdgeFlow.wav?no-inline';
import edgeGlow from '../assets/sounds/EdgeGlow.wav?no-inline';
import flameBurst from '../assets/sounds/FlameBurst.wav?no-inline';
import floorLights from '../assets/sounds/FloorLights.wav?no-inline';
import focusLines from '../assets/sounds/FocusLines.wav?no-inline';
import glassCrack from '../assets/sounds/GlassCrack.wav?no-inline';
import glassShatter from '../assets/sounds/GlassShatter.wav?no-inline';
import glitchNoise from '../assets/sounds/GlitchNoise.wav?no-inline';
import ledTicker from '../assets/sounds/LedTicker.wav?no-inline';
import lightRays from '../assets/sounds/LightRays.wav?no-inline';
import lightningStrike from '../assets/sounds/LightningStrike.wav?no-inline';
import magicCircle from '../assets/sounds/MagicCircle.wav?no-inline';
import meteors from '../assets/sounds/Meteors.wav?no-inline';
import movingSpotlight from '../assets/sounds/MovingSpotlight.wav?no-inline';
import neonRing from '../assets/sounds/NeonRing.wav?no-inline';
import pushCutIn from '../assets/sounds/PushCutIn.wav?no-inline';
import pushLogo from '../assets/sounds/PushLogo.wav?no-inline';
import screenShake from '../assets/sounds/ScreenShake.wav?no-inline';
import sideCannon from '../assets/sounds/SideCannon.wav?no-inline';
import waterRipple from '../assets/sounds/WaterRipple.wav?no-inline';
import branchSwitch from '../assets/sounds/BranchSwitch.wav?no-inline';

interface EffectSound {
  src?: string;
  volume: number; // エフェクトごとの音量（0〜1）
  muted?: boolean; // 省略時は false
  delayMs?: number; // 演出開始から発音までの時間（省略時は 0）
}

export const EFFECT_SOUND_MASTER_VOLUME: number = 1; // 全体の音量（0〜1）
export const EFFECT_SOUND_FADE_OUT_MS = 1_000; // 演出の終了後に音量を下げる時間

export const EFFECT_SOUNDS: Record<EffectName, EffectSound> = {
  ScreenFlash: { volume: 1, muted: true },
  GlassShatter: { src: glassShatter, volume: 1 },
  FocusLines: { src: focusLines, volume: 1 },
  ScreenShake: { src: screenShake, volume: 1 },
  Blackout: { src: blackout, volume: 1 },
  CrtOff: { src: crtOff, volume: 1 },
  CrtOffPop: { src: crtOff, volume: 1 }, // 今は CrtOff と同じ音（弾ける音はまだ無い）
  LedTicker: { src: ledTicker, volume: 1 },
  PushLogo: { src: pushLogo, volume: 1 },
  PushCutIn: { src: pushCutIn, volume: 1 },
  LightningStrike: { src: lightningStrike, volume: 1 },
  ClawScratch: { src: clawScratch, volume: 1 },
  GlassCrack: { src: glassCrack, volume: 1 },
  WaterRipple: { src: waterRipple, volume: 1 },
  SideCannon: { src: sideCannon, volume: 1 },
  FlameBurst: { src: flameBurst, volume: 1 },
  NeonRing: { src: neonRing, volume: 1 },
  LightRays: { src: lightRays, volume: 1 },
  LightRaysStairs: { src: lightRays, volume: 1 }, // 光の筋（LightRays）と同じ音
  Meteors: { src: meteors, volume: 1 },
  StarryMeteors: { src: meteors, volume: 1 }, // 流れ星の音は Meteors と同じものを使う
  GlitchNoise: { src: glitchNoise, volume: 1 },
  EdgeGlow: { src: edgeGlow, volume: 1 },
  EdgeFlow: { src: edgeFlow, volume: 1 },
  MovingSpotlight: { src: movingSpotlight, volume: 1 },
  FloorLights: { src: floorLights, volume: 1 },
  BranchSwitch: { src: branchSwitch, volume: 1 },
  MagicCircle: { src: magicCircle, volume: 1 },
};
