# overlay（画面演出アプリ）

`dgit` で `push` などをしたときに、パソコンの画面の上に演出（エフェクト）を出すアプリです。
Electron + React + TypeScript で作っています。

- 画面全体に **透明なウィンドウ** をかぶせて、その上に演出を出します
- 透明なので、ふだんは何も見えません
- クリックは下のアプリにそのまま届くので、作業のじゃまになりません
- コマンドごとに [画面演出と効果音](#2-5-どんなときに何が起きる) を再生します
- Arduino を接続すると、コミット後にボタンが点滅し、押すとそのリポジトリで `dgit push` を実行します

## もくじ

1. [はじめに知っておくこと（用語）](#1-はじめに知っておくこと用語)
2. [動かしてみる](#2-動かしてみる)
3. [全体のしくみ](#3-全体のしくみ)
4. [フォルダとファイルの役割](#4-フォルダとファイルの役割)
5. [演出のしくみ（対応表・回数・重ねがけ）](#5-演出のしくみ対応表回数重ねがけ)
6. [新しい演出を作る（手順とお手本）](#6-新しい演出を作る手順とお手本)
7. [調整できる値の一覧](#7-調整できる値の一覧)
8. [コマンド一覧](#8-コマンド一覧)
9. [困ったとき](#9-困ったとき)
10. [参考リンク](#10-参考リンク)

---

## 1. はじめに知っておくこと（用語）

このREADMEに出てくる言葉です。わからなくなったら、ここに戻ってきてください。

| 言葉                       | 意味                                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| **Electron**               | Web の技術（HTML・CSS・JavaScript）で、パソコン用のアプリを作る仕組み                           |
| **React**                  | 画面を「部品」に分けて作るためのライブラリ                                                      |
| **TypeScript**             | JavaScript に「型」を足した言語。まちがいを実行前に赤線で教えてくれる                           |
| **main（メインプロセス）** | アプリのパソコン側。ウィンドウを作ったり、通信したりする。`src/main/`                           |
| **renderer（画面側）**     | アプリの画面側。React で作る。`src/renderer/`                                                   |
| **preload**                | main と画面をつなぐ「窓口」。安全のため、画面は main の機能を直接さわれない                     |
| **IPC**                    | main と画面の間でメッセージを送る仕組み                                                         |
| **WebSocket**              | アプリ同士でメッセージを送り合う仕組み。dgit → overlay の連絡に使う                             |
| **シリアル通信**           | USB 接続した Arduino と短い文字列を送り合う仕組み。overlay の main が担当する                   |
| **コンポーネント（部品）** | React の画面の部品。名前は PascalCase（例：`ScreenFlash`）                                      |
| **フック（hook）**         | React の部品で使い回せる処理。名前は `use` で始める（例：`useEffectPlays`）                     |
| **props**                  | 部品に外から渡す値（例：`onFinish`）                                                            |
| **dgit**                   | `git` の代わりに使うコマンド。git を実行したあと、結果を overlay に送ってくる（`packages/cli`） |
| **演出（effect）**         | 画面に出すエフェクト。このアプリでは `effects/` に1つずつファイルで作る                         |

---

## 2. 動かしてみる

コマンドは、すべて `post-04/`（いちばん上のフォルダ）で実行します。

### 2-1. 必要なものを入れる（最初の1回だけ）

```bash
npm install
```

`serialport` も overlay の依存パッケージとして入ります。物理ボタンを使う場合は、`hardware/push-button/pushButton.ino` を Arduino に書き込んで USB で接続してください。Arduino IDE のシリアルモニターは、overlay と同じポートを使うため閉じます。

### 2-2. overlay を起動する

```bash
npm run dev:overlay
```

このコマンドの前処理で shared と CLI をビルドし、必要なら Electron 本体を取得します。Arduino を使わない場合は、上のコマンドだけで画面演出を試せます。

**物理ボタンを使う場合**は、USB ポートの名前を `DGIT_SERIAL_PORT` に指定します。接続先を探すには、リポジトリのルートで次を実行してください。

```bash
node -e "require('serialport').SerialPort.list().then(ports => console.log(ports.filter(port => port.vendorId).map(port => ({ path: port.path, vendorId: port.vendorId, productId: port.productId }))))"
```

表示された Arduino の `path` を使います。ポート名は環境によって異なります。
候補が表示されない場合は `node -e "require('serialport').SerialPort.list().then(console.log)"` ですべてのポートを確認してください。

| OS・シェル                 | 起動例                                                                                                   |
| -------------------------- | -------------------------------------------------------------------------------------------------------- |
| Linux / macOS              | `DGIT_SERIAL_PORT=/dev/ttyACM0 npm run dev:overlay`（macOS では `/dev/cu.usbmodem...` などに読み替える） |
| Windows PowerShell         | `$env:DGIT_SERIAL_PORT = 'COM3'; npm run dev:overlay`                                                    |
| Windows コマンドプロンプト | `set "DGIT_SERIAL_PORT=COM3" && npm run dev:overlay`                                                     |

シリアル接続に成功すると `[serialBridge] <ポート名> に接続しました` と表示されます。`DGIT_SERIAL_PORT` を指定しない場合はシリアル通信を始めず、画面演出は引き続き利用できます。

ターミナルに次の1行が出たら、準備完了です。dgit からの合図を待っている状態です。

```
[effectServer] ws://127.0.0.1:17394 で待っています
```

画面には何も見えませんが、正常です（透明なウィンドウなので）。

### 2-3. 演出を出してみる

overlay を起動したまま、**別のターミナル**を開いて、次のどちらかをします。

**A. dgit で本当に push する**

```bash
dgit push origin ブランチ名
```

dgit の準備のしかたは `packages/cli/README.md` を見てください。

**B. dgit なしで、push の合図だけ送る（演出の確認はこちらが便利）**

```bash
node -e "const WebSocket = require('ws'); const socket = new WebSocket('ws://127.0.0.1:17394'); socket.on('open', () => { socket.send(JSON.stringify({ subcommand: 'push', success: true, stats: { linesAdded: 0, linesDeleted: 0, filesChanged: 0 } })); socket.close(); });"
```

これは、dgit が push したときに送るのと同じ形のデータです。画面が白く光れば成功です。
`'push'` を `'add'` に変えて送ると、光らないことも確かめられます。

### 2-4. 止める

overlay を起動したターミナルで `Ctrl + C` を押します。

### 2-5. どんなときに何が起きる？

`、` で区切った候補から、コマンドの結果を受け取るたびに1つをランダムで選びます。`＋` は同時再生、`⇒` は順次再生です。同時に始まった演出がすべて終了すると、同じ候補内の次のグループに進みます。

| コマンド   | 再生条件 | 演出                                                                     | 同時に追加    |
| ---------- | -------- | ------------------------------------------------------------------------ | ------------- |
| `init`     | 成功時   | `WaterRipple` ＋ `LightRaysStairs`                                       | —             |
| `status`   | 成功時   | `EdgeGlow` ＋ `StarryMeteors`                                            | ランダム1種類 |
| `add`      | 成功時   | `EdgeFlow`、`LightningStrike` ⇒ `GlitchNoise`                            | ランダム1種類 |
| `checkout` | 成功時   | `CrtOff` ⇒ ランダム1種類                                                 | —             |
| `switch`   | 成功時   | `BranchSwitch` ＋ `MovingSpotlight` ⇒ ランダム1種類                      | —             |
| `pull`     | 成功時   | `Meteors`、`Meteors` ＋ `EdgeGlow`、`LightRaysStairs`、`MovingSpotlight` | ランダム1種類 |
| `push`     | 成功時   | `PushLogo` ＋ `EdgeGlow` ⇒ `PushCutIn`                                   | —             |
| `merge`    | 成功時   | `MagicCircle` ＋ `Meteors` ⇒ `LightRaysStairs`                           | ランダム1種類 |
| `pr`       | 成功時   | `SideCannon` ＋ `MovingSpotlight` ＋ `LightRays`                         | —             |
| `commit`   | 成功時   | `LedTicker`                                                              | —             |
| `other`    | 成功時   | 異なる3種類をランダムで同時再生                                          | —             |

ランダム追加は最初のグループと同時に開始します。抽選の対象は `Blackout`、`CrtOff`、`CrtOffPop`、`BranchSwitch`、`PushLogo`、`PushCutIn`、`LedTicker` を除く全演出です。固定の演出と重複しない種類を選びます。

### 2-6. 物理ボタンで push する

1. overlay を `DGIT_SERIAL_PORT` 付きで起動し、シリアル接続のログを確認します。
2. 対象の Git リポジトリで、通常どおり `dgit add` と `dgit commit -m "メッセージ"` を実行します。実際にコミットが作られると、overlay が Arduino に `READY\n` を送り、LED が待機点滅します。`commit --dry-run` や失敗したコミットでは待機しません。
3. 確定ボタンを押すと Arduino が `PUSHED\n` を返し、overlay が **そのコミットを作ったリポジトリ**で `dgit push origin <ブランチ名>` を実行します。`origin` の設定が必要です。
4. push が成功すると、[push の演出](#2-5-どんなときに何が起きる) が順番に再生されます。

待機しているのは最新のコミット1件です。ボタン信号を受けると待機を解除し、連続して送られた信号は無視します。待機中にブランチや `HEAD` が変わった場合も push を中止します。overlay を終了すると待機情報は消えます。Arduino の待機ボタンだけを手で押しても、overlay に対象がなければ push は始まりません。

---

## 3. 全体のしくみ

### 3-1. 合図が届いてから光るまで

```
 dgit push
   │ git を実行して、結果を JSON で送る
   │ WebSocket（ws://127.0.0.1:17394）
   ▼
【main（パソコン側）】
   services/effectServer.ts ……… 結果を受け取って、画面へ渡す
   │ IPC
   ▼
【preload（窓口）】
   preload.ts ………………………… window.overlayApi.onGitCommand を画面に用意する
   │
   ▼
【renderer（画面側）】
   ① hooks/useGitCommandEvent.ts … 結果を受け取る（受け取り係）
   ② constants/effectRules.ts …… どのプリセットを出すかを決める（対応表）
      constants/effectPresets.ts … プリセット＝どの演出を何回出すか
   ③ hooks/useEffectPlays.ts ……… 「再生中の一覧」に演出を足す（振り分け係）
   ④ effects/EffectLayer.tsx ……… 一覧の演出を重ねて表示する（重ねる係）
   ⑤ effects/ScreenFlash.tsx ……… 1回分の演出が再生される ✨
```

物理ボタンを使う場合は、コミットイベントも main が受け取ります。

```text
dgit commit 成功 → effectServer.ts が対象を保存 → serialBridge.ts が READY を送信
Arduino の確定ボタン → PUSHED を受信 → ブランチと HEAD を確認
→ dgitRunner.ts が dgit push を起動 → 成功した push イベントで画面演出
```

**演出を作る・調整するときに触るのは、画面側（renderer）だけです。** main・preload・dgit は触りません。

### 3-2. dgit から届くデータの形

型は `packages/shared/types.ts` の `GitCommandEvent` です。

```json
{
  "subcommand": "commit",
  "success": true,
  "hasCreatedCommit": true,
  "repositoryPath": "/home/user/project",
  "commitHash": "a45049f7791dd645e23bd3574d9f31719b70310d",
  "stats": { "linesAdded": 12, "linesDeleted": 3, "filesChanged": 2, "branchName": "feat-example" }
}
```

| 項目               | 意味                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| `subcommand`       | 何をしたか（`add` / `commit` / `push` / `pull` / `pr` など）                   |
| `success`          | git が成功したか（終了コードが 0 なら `true`）                                 |
| `hasCreatedCommit` | commit で本当にコミットができたか（commit のときだけ。`--dry-run` は `false`） |
| `repositoryPath`   | コミットしたリポジトリのルート。物理ボタンの push 対象を決める                 |
| `commitHash`       | 作成したコミットのハッシュ。ボタン押下時に HEAD と比べる                       |
| `stats`            | 追加・削除した行数、変更したファイル数、ブランチ名など                         |

dgit は add・commit・status など、**どのコマンドでも**結果を送ってきます。
どれで演出を出すかは、画面側の **対応表**（[5章](#5-演出のしくみ対応表回数重ねがけ)）で決めます。

---

## 4. フォルダとファイルの役割

```
packages/overlay/
├── package.json             使うライブラリとコマンドの一覧
├── tsconfig.json            TypeScript の設定
├── electron.vite.config.ts  ビルドの設定（main・preload・画面の場所）
└── src/
    ├── main/                ── パソコン側（ふだんは触らない）──
    │   ├── index.ts         アプリの入り口（起動と終了）
    │   ├── window.ts        透明ウィンドウを作る / 画面へメッセージを送る
    │   ├── preload.ts       画面に渡す機能の窓口（window.overlayApi）
    │   ├── ipc/
    │   │   ├── index.ts     画面から頼まれたときの処理を登録する場所
    │   │   └── channels.ts  IPC のメッセージの名前（定数）
    │   ├── constants/
    │   │   ├── effectServerConfig.ts  WebSocket の待ち受け場所（ポート番号）
    │   │   └── serialConfig.ts        Arduino のポートと通信速度
    │   └── services/
    │       ├── effectServer.ts        dgit からの結果を受け取る WebSocket サーバー
    │       ├── serialBridge.ts        Arduino との送受信とポートの開閉
    │       ├── physicalPush.ts        ボタンで push する対象を一時保存・確認
    │       └── dgitRunner.ts          対象のリポジトリで CLI を起動
    │
    └── renderer/            ── 画面側（演出を作るのはここ）──
        ├── index.html       画面の土台
        ├── main.tsx         React を起動する
        ├── App.tsx          画面のいちばん外側。EffectLayer を置いているだけ
        ├── env.d.ts         window.overlayApi の型
        ├── effects/         ★ 演出
        │   ├── ScreenFlash.tsx      画面が光る演出（1回分の見た目）
        │   ├── ScreenFlash.css      その見た目とアニメーション
        │   ├── effectRegistry.ts    演出の「名前 → 部品」の登録簿
        │   ├── effectTypes.ts       演出が受け取る props（onFinish）の型
        │   └── EffectLayer.tsx      再生中の演出を重ねて表示する（重ねる係）
        ├── constants/       ★ 調整用の値と対応表
        │   ├── effectRules.ts       「どの結果 → どのプリセット」の対応表
        │   ├── effectPresets.ts     プリセット（どの演出を・何回・どの間で）の一覧
        │   ├── effectLayerConfig.ts くり返し・重ねがけの上限
        │   └── flashConfig.ts       ScreenFlash の時間・色・濃さ
        ├── hooks/
        │   ├── useGitCommandEvent.ts  dgit の結果を受け取る（受け取り係）
        │   └── useEffectPlays.ts      対応表を見て、再生中の一覧を作る（振り分け係）
        ├── components/      演出ではない、ふつうの部品（今は空）
        └── styles/
            └── global.css   画面全体の CSS（背景を透明にする）
```

### 迷ったらここに置く

| 作りたいもの                             | 置く場所                                  |
| ---------------------------------------- | ----------------------------------------- |
| 新しい演出                               | `src/renderer/effects/〇〇.tsx` と `.css` |
| 演出の時間・色などの数値                 | `src/renderer/constants/〇〇Config.ts`    |
| どのコマンドで、どのプリセットを出すか   | `src/renderer/constants/effectRules.ts`   |
| 演出を何回・どの間で出すか（プリセット） | `src/renderer/constants/effectPresets.ts` |
| WebSocket・シリアル通信                  | `src/main/services/`                      |
| CLI などと共通のデータの型               | `packages/shared/types.ts`                |

### 名前のつけ方（チームのルール）

| 対象                 | ルール                | 例                                    |
| -------------------- | --------------------- | ------------------------------------- |
| 演出・部品のファイル | `PascalCase`          | `ScreenFlash.tsx`, `EffectLayer.tsx`  |
| それ以外のファイル   | `camelCase`           | `effectRules.ts`, `useEffectPlays.ts` |
| 定数（設定値）       | `UPPER_SNAKE_CASE`    | `FLASH_DURATION_MS`, `TRIPLE_FLASH`   |
| 真偽値               | `is` / `has` で始める | `isFeverMode`, `hasCreatedCommit`     |

---

## 5. 演出のしくみ（対応表・プリセット・重ねがけ）

演出は、次の5つの役割に分かれています。

| 役割           | ファイル                       | やること                                         |
| -------------- | ------------------------------ | ------------------------------------------------ |
| **対応表**     | `constants/effectRules.ts`     | どの結果で、どのプリセットを出すかを書く         |
| **プリセット** | `constants/effectPresets.ts`   | どの演出を・何回・どのくらいの間で出すかを書く   |
| **振り分け係** | `hooks/useEffectPlays.ts`      | 対応表とプリセットを見て、「再生中の一覧」に足す |
| **重ねる係**   | `effects/EffectLayer.tsx`      | 一覧の演出を、重ねて表示する                     |
| **演出**       | `effects/ScreenFlash.tsx` など | 1回分の見た目だけを書く。終わったら `onFinish()` |

ふだん触るのは **対応表**・**プリセット**・**演出** の3つです。振り分け係と重ねる係は、触らなくても動きます。

### 5-1. 対応表（`constants/effectRules.ts`）

```ts
export const EFFECT_RULES: EffectRule[] = [
  {
    description: 'push が成功したとき', // 人が読むためのメモ
    when: (event) => event.subcommand === 'push' && event.success, // この条件のときに
    effects: ['TRIPLE_FLASH'], // このプリセットを出す
  },
];
```

- 結果が届くたびに、表を**上から全部**見ます
- `when` が `true` になった行の `effects` に書いたプリセットが、すべて再生されます
- 1つの結果が、2つ以上の行に当てはまってもかまいません
- 同じ演出が2つの行に当てはまったときは、回数が多いほうだけを使います（2重にはなりません）

### 5-2. プリセット（`constants/effectPresets.ts`）

**演出の出し方は、すべてプリセットで管理します。** 対応表の `effects` には、プリセットの名前しか書けません。
演出の名前（`'ScreenFlash'`）や回数を対応表に直接書くと、赤線（型のエラー）になります。

```ts
export const EFFECT_PRESETS = {
  SINGLE_FLASH: {
    name: 'ScreenFlash', // どの演出か（effectRegistry.ts に登録した名前）
    times: 1, // 何回か
    intervalMs: FLASH_REPEAT_INTERVAL_MS, // 1回ごとの間（1回のときも書く）
  },
  TRIPLE_FLASH: {
    name: 'ScreenFlash',
    times: 3,
    intervalMs: FLASH_REPEAT_INTERVAL_MS, // flashConfig.ts の 150
  },
} satisfies Record<string, EffectPreset>;
```

- `name`・`times`・`intervalMs` の3つは**必ず**書きます
- 数値は直接書かず、演出ごとの設定ファイル（`flashConfig.ts` など）から読み込みます（マジックナンバー禁止）
- `times` が `MAX_REPEAT_TIMES`（10）を超えると、10回に切り下げられます
- プリセットの名前は `UPPER_SNAKE_CASE` にします

**こう分けておくと**、「push のときの光り方を変えたい」は `effectPresets.ts`、「commit でも光らせたい」は `effectRules.ts`、と直す場所がはっきりします。同じプリセットを別のコマンドで使い回すこともできます。

### 5-3. 重ねがけ

演出は「再生中の一覧」に**足すだけ**で、前のものは消しません。そのため、

- 同じ行に書いたプリセットは、**同時に**始まって重なります（順番待ちにはなりません）
- 前の演出が終わる前に次の合図が来ても、**上に重なって**再生されます
- 演出は、終わったものから自分で消えていきます

```
push が成功した（effects: ['TRIPLE_FLASH', 'DOUBLE_RAINBOW_GRASS'] の場合）
  すぐ      → [Flash#1, Grass#1]
  0.15秒後  → [Flash#1, Grass#1, Flash#2]
  0.3秒後   → [Grass#1, Flash#2, Flash#3]   ← Flash#1 は終わって消えた
  …         → []                             ← 全部終わったら空っぽ
```

### 5-4. 例：コマンドごとに、出すプリセットを変える

```ts
export const EFFECT_RULES: EffectRule[] = [
  {
    description: 'push が成功したら、フラッシュ3回と、虹色の草2回',
    when: (event) => event.subcommand === 'push' && event.success,
    effects: ['TRIPLE_FLASH', 'DOUBLE_RAINBOW_GRASS'],
  },
  {
    description: 'commit が成功したら、フラッシュ1回',
    when: (event) => event.subcommand === 'commit' && event.success,
    effects: ['SINGLE_FLASH'],
  },
];
```

（`RainbowGrass` と `DOUBLE_RAINBOW_GRASS` は説明のための例です。まだありません）

---

## 6. 新しい演出を作る（手順とお手本）

例として、画面全体をうっすら色づけて消える `ColorPulse` という演出を作り、push で 2 回出す流れを書きます。

### 手順の全体

| ステップ | やること                 | ファイル                                                   |
| -------- | ------------------------ | ---------------------------------------------------------- |
| 1        | 数値を決める             | `constants/colorPulseConfig.ts`（新規）                    |
| 2        | 1回分の見た目を作る      | `effects/ColorPulse.tsx` と `.css`（新規）                 |
| 3        | 演出と効果音を登録する   | `effects/effectRegistry.ts` と `constants/effectSounds.ts` |
| 4        | プリセットを作る         | `constants/effectPresets.ts`                               |
| 5        | いつ出すかを対応表に書く | `constants/effectRules.ts`                                 |
| 6        | 動かして確かめる         | [2-3 の B](#2-3-演出を出してみる) の合図                   |

`App.tsx`・main・preload は**触りません**。

### ステップ1：数値を決める（`constants/colorPulseConfig.ts`）

```ts
// ColorPulse の調整用の値
export const COLOR_PULSE_DURATION_MS = 600; // 消えるまでの時間（ミリ秒）
export const COLOR_PULSE_COLOR = '#7c4dff'; // 色
export const COLOR_PULSE_MAX_OPACITY = 0.3; // いちばん濃いときの濃さ（0〜1）
export const COLOR_PULSE_REPEAT_INTERVAL_MS = 300; // くり返すときの間（ミリ秒）
```

### ステップ2：1回分の見た目を作る（`effects/ColorPulse.tsx` と `ColorPulse.css`）

演出の部品は、次の **3つのルール** を守ります。

1. props として `EffectProps`（`onFinish`）を受け取る
2. 再生が終わったら、**必ず** `onFinish()` を呼ぶ（呼ばないと画面に残り続ける）
3. CSS に `pointer-events: none` を入れる（入れないと下のアプリをクリックできなくなる）

```tsx
// effects/ColorPulse.tsx
import type { CSSProperties } from 'react';
import {
  COLOR_PULSE_COLOR,
  COLOR_PULSE_DURATION_MS,
  COLOR_PULSE_MAX_OPACITY,
} from '../constants/colorPulseConfig';
import type { EffectProps } from './effectTypes';
import './ColorPulse.css';

function ColorPulse({ onFinish }: EffectProps) {
  const style = {
    backgroundColor: COLOR_PULSE_COLOR,
    animationDuration: `${COLOR_PULSE_DURATION_MS}ms`,
    '--color-pulse-max-opacity': COLOR_PULSE_MAX_OPACITY,
  } as CSSProperties;

  // アニメーションが終わったら onFinish を呼ぶ → 画面から消える
  return <div className="color-pulse" style={style} onAnimationEnd={onFinish} />;
}

export default ColorPulse;
```

```css
/* effects/ColorPulse.css */
.color-pulse {
  position: fixed;
  inset: 0;
  pointer-events: none; /* ← 必ず入れる */
  opacity: 0;
  animation-name: color-pulse;
  animation-timing-function: ease-in-out;
  animation-fill-mode: forwards;
}

@keyframes color-pulse {
  0% {
    opacity: 0;
  }
  50% {
    opacity: var(--color-pulse-max-opacity);
  }
  100% {
    opacity: 0;
  }
}
```

### ステップ3：演出と効果音を登録する

```ts
import ColorPulse from './ColorPulse'; // ← 足す
import ScreenFlash from './ScreenFlash';

export const EFFECT_REGISTRY = {
  ScreenFlash,
  ColorPulse, // ← 足す
} satisfies Record<string, ComponentType<EffectProps>>;
```

ここに書いた名前（`ColorPulse`）が、対応表で使う名前になります。
登録を忘れると、ステップ4・5 で赤線（型のエラー）が出るので気づけます。

`src/renderer/assets/sounds/ColorPulse.wav` に効果音を置き、`constants/effectSounds.ts` で
`import colorPulse from '../assets/sounds/ColorPulse.wav?no-inline';` と読み込みます。
`EFFECT_SOUNDS` に `ColorPulse: { src: colorPulse, volume: 0.6 }` を追加してください。

### ステップ4：プリセットを作る（`constants/effectPresets.ts`）

`EFFECT_PRESETS` の中に1つ足します。

```ts
import { COLOR_PULSE_REPEAT_INTERVAL_MS } from './colorPulseConfig';

export const EFFECT_PRESETS = {
  // ...（SINGLE_FLASH, TRIPLE_FLASH はそのまま）
  DOUBLE_COLOR_PULSE: {
    name: 'ColorPulse',
    times: 2,
    intervalMs: COLOR_PULSE_REPEAT_INTERVAL_MS,
  },
} satisfies Record<string, EffectPreset>;
```

### ステップ5：いつ出すかを対応表に書く（`constants/effectRules.ts`）

```ts
  {
    description: 'push が成功したとき',
    when: (event) => event.subcommand === 'push' && event.success,
    effects: ['SINGLE_FLASH', 'DOUBLE_COLOR_PULSE'], // フラッシュ1回 + ColorPulse 2回を同時に
  },
```

プリセットの名前は文字列で書きます。`'` を打つと候補が出るので、import はいりません。

### ステップ6：動かして確かめる

1. `npm run dev:overlay` で起動する（もう起動していれば、保存するだけで反映されます）
2. 別のターミナルで、[2-3 の B](#2-3-演出を出してみる) の合図を送る
3. フラッシュと、紫色のふわっとした光が出れば成功です

> **コツ**：動きをじっくり見たいときは、`constants/` の時間を一時的に長くすると（例：600 → 3000）見やすくなります。

---

## 7. 調整できる値の一覧

### 効果音

音源の差し替えや追加は [効果音の README](src/renderer/assets/sounds/README.md) を参照してください。

各エフェクトの WAV は `src/renderer/assets/sounds/` にあり、アプリのビルドに同梱されます。
差し替えるときは、同じ名前の WAV を置き換えて `npm run build:overlay` を実行してください。

| `src/renderer/constants/effectSounds.ts` の設定 | 動作                                                                   |
| ----------------------------------------------- | ---------------------------------------------------------------------- |
| `EFFECT_SOUND_MASTER_VOLUME`                    | 全体の音量（0〜1）。初期値は `0.5`、`0` で全体を消音。                 |
| `volume`                                        | エフェクトごとの音量（0〜1）。実際の音量は全体の音量と掛け合わせた値。 |
| `muted`                                         | `true` でそのエフェクトだけ消音。省略時は `false`。                    |
| `delayMs`                                       | 演出の開始から効果音を鳴らすまでのミリ秒。省略時は `0`。               |

繰り返し演出では各回の開始を起点に効果音が鳴ります。演出が自然に終了すると、再生中の音は共通設定 `EFFECT_SOUND_FADE_OUT_MS`（既定値は1秒）でフェードアウトし、待機中の再生は取り消されます。音源の残りが短い場合は、その残り時間に合わせて音量を下げます。レビューの停止や切り替えではすぐに音を停止します。
`npm run review:overlay -- --effect ScreenFlash` で単体、`npm run review:overlay -- --all` で全エフェクトの映像と効果音を確認できます。
`--fullscreen` を付けると透過全画面で再生します。`npm run review:overlay -- --gui` では、操作パネルで演出やコマンドを選べます。 [目視レビューの手順](../../docs/testing.md#4-electron-で演出を目視確認する)

### その他の設定

| ファイル                                  | 名前                       | 今の値      | 意味                                            |
| ----------------------------------------- | -------------------------- | ----------- | ----------------------------------------------- |
| `renderer/constants/flashConfig.ts`       | `FLASH_DURATION_MS`        | `300`       | フラッシュが消えるまでの時間（ミリ秒）          |
|                                           | `FLASH_COLOR`              | `'#ffffff'` | フラッシュの色                                  |
|                                           | `FLASH_MAX_OPACITY`        | `0.6`       | フラッシュのいちばん明るいときの濃さ（0〜1）    |
|                                           | `FLASH_REPEAT_INTERVAL_MS` | `150`       | フラッシュのプリセットの1回ごとの間（ミリ秒）   |
| `renderer/constants/effectLayerConfig.ts` | `MAX_REPEAT_TIMES`         | `10`        | 1回の合図でくり返せる回数の上限                 |
|                                           | `MAX_ACTIVE_EFFECTS`       | `30`        | 同時に重ねて出せる演出の数の上限                |
| `main/constants/effectServerConfig.ts`    | `EFFECT_SERVER_PORT`       | `17394`     | dgit から受け取るポート番号（CLI と同じにする） |
| `main/constants/serialConfig.ts`          | `SERIAL_BAUD_RATE`         | `9600`      | Arduino の `Serial.begin(9600)` と合わせる      |
|                                           | `SERIAL_PORT_PATH`         | 環境変数    | `DGIT_SERIAL_PORT` で指定した接続先             |

---

## 8. コマンド一覧

`post-04/`（いちばん上のフォルダ）で実行します。

| コマンド                | 何が起きる？                                             |
| ----------------------- | -------------------------------------------------------- |
| `npm install`           | 必要なものを入れる（最初の1回）                          |
| `npm run dev:overlay`   | 開発用に起動（保存すると画面がすぐ変わる）               |
| `npm run build:overlay` | 本番向けコードを生成（`packages/overlay/out/` にできる） |
| `npm run typecheck`     | 型のまちがいがないか調べる                               |
| `npm run lint`          | ESLint でコードをチェック                                |
| `npm run format`        | Prettier で見た目を整える                                |

---

## 配布ビルド

リポジトリのルートで `npm ci` を実行してから、対象 OS のコマンドを実行します。ビルドに使う Node.js は、対象 CPU 向けの公式配布版を使用してください。GitHub Actions では Node.js 26 を使用します。

| 対象                        | ビルドコマンド       | 成果物                     |
| --------------------------- | -------------------- | -------------------------- |
| Windows x64                 | `npm run dist:win`   | NSIS の `.exe`             |
| macOS Apple Silicon / Intel | `npm run dist:mac`   | 実行した CPU 向けの `.pkg` |
| Linux x64                   | `npm run dist:linux` | `.tar.gz`                  |

成果物は `packages/overlay/dist/release/` に生成されます。GitHub Actions の **Distribution** を手動起動すると、各 OS・CPU 向けの成果物をダウンロードできます。 [配布ワークフロー](../../.github/workflows/distribution.yml)

インストーラーにはオーバーレイ、`dgit` CLI、Node.js を同梱します。利用者は Git を用意してインストーラーを実行し、Windows のスタートメニューまたは macOS のアプリケーションから **dgit Overlay** を開きます。新しく開いたターミナルで `dgit status` を実行すると動作を確認できます。待機中の画面は透明です。Windows では通知領域のアイコンから、macOS ではアプリケーションメニューから終了できます。

Windows ではインストーラーがユーザーの `PATH` を設定します。macOS では `/usr/local/bin/dgit` にリンクを作成します。独自の `PATH` を使っている場合は `/usr/local/bin` を含めてください。PR 作成には GitHub CLI が必要です。物理ボタンを使うときは、`DGIT_SERIAL_PORT` を設定したターミナルからインストール済みの実行ファイルを起動します。 [シリアルポートの設定](#2-2-overlay-を起動する)

署名用の資格情報がないビルドは試験配布用です。配布前に、Git を用意したクリーンな環境で、CLI の起動、演出、Arduino を使った push、アンインストールまたは再インストールを確認してください。

### Linux で起動する

Git を用意し、`.tar.gz` を任意のフォルダに展開します。展開した `dgit-overlay` と `resources/` が並ぶディレクトリで `./dgit-overlay` を実行します。終了するときは、起動したターミナルで `Ctrl+C` を押します。デスクトップのランチャーを作る場合は、同梱の `resources/icon.png` をアイコンに使えます。

別のターミナルで、展開先の `resources/bin` を `PATH` に追加します。以下のパスは、`dgit-overlay` がある実際の絶対パスに置き換えてください。

```sh
export PATH="/absolute/path/to/dgit-overlay-directory/resources/bin:$PATH"
cd /path/to/git-repository
dgit status
```

次回も同じ設定を使う場合は、`export PATH=...` の行をシェルの起動設定に追加します。Node.js は配布物に同梱されています。物理ボタンを使う場合は、シリアルポートへのアクセス権を確認し、`DGIT_SERIAL_PORT=/dev/ttyACM0 ./dgit-overlay` のように起動します。

## 9. 困ったとき

**`Error: Electron uninstall` と出て起動しない**
Electron 本体のダウンロードが終わっていません。通常は `npm run dev:overlay` の前処理で取得します。それでも失敗する場合は、次を実行してからもう一度起動してください。

```bash
npx install-electron --no
```

**ボタンを押しても push されない**

- overlay に `[serialBridge] <ポート名> に接続しました` と出ているか確認する。Arduino IDE のシリアルモニターが同じポートを開いている場合は閉じる
- `DGIT_SERIAL_PORT` が実際の Arduino のポートを指しているか確認する。Windows は `COM3`、Linux は `/dev/ttyACM0` など、macOS は `/dev/cu.usbmodem...` などを使う
- Arduino に現在の `pushButton.ino` を書き込んだか確認する。旧版の `CMD:COMMIT` ではなく `PUSHED` を送る必要がある
- `dgit commit` で本当に新しいコミットが作られたか確認する。`--dry-run` では待機しない
- `origin` が設定されているか、待機中にブランチや `HEAD` を変えていないか確認する。変更した場合は新しいコミットで待機し直す
- `[dgitRunner] CLI:` の後に出る Git のエラーを確認する。push に失敗した場合、画面の成功演出は出ない

**`ポートを開けません` と出る**

- 接続ポート名が変わっていないか、上記のポート一覧で確認する
- Arduino IDE のシリアルモニターなど、同じポートを使うアプリを閉じる
- Linux で権限エラーが出た場合は、そのポートを開けるユーザー権限を確認する

**合図を送っても光らない**

- overlay のターミナルに `[effectServer] ws://127.0.0.1:17394 で待っています` が出ているか確かめる
- `演出サーバーを起動できませんでした` と出ていたら、ポート `17394` を別のアプリが使っています。overlay を2つ起動していないか確かめてください
- `git push` ではなく `dgit push` を使っているか確かめる
- [2-3 の B](#2-3-演出を出してみる) の合図で光るなら、overlay は正常です。dgit 側を確かめてください
- 対応表（`effectRules.ts`）の `when` の条件が合っているか確かめる

**作った演出が出ない**

- `effects/effectRegistry.ts` に登録したか
- `constants/effectPresets.ts` にプリセットを作ったか
- `constants/effectRules.ts` の `effects` にプリセットの名前を書いたか
- 赤線（型のエラー）が出ていないか（`npm run typecheck` で確かめられます）

**演出が画面に残ったまま消えない**
演出の部品で `onFinish()` を呼んでいるか確かめてください。CSS のアニメーションを使うなら、`onAnimationEnd={onFinish}` を付けます。

**演出が出ている間、下のアプリをクリックできない**
演出の CSS に `pointer-events: none` が入っているか確かめてください。

**エディタで `@dgit/shared` が見つからないと赤線が出る**
型のファイルはビルドしてできるものです。次を実行してください（`npm run dev:overlay` などは自動でやります）。

```bash
npm run build -w @dgit/shared
```

**画面に何も出ない**
起動しただけなら正常です。透明なウィンドウなので、演出が出るまでは何も見えません。

**エラーをくわしく見たい（開発者ツールを開きたい）**
overlay はクリックが効かないので、右クリックで開発者ツールを開けません。確かめるあいだだけ、`src/main/window.ts` の `overlayWindow.loadURL(devServerUrl);` の下に次の1行を足すと、別ウィンドウで開きます。終わったら必ず消してください。

```ts
overlayWindow.webContents.openDevTools({ mode: 'detach' });
```

---

## 10. 参考リンク

- Electron 公式（日本語）：https://www.electronjs.org/ja/docs/latest/
- main と画面のやり取り（IPC）：https://www.electronjs.org/docs/latest/tutorial/ipc
- React 公式チュートリアル（日本語）：https://ja.react.dev/learn
- TypeScript 公式（日本語）：https://www.typescriptlang.org/ja/docs/
- electron-vite：https://electron-vite.org/
- CSS アニメーション（MDN）：https://developer.mozilla.org/ja/docs/Web/CSS/CSS_animations/Using_CSS_animations
