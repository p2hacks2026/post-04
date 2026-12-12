/**
 * effects は同時再生、steps は開始時刻をずらして再生する。
 * sequence は各グループの演出がすべて終わってから次へ進む。
 * randomDraw はその段が始まるときに指定数の演出を抽選する。
 * variants はコマンドの結果を受け取るたびに、候補のうち1つを選ぶ。
 */
import type { GitCommandEvent } from '@dgit/shared';
import type { EffectPresetName } from './effectPresets';

export interface EffectStep {
  effects: EffectPresetName[];
  waitMs?: number;
}

export type EffectGroup =
  { effects: EffectPresetName[]; steps?: never } | { steps: EffectStep[]; effects?: never };

interface EffectRuleBase {
  description: string;
  when: (event: GitCommandEvent) => boolean;
  randomEffectCount?: number;
}

export type EffectSequenceStage = EffectGroup | { randomDraw: number };

type EffectPlayback = EffectGroup | { sequence: EffectSequenceStage[] };

export type EffectRule = EffectRuleBase &
  (EffectPlayback | { variants: [EffectPlayback, ...EffectPlayback[]] });

export const EFFECT_RULES: EffectRule[] = [
  {
    description: '初期化で波紋と光の階段を重ねる',
    when: (event) => event.subcommand === 'init' && event.success,
    effects: ['SINGLE_WATER_RIPPLE', 'SINGLE_LIGHT_RAYS_STAIRS'],
  },
  {
    description: '状態確認で四辺の発光と星空を重ねる',
    when: (event) => event.subcommand === 'status' && event.success,
    effects: ['SINGLE_EDGE_GLOW', 'SINGLE_STARRY_METEORS'],
    randomEffectCount: 1,
  },
  {
    description: 'ステージングで外枠の光または雷からグリッチノイズへの演出を出す',
    when: (event) => event.subcommand === 'add' && event.success,
    randomEffectCount: 1,
    variants: [
      { effects: ['SINGLE_EDGE_FLOW'] },
      { sequence: [{ effects: ['SINGLE_LIGHTNING'] }, { effects: ['SINGLE_GLITCH_NOISE'] }] },
    ],
  },
  {
    description: 'チェックアウトでブラウン管の電源オフのあとに1種類を抽選する',
    when: (event) => event.subcommand === 'checkout' && event.success,
    sequence: [{ effects: ['SINGLE_CRT_OFF'] }, { randomDraw: 1 }],
  },
  {
    description: 'ブランチ切り替え演出とスポットライトのあとに1種類を抽選する',
    when: (event) => event.subcommand === 'switch' && event.success,
    sequence: [{ effects: ['SINGLE_BRANCH_SWITCH', 'SINGLE_MOVING_SPOTLIGHT'] }, { randomDraw: 1 }],
  },
  {
    description: 'プルで流れ星、光の階段、スポットライトから選ぶ',
    when: (event) => event.subcommand === 'pull' && event.success,
    randomEffectCount: 1,
    variants: [
      { effects: ['SINGLE_METEORS'] },
      { effects: ['SINGLE_METEORS', 'SINGLE_EDGE_GLOW'] },
      { effects: ['SINGLE_LIGHT_RAYS_STAIRS'] },
      { effects: ['SINGLE_MOVING_SPOTLIGHT'] },
    ],
  },
  {
    description: 'プッシュの成功時にロゴと四辺の発光からカットインへつなぐ',
    when: (event) => event.subcommand === 'push' && event.success,
    sequence: [
      { effects: ['SINGLE_PUSH_LOGO', 'SINGLE_EDGE_GLOW'] },
      { effects: ['SINGLE_PUSH_CUT_IN'] },
    ],
  },
  {
    description: 'マージで魔法陣と流れ星から光の階段へつなぐ',
    when: (event) => event.subcommand === 'merge' && event.success,
    randomEffectCount: 1,
    sequence: [
      { effects: ['SINGLE_MAGIC_CIRCLE', 'SINGLE_METEORS'] },
      { effects: ['SINGLE_LIGHT_RAYS_STAIRS'] },
    ],
  },
  {
    description: 'PR 作成の成功時に紙吹雪と2種類の光を重ねる',
    when: (event) => event.subcommand === 'pr' && event.success,
    effects: ['SINGLE_SIDE_CANNON', 'SINGLE_MOVING_SPOTLIGHT', 'SINGLE_LIGHT_RAYS'],
  },
  {
    description: 'コミットの成功時に電光掲示板を出す',
    when: (event) => event.subcommand === 'commit' && event.success,
    effects: ['SINGLE_LED_TICKER'],
  },
  {
    description: 'その他のコマンドでは3種類の演出をランダムに重ねる',
    when: (event) => event.subcommand === 'other' && event.success,
    effects: [],
    randomEffectCount: 3,
  },
];
