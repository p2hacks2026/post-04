/**
 * 【このファイルの役割】演出の「名前」と「部品」の対応表
 *
 * プリセット（constants/effectPresets.ts）では、演出を名前（'ScreenFlash' など）で書きます。
 * EffectLayer は、ここを見て、名前から実際の部品を探して表示します。
 *
 * 新しい演出を作ったら、ここに1行足してください。
 *   1. 上で import する     … import RainbowGrass from './RainbowGrass';
 *   2. 下の一覧に足す       … RainbowGrass,
 * 名前は、演出のファイル名（PascalCase）と同じになります。
 *
 * ここに登録していない名前を constants/effectPresets.ts に書くと、赤線（型のエラー）が出ます。
 */
import type { ComponentType } from 'react';
import type { EffectProps } from './effectTypes';
import Blackout from './Blackout/Blackout';
import CrtOff from './CrtOff/CrtOff';
import FocusLines from './FocusLines/FocusLines';
import GlassShatter from './GlassShatter/GlassShatter';
import LedTicker from './LedTicker/LedTicker';
import PushLogo from './PushLogo/PushLogo';
import ScreenShake from './ScreenShake/ScreenShake';
import ScreenFlash from './ScreenFlash/ScreenFlash';
import SideCannon from './SideCannon/SideCannon';
import FlameBurst from './FlameBurst/FlameBurst';
import NeonRing from './NeonRing/NeonRing';

export const EFFECT_REGISTRY = {
  ScreenFlash,
  GlassShatter,
  FocusLines,
  ScreenShake,
  Blackout,
  CrtOff,
  LedTicker,
  PushLogo,
  SideCannon,
  FlameBurst,
  NeonRing,
} satisfies Record<string, ComponentType<EffectProps>>;
// ↑ satisfies … 「どれも EffectProps を受け取る部品になっているか」を TypeScript に確かめさせる

// 登録した名前のどれか、という型（'ScreenFlash' | ...）
export type EffectName = keyof typeof EFFECT_REGISTRY;
