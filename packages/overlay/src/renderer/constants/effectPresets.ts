/**
 * 【このファイルの役割】演出の「プリセット」をまとめる場所
 *
 * プリセットとは、「どの演出を・何回・どのくらいの間で出すか」に名前をつけたものです。
 * 対応表（constants/effectRules.ts）には、ここで決めたプリセットの名前だけを書きます。
 *   effects: ['TRIPLE_FLASH']
 *
 * 演出の出し方は、すべてここで管理します。
 * 対応表に演出の名前や回数を直接書くことはできません（書くと赤線が出ます）。
 *
 * プリセットに書く項目（3つとも必ず書く）：
 *   - name       … 演出の名前（effects/effectRegistry.ts に登録したもの）
 *   - times      … 何回くり返すか（1 〜 effectLayerConfig.ts の MAX_REPEAT_TIMES）
 *   - intervalMs … 1回ごとの間（ミリ秒）。1回だけのときも書く（使われない）
 *
 * 新しいプリセットを足すときは、EFFECT_PRESETS に1つ足してください。
 * 名前は UPPER_SNAKE_CASE にします（例：DOUBLE_COLOR_PULSE）。
 * 数値は直接書かず、演出ごとの設定ファイル（flashConfig.ts など）から読み込みます。
 */
import type { EffectName } from '../effects/effectRegistry';
import { CLAW_SCRATCH_REPEAT_INTERVAL_MS } from './clawScratchConfig';
import { FLASH_REPEAT_INTERVAL_MS } from './flashConfig';
import { GLASS_CRACK_REPEAT_INTERVAL_MS } from './glassCrackConfig';
import { LIGHTNING_REPEAT_INTERVAL_MS } from './lightningConfig';
import { WATER_RIPPLE_REPEAT_INTERVAL_MS } from './waterRippleConfig';

// プリセット1つ分の形
export interface EffectPreset {
  name: EffectName; // どの演出か
  times: number; // 何回くり返すか
  intervalMs: number; // 1回ごとの間（ミリ秒）
}

export const EFFECT_PRESETS = {
  // フラッシュを 1 回
  SINGLE_FLASH: {
    name: 'ScreenFlash',
    times: 1,
    intervalMs: FLASH_REPEAT_INTERVAL_MS,
  },
  // フラッシュを 3 回、少しずつずらして重ねる
  TRIPLE_FLASH: {
    name: 'ScreenFlash',
    times: 3,
    intervalMs: FLASH_REPEAT_INTERVAL_MS,
  },
  // 雷を 1 回落とす
  SINGLE_LIGHTNING: {
    name: 'LightningStrike',
    times: 1,
    intervalMs: LIGHTNING_REPEAT_INTERVAL_MS,
  },
  // 爪痕（3本）を 1 回刻む
  SINGLE_CLAW_SCRATCH: {
    name: 'ClawScratch',
    times: 1,
    intervalMs: CLAW_SCRATCH_REPEAT_INTERVAL_MS,
  },
  // 画面をガラスのように 1 回ひび割れさせる
  SINGLE_GLASS_CRACK: {
    name: 'GlassCrack',
    times: 1,
    intervalMs: GLASS_CRACK_REPEAT_INTERVAL_MS,
  },
  // 水滴を 1 回落として、波紋を広げる
  SINGLE_WATER_RIPPLE: {
    name: 'WaterRipple',
    times: 1,
    intervalMs: WATER_RIPPLE_REPEAT_INTERVAL_MS,
  },
} satisfies Record<string, EffectPreset>;
// ↑ satisfies … 「どのプリセットも EffectPreset の形になっているか」を TypeScript に確かめさせる

// 登録したプリセットの名前のどれか、という型（'SINGLE_FLASH' | 'TRIPLE_FLASH' | ...）
export type EffectPresetName = keyof typeof EFFECT_PRESETS;
