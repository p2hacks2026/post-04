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
import { SIDE_CANNON_REPEAT_INTERVAL_MS } from '../effects/SideCannon/sideCannonConfig';
import { FLAME_BURST_REPEAT_INTERVAL_MS } from '../effects/FlameBurst/flameBurstConfig';
import { NEON_RING_REPEAT_INTERVAL_MS } from '../effects/NeonRing/neonRingConfig';
import { FLASH_REPEAT_INTERVAL_MS } from '../effects/ScreenFlash/flashConfig';
import { SHATTER_REPEAT_INTERVAL_MS } from '../effects/GlassShatter/shatterConfig';
import { FOCUS_LINES_REPEAT_INTERVAL_MS } from '../effects/FocusLines/focusLinesConfig';
import { SHAKE_REPEAT_INTERVAL_MS } from '../effects/ScreenShake/shakeConfig';
import { BLACKOUT_REPEAT_INTERVAL_MS } from '../effects/Blackout/blackoutConfig';
import { CRT_REPEAT_INTERVAL_MS } from '../effects/CrtOff/crtOffConfig';
import { CRT_POP_REPEAT_INTERVAL_MS } from '../effects/CrtOffPop/crtOffPopConfig';
import { LED_REPEAT_INTERVAL_MS } from '../effects/LedTicker/ledTickerConfig';
import { PUSH_LOGO_REPEAT_INTERVAL_MS } from '../effects/PushLogo/pushLogoConfig';
import { PUSH_CUT_IN_DURATION_MS } from '../effects/PushCutIn/pushCutInConfig';
import { BRANCH_SWITCH_REPEAT_INTERVAL_MS } from '../effects/BranchSwitch/branchSwitchConfig';
import { LIGHTNING_REPEAT_INTERVAL_MS } from '../effects/LightningStrike/lightningConfig';
import { CLAW_SCRATCH_REPEAT_INTERVAL_MS } from '../effects/ClawScratch/clawScratchConfig';
import { GLASS_CRACK_REPEAT_INTERVAL_MS } from '../effects/GlassCrack/glassCrackConfig';
import { WATER_RIPPLE_REPEAT_INTERVAL_MS } from '../effects/WaterRipple/waterRippleConfig';
import { LIGHT_RAYS_REPEAT_INTERVAL_MS } from '../effects/LightRays/lightRaysConfig';
import { LIGHT_RAYS_STAIRS_REPEAT_INTERVAL_MS } from '../effects/LightRaysStairs/lightRaysStairsConfig';
import { METEORS_REPEAT_INTERVAL_MS } from '../effects/Meteors/meteorsConfig';
import { STARRY_METEORS_REPEAT_INTERVAL_MS } from '../effects/StarryMeteors/starryMeteorsConfig';
import { GLITCH_NOISE_REPEAT_INTERVAL_MS } from '../effects/GlitchNoise/glitchNoiseConfig';
import { EDGE_GLOW_REPEAT_INTERVAL_MS } from '../effects/EdgeGlow/edgeGlowConfig';
import { EDGE_FLOW_REPEAT_INTERVAL_MS } from '../effects/EdgeFlow/edgeFlowConfig';
import { MOVING_SPOTLIGHT_REPEAT_INTERVAL_MS } from '../effects/MovingSpotlight/movingSpotlightConfig';
import { FLOOR_LIGHTS_REPEAT_INTERVAL_MS } from '../effects/FloorLights/floorLightsConfig';
import { MAGIC_CIRCLE_REPEAT_INTERVAL_MS } from '../effects/MagicCircle/magicCircleConfig';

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
  // サイドキャノンを 1 回
  SINGLE_SIDE_CANNON: {
    name: 'SideCannon',
    times: 1,
    intervalMs: SIDE_CANNON_REPEAT_INTERVAL_MS,
  },
  // 炎の演出を1回再生する
  SINGLE_FLAME_BURST: {
    name: 'FlameBurst',
    times: 1,
    intervalMs: FLAME_BURST_REPEAT_INTERVAL_MS,
  },
  // ネオンリング演出を1回再生する
  SINGLE_NEON_RING: {
    name: 'NeonRing',
    times: 1,
    intervalMs: NEON_RING_REPEAT_INTERVAL_MS,
  },
  // ガラスが 1 回割れる
  SINGLE_SHATTER: {
    name: 'GlassShatter',
    times: 1,
    intervalMs: SHATTER_REPEAT_INTERVAL_MS,
  },
  // 集中線を 1 回
  SINGLE_FOCUS_LINES: {
    name: 'FocusLines',
    times: 1,
    intervalMs: FOCUS_LINES_REPEAT_INTERVAL_MS,
  },
  // 画面を 1 回揺らす
  SINGLE_SHAKE: {
    name: 'ScreenShake',
    times: 1,
    intervalMs: SHAKE_REPEAT_INTERVAL_MS,
  },
  // 画面を 1 回暗転させる
  SINGLE_BLACKOUT: {
    name: 'Blackout',
    times: 1,
    intervalMs: BLACKOUT_REPEAT_INTERVAL_MS,
  },
  // ブラウン管テレビが消えるように 1 回暗転させる
  SINGLE_CRT_OFF: {
    name: 'CrtOff',
    times: 1,
    intervalMs: CRT_REPEAT_INTERVAL_MS,
  },
  // ブラウン管テレビが一瞬で消えて、最後に光が「ぷっちゅん」と弾ける暗転を 1 回出す
  SINGLE_CRT_OFF_POP: {
    name: 'CrtOffPop',
    times: 1,
    intervalMs: CRT_POP_REPEAT_INTERVAL_MS,
  },
  // 電光掲示板にコミットメッセージを 1 回流す
  SINGLE_LED_TICKER: {
    name: 'LedTicker',
    times: 1,
    intervalMs: LED_REPEAT_INTERVAL_MS,
  },
  // やかましい「PUSH!!」を 1 回出す
  SINGLE_PUSH_LOGO: {
    name: 'PushLogo',
    times: 1,
    intervalMs: PUSH_LOGO_REPEAT_INTERVAL_MS,
  },
  SINGLE_PUSH_CUT_IN: {
    name: 'PushCutIn',
    times: 1,
    intervalMs: PUSH_CUT_IN_DURATION_MS,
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
  // 画面をガラスのように 1 回ひび割れさせる（GlassShatter とは別の、ひびだけが入る演出）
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
  // 光の筋を 1 回差し込ませる（背景は透明なので、ほかの演出と重ねやすい）
  SINGLE_LIGHT_RAYS: {
    name: 'LightRays',
    times: 1,
    intervalMs: LIGHT_RAYS_REPEAT_INTERVAL_MS,
  },
  // 光の筋の中に、光へ続く階段と雲を 1 回出す（まわりは透明なので、下の画面が見える）
  SINGLE_LIGHT_RAYS_STAIRS: {
    name: 'LightRaysStairs',
    times: 1,
    intervalMs: LIGHT_RAYS_STAIRS_REPEAT_INTERVAL_MS,
  },
  // 虹色の尾の流れ星を 1 回流す（背景は透明なので、ほかの演出と重ねやすい）
  SINGLE_METEORS: {
    name: 'Meteors',
    times: 1,
    intervalMs: METEORS_REPEAT_INTERVAL_MS,
  },
  // 瞬く星空に白い流れ星をたくさん流す（背景は透明なので、ほかの演出と重ねやすい）
  SINGLE_STARRY_METEORS: {
    name: 'StarryMeteors',
    times: 1,
    intervalMs: STARRY_METEORS_REPEAT_INTERVAL_MS,
  },
  // グリッチ・ノイズ演出を1回再生するプリセット
  SINGLE_GLITCH_NOISE: {
    name: 'GlitchNoise',
    times: 1,
    intervalMs: GLITCH_NOISE_REPEAT_INTERVAL_MS,
  },
  // 四辺発光エフェクトを1回再生するプリセット
  SINGLE_EDGE_GLOW: {
    name: 'EdgeGlow',
    times: 1,
    intervalMs: EDGE_GLOW_REPEAT_INTERVAL_MS,
  },
  // 外枠を流れる光の演出を1回再生するプリセット
  SINGLE_EDGE_FLOW: {
    name: 'EdgeFlow',
    times: 1,
    intervalMs: EDGE_FLOW_REPEAT_INTERVAL_MS,
  },
  // ムービングライトを1回再生するプリセット
  SINGLE_MOVING_SPOTLIGHT: {
    name: 'MovingSpotlight',
    times: 1,
    intervalMs: MOVING_SPOTLIGHT_REPEAT_INTERVAL_MS,
  },
  SINGLE_FLOOR_LIGHTS: {
    name: 'FloorLights',
    times: 1,
    intervalMs: FLOOR_LIGHTS_REPEAT_INTERVAL_MS,
  },
  // 切り替えたブランチ名を、格闘ゲームの試合開始のように 1 回出す
  SINGLE_BRANCH_SWITCH: {
    name: 'BranchSwitch',
    times: 1,
    intervalMs: BRANCH_SWITCH_REPEAT_INTERVAL_MS,
  },
  // 魔法陣が現れて、右上から光が降りて爆発する演出を 1 回
  SINGLE_MAGIC_CIRCLE: {
    name: 'MagicCircle',
    times: 1,
    intervalMs: MAGIC_CIRCLE_REPEAT_INTERVAL_MS,
  },
} satisfies Record<string, EffectPreset>;
// ↑ satisfies … 「どのプリセットも EffectPreset の形になっているか」を TypeScript に確かめさせる

// 登録したプリセットの名前のどれか、という型（'SINGLE_FLASH' | 'TRIPLE_FLASH' | ...）
export type EffectPresetName = keyof typeof EFFECT_PRESETS;
