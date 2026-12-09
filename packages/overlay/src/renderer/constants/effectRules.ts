/**
 * 【このファイルの役割】「どの結果のときに、どのプリセットを出すか」の対応表
 *
 * dgit（CLI）から結果が届くたびに、この表を上から全部見ます。
 *   - when が true を返した行の effects に書いたプリセットが、すべて再生されます
 *   - 1つの行に、プリセットをいくつでも並べられます（同時に重なって再生される）
 *   - 1つの結果が、2つ以上の行に当てはまってもかまいません
 *   - 同じ演出が2つの行に当てはまったときは、回数が多いほうだけを使います（2重にはしない）
 *
 * effects には、constants/effectPresets.ts で決めたプリセットの名前だけを書きます。
 *   effects: ['TRIPLE_FLASH']
 * 演出の名前（'ScreenFlash'）や回数をここに直接書くことはできません。
 * 回数や間を変えたいときは effectPresets.ts を、いつ出すかを変えたいときはこのファイルを直します。
 *
 * when の中で使える値（くわしくは packages/shared/types.ts の GitCommandEvent）
 *   - event.subcommand       … 'add' / 'commit' / 'push' / 'pr' など、何をしたか
 *   - event.success          … git が成功したか（終了コードが 0 なら true）
 *   - event.hasCreatedCommit … commit で本当にコミットができたか（commit 以外では undefined）
 *   - event.stats            … 追加・削除した行数、変更したファイル数など
 */
import type { GitCommandEvent } from '@dgit/shared';
import type { EffectPresetName } from './effectPresets';

export interface EffectRule {
  // この行の説明（人が読むためのメモ）
  description: string;
  // 届いた結果を見て、この行の演出を出すなら true を返す
  when: (event: GitCommandEvent) => boolean;
  // 出すプリセットの名前（いくつでも書ける）
  effects: EffectPresetName[];
}

export const EFFECT_RULES: EffectRule[] = [
  {
    description: 'push が成功したとき',
    when: (event) => event.subcommand === 'push' && event.success,
    // ScreenShake のテスト用の仮の割り当て。集中線に戻すときは ['SINGLE_FOCUS_LINES'] にする
    effects: ['SINGLE_SHAKE'],
  },

  // {
  //   description: 'commit が成功したとき',
  //   when: (event) => event.subcommand === 'commit' && event.success,
  //   effects: ['SINGLE_FLASH'],
  // },

  // {
  //   description: 'add が成功したとき',
  //   when: (event) => event.subcommand === 'add' && event.success,
  //   effects: ['SINGLE_FLASH'],
  // },

  // {
  //   description: 'init が成功したとき',
  //   when: (event) => event.subcommand === 'init' && event.success,
  //   effects: ['SINGLE_FLASH'],
  // },

  // {
  //   description: 'pull が成功したとき',
  //   when: (event) => event.subcommand === 'pull' && event.success,
  //   effects: ['SINGLE_FLASH'],
  // },

  // {
  //   description: 'merge が成功したとき',
  //   when: (event) => event.subcommand === 'merge' && event.success,
  //   effects: ['SINGLE_FLASH'],
  // },

  // {
  //   description: 'checkout が成功したとき',
  //   when: (event) => event.subcommand === 'checkout' && event.success,
  //   effects: ['SINGLE_FLASH'],
  // },

  // {
  //   description: 'switch が成功したとき',
  //   when: (event) => event.subcommand === 'switch' && event.success,
  //   effects: ['SINGLE_FLASH'],
  // },

  // {
  //   description: 'status が成功したとき',
  //   when: (event) => event.subcommand === 'status' && event.success,
  //   effects: ['SINGLE_FLASH'],
  // },

  // ▼ 1つの結果で、ちがう演出を同時に重ねる例
  //   （DOUBLE_CONFETTI は例なので、実際にはまだない。effectPresets.ts に足すと使える）
  // {
  //   description: 'push が成功したら、フラッシュ3回と紙ふぶき2回を同時に出す',
  //   when: (event) => event.subcommand === 'push' && event.success,
  //   effects: ['TRIPLE_FLASH', 'DOUBLE_CONFETTI'],
  // },
];
