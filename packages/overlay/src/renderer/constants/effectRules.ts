/**
 * 【このファイルの役割】「どの結果のときに、どの演出を、何回出すか」の対応表
 *
 * dgit（CLI）から結果が届くたびに、この表を上から全部見ます。
 *   - when が true を返した行の effects に書いた演出が、すべて再生されます
 *   - 1つの行に、演出をいくつでも並べられます（同時に重なって再生される）
 *   - 1つの結果が、2つ以上の行に当てはまってもかまいません
 *   - 同じ演出が2つの行に当てはまったときは、回数が多いほうだけを使います（2重にはしない）
 *
 * effects の書き方は2通りあり、まぜて書けます。
 *   - 'ScreenFlash'                       … 1回だけ再生
 *   - { name: 'ScreenFlash', times: 3 }   … 3回くり返す（intervalMs で間も決められる）
 *   - TRIPLE_FLASH                        … constants/effectPresets.ts で名前をつけた組み合わせ
 *
 * 光るタイミングや回数を変えたい・演出を足したいときは、基本的にこのファイルだけ直します。
 *
 * when の中で使える値（くわしくは packages/shared/types.ts の GitCommandEvent）
 *   - event.subcommand       … 'add' / 'commit' / 'push' / 'pr' など、何をしたか
 *   - event.success          … git が成功したか（終了コードが 0 なら true）
 *   - event.hasCreatedCommit … commit で本当にコミットができたか（commit 以外では undefined）
 *   - event.stats            … 追加・削除した行数、変更したファイル数など
 */
import type { GitCommandEvent } from '@dgit/shared';
import type { EffectName } from '../effects/effectRegistry';

// 回数つきの書き方
export interface EffectPlan {
  name: EffectName; // 演出の名前
  times?: number; // 何回くり返すか（書かなければ 1 回）
  intervalMs?: number; // 1回ごとの間（ミリ秒）。書かなければ初期値
}

// effects に書けるもの：名前だけ（1回）か、回数つき
export type EffectEntry = EffectName | EffectPlan;

export interface EffectRule {
  // この行の説明（人が読むためのメモ）
  description: string;
  // 届いた結果を見て、この行の演出を出すなら true を返す
  when: (event: GitCommandEvent) => boolean;
  // 出す演出（いくつでも書ける）
  effects: EffectEntry[];
}

export const EFFECT_RULES: EffectRule[] = [
  {
    description: 'push が成功したとき',
    when: (event) => event.subcommand === 'push' && event.success,
    effects: [
      { name: 'ScreenFlash', times: 3 }, // flash を n 回
      //  { name: 'RainbowGrass', times: 2 },   // ほかの演出を m 回
    ],
  },

  // ▼ push で 3 回フラッシュさせたいときは、上の effects をこう変える
  //   effects: [TRIPLE_FLASH],                          … プリセットを使う（上で import が必要）
  //   effects: [{ name: 'ScreenFlash', times: 3 }],     … その場で回数を書く

  // ▼ commit でも光らせたいときは、下のコメントを外す
  // {
  //   description: 'commit で本当にコミットができたとき（--dry-run などでは出ない）',
  //   when: (event) =>
  //     event.subcommand === 'commit' && event.success && event.hasCreatedCommit === true,
  //   effects: ['ScreenFlash'],
  // },

  // ▼ 1つの結果で、ちがう演出を同時に重ねる例（Confetti は例なので、実際にはまだない）
  // {
  //   description: 'push が成功したら、フラッシュ3回と紙ふぶきを同時に出す',
  //   when: (event) => event.subcommand === 'push' && event.success,
  //   effects: [TRIPLE_FLASH, 'Confetti'],
  // },
];
