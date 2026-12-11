/**
 * 【このファイルの役割】「どの結果のときに、どのプリセットを出すか」の対応表
 *
 * dgit（CLI）から結果が届くたびに、この表を上から全部見ます。
 *   - when が true を返した行の effects に書いたプリセットが、すべて再生されます
 *   - 1つの行に、プリセットをいくつでも並べられます（同時に重なって再生される）
 *   - 1つの結果が、2つ以上の行に当てはまってもかまいません
 *   - 同じ演出が同じタイミングで2つの行に当てはまったときは、回数が多いほうだけを使います（2重にはしない）
 *
 * effects には、constants/effectPresets.ts で決めたプリセットの名前だけを書きます。
 *   effects: ['TRIPLE_FLASH']
 *
 * ▼ 順番に出したいとき（effects の代わりに steps を書く）
 *   steps には「段」を上から順に並べます。1つの段の effects は同時に始まり、
 *   waitMs だけ待ってから次の段が始まります（最後の段には waitMs を書かなくてよい）。
 *     steps: [
 *       { effects: ['SINGLE_FOCUS_LINES'], waitMs: FOCUS_LINES_DURATION_MS }, // 1. 集中線
 *       { effects: ['SINGLE_SHAKE'], waitMs: SHAKE_DURATION_MS },            // 2. 画面揺れ
 *       { effects: ['SINGLE_SHATTER', 'TRIPLE_FLASH'] },                     // 3. ガラス割れ＋フラッシュ
 *     ]
 *   waitMs には数字を直接書かず、前の段の演出の長さ（各演出の config の ◯◯_DURATION_MS）を使います。
 *   演出の長さを config で変えても、うしろの段が自動でついてきます。
 *   effects と steps は、1つの行にどちらか片方だけ書きます（両方書くと赤線が出ます）。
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

// 順番に出すときの「段」1つ分
export interface EffectStep {
  // この段で同時に出すプリセットの名前（いくつでも書ける）
  effects: EffectPresetName[];
  // この段が始まってから、次の段が始まるまで待つ時間（ミリ秒）。書かなければ 0（次の段もすぐ始まる）
  waitMs?: number;
}

// 1行に共通の項目
interface EffectRuleBase {
  // この行の説明（人が読むためのメモ）
  description: string;
  // 届いた結果を見て、この行の演出を出すなら true を返す
  when: (event: GitCommandEvent) => boolean;
}

// 1行分の形：effects（全部同時）か steps（順番に）の、どちらか片方を書く
export type EffectRule = EffectRuleBase &
  (
    | { effects: EffectPresetName[]; steps?: never } // 出すプリセットの名前（全部同時に始まる）
    | { steps: EffectStep[]; effects?: never } // 段ごとに、上から順番に出す
  );

export const EFFECT_RULES: EffectRule[] = [
  {
    description: '試し用：checkout の合図で水の波紋を広げる',
    when: (event) => event.subcommand === 'checkout',
    effects: ['SINGLE_WATER_RIPPLE'],
  },

  {
    description: '試し用：add の合図で画面をひび割れさせる',
    when: (event) => event.subcommand === 'add',
    effects: ['SINGLE_GLASS_CRACK'],
  },

  {
    description: '試し用：pull の合図で爪痕を刻む',
    when: (event) => event.subcommand === 'pull',
    effects: ['SINGLE_CLAW_SCRATCH'],
  },

  {
    description: '試し用：status の合図で雷を落とす',
    when: (event) => event.subcommand === 'status',
    effects: ['SINGLE_LIGHTNING'],
  },

  {
    // 前は SINGLE_LIGHT_RAYS（光の筋）を出していた
    description: '試し用：switch が成功したら、切り替えたブランチ名をやかましく出す',
    when: (event) => event.subcommand === 'switch' && event.success,
    effects: ['SINGLE_BRANCH_SWITCH'],
  },

  {
    description: '試し用：init の合図で虹色の流れ星を流す',
    when: (event) => event.subcommand === 'init',
    effects: ['SINGLE_METEORS'],
  },

  {
    description: '試し用：merge の合図で魔法陣に光を落とす',
    when: (event) => event.subcommand === 'merge',
    effects: ['SINGLE_MAGIC_CIRCLE'],
  },

  {
    description: 'push が成功したとき',
    when: (event) => event.subcommand === 'push' && event.success,
    // 「PUSH!!」の文字だけを出す（回りながら落ちてきて、ドーンと着地する）
    effects: ['SINGLE_PUSH_LOGO'],
    // 着地した瞬間にフラッシュも出したいときは、effects の代わりにこう書く
    // steps: [
    //   { effects: ['SINGLE_PUSH_LOGO'], waitMs: PUSH_LOGO_LAND_MS }, // 1. PUSH!! が落ちてくる
    //   { effects: ['SINGLE_FLASH'] }, // 2. 着地した瞬間に光る
    // ],
  },

  {
    description: 'commit が成功したとき',
    when: (event) => event.subcommand === 'commit' && event.success,
    // コミットメッセージを電光掲示板で流す
    effects: ['SINGLE_LED_TICKER'],
    // 全部同時に出す例（集中線とフラッシュ3回が、同じタイミングで始まる）
    // effects: ['SINGLE_FOCUS_LINES', 'TRIPLE_FLASH'],
  },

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
