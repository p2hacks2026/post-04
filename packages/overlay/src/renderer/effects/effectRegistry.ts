/**
 * 【このファイルの役割】演出の「名前」と「部品」の対応表
 *
 * 対応表（constants/effectRules.ts）では、演出を名前（'ScreenFlash' など）で書きます。
 * EffectLayer は、ここを見て、名前から実際の部品を探して表示します。
 *
 * 新しい演出を作ったら、ここに1行足してください。
 *   1. 上で import する     … import RainbowGrass from './RainbowGrass';
 *   2. 下の一覧に足す       … RainbowGrass,
 * 名前は、演出のファイル名（PascalCase）と同じになります。
 *
 * ここに登録していない名前を constants/effectRules.ts に書くと、赤線（型のエラー）が出ます。
 */
import type { ComponentType } from 'react';
import ClawScratch from './ClawScratch';
import type { EffectProps } from './effectTypes';
import GlassCrack from './GlassCrack';
import LightningStrike from './LightningStrike';
import ScreenFlash from './ScreenFlash';
import WaterRipple from './WaterRipple';

export const EFFECT_REGISTRY = {
  ScreenFlash,
  LightningStrike,
  ClawScratch,
  GlassCrack,
  WaterRipple,
} satisfies Record<string, ComponentType<EffectProps>>;
// ↑ satisfies … 「どれも EffectProps を受け取る部品になっているか」を TypeScript に確かめさせる

// 登録した名前のどれか、という型（'ScreenFlash' | ...）
export type EffectName = keyof typeof EFFECT_REGISTRY;
