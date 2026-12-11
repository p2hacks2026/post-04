# P2HACKS アピールシート

[CLI](packages/cli/README.md) · [画面演出](packages/overlay/README.md) · [物理ボタン](hardware/push-button/README.md) · [テストとデモ](docs/testing.md)

## プロダクト名

**dgit -ドパガGit-**

## コンセプト

**コミットを光らせて、ボタンで push しよう！**

dgit は、Git の操作に画面演出と効果音を加えるツールです。

## 対象ユーザ

- 毎日 Git を使い、コミットや push が完了した瞬間に手応えがほしい開発者
- 授業やハッカソンで Git を使い始め、操作ごとの違いを画面や音でも感じたい人
- CLIでのGit操作に抵抗がある人
- ハッカソンのデモなどで、実際の Git 操作を物理ボタンで体験してもらいたい人

## 利用の流れ

1. **作業を始める。** オーバーレイを起動し、作業するリポジトリで `dgit status` や `dgit add` を使います。
2. **変更を記録する。** `dgit commit` でコミットを作ると、電光掲示板にメッセージが流れます。Arduino を接続していれば、LED がオレンジ色に明滅して push 待機を知らせます。
3. **変更を共有する。** 待機中に確定ボタンを押すと LED が虹色に点滅し、オーバーレイが対象ブランチを push します。ターミナルから `dgit push` を実行することもできます。push に成功すると、「PUSH」のロゴと効果音に続いて、ブランチや取得できたコミット情報がカットインに表示されます。

### 起動と動作確認

Node.js、npm、Git を用意し、リポジトリのルートで次を実行します。CI では Node.js 26 を使っています。

```bash
npm ci
npm run dev:overlay
```

別のターミナルで同じディレクトリから `npm exec -- dgit status` を実行すると、CLI の動作を確認できます。別のリポジトリで使う場合は、このプロジェクトの `node_modules/.bin` を PATH に追加してから、対象リポジトリへ移動します。 [CLI の使い方](packages/cli/README.md#実際の-git-リポジトリで-dgit-を使う)

Arduino を使う場合は、スケッチを書き込み、シリアルポートを環境変数 `DGIT_SERIAL_PORT` に指定してからオーバーレイを起動します。 [オーバーレイの起動手順](packages/overlay/README.md#2-2-overlay-を起動する) · [Arduino の配線と操作手順](hardware/push-button/README.md)

## 推しポイント

### コマンドごとに違う演出

`dgit add` では画面にひびが走り、`dgit status` では雷が落ちます。ブランチの切り替えに成功すると、切り替え先の名前が大きく表示されます。 [演出ルール](packages/overlay/src/renderer/constants/effectRules.ts)

### 自分の変更がカットインに出る

push に成功するとロゴが回転しながら落ちてきます。続くカットインにはブランチ名が入り、対応するコミット情報があれば、コミット件名や追加・削除行数も表示されます。 [push カットインの確認手順](docs/testing.md#push-のカットインを確認する)

### 光る物理ボタンで push

新しいコミットができると LED がオレンジ色に明滅し、押せるタイミングが分かります。確定ボタンを押したときの虹色の点滅と、push が成功したときの画面演出で、手元と画面の両方から操作の結果を受け取れます。 [ボタンの動作](hardware/push-button/README.md#操作手順動作フロー)

### 演出の間も作業を続けられる

演出は普段使っているエディタやターミナルに重なります。透明なウィンドウはクリックを背後のアプリに通し、フォーカスを奪わずに表示されます。 [オーバーレイウィンドウの実装](packages/overlay/src/main/window.ts)

## デモ

GUI でコマンドや演出を選び、画面と音を確認できます。レビューにはサンプルイベントを使うため、コミットや push の準備は不要です。 [目視レビューの手順](docs/testing.md#4-electron-で演出を目視確認する)

```bash
npm run review:overlay -- --gui
```

GUI で `push / 成功` を選ぶと、落下するロゴからコミット情報のカットインまでを続けて再生します。

## 演出の動画

<video controls width="200" src="effect-videos/PushLogo.mp4"></video>
<video controls width="200" src="effect-videos/PushCutIn.mp4"></video>
<video controls width="200" src="effect-videos/BranchSwitch.mp4"></video>
<video controls width="200" src="effect-videos/LedTicker.mp4"></video>
<video controls width="200" src="effect-videos/LightningStrike.mp4"></video>
<video controls width="200" src="effect-videos/GlassCrack.mp4"></video>
<video controls width="200" src="effect-videos/GlassShatter.mp4"></video>
<video controls width="200" src="effect-videos/FocusLines.mp4"></video>
<video controls width="200" src="effect-videos/CrtOff.mp4"></video>
<video controls width="200" src="effect-videos/Blackout.mp4"></video>
<video controls width="200" src="effect-videos/ScreenShake.mp4"></video>
<video controls width="200" src="effect-videos/ScreenFlash.mp4"></video>
<video controls width="200" src="effect-videos/ClawScratch.mp4"></video>
<video controls width="200" src="effect-videos/WaterRipple.mp4"></video>
<video controls width="200" src="effect-videos/SideCannon.mp4"></video>
<video controls width="200" src="effect-videos/FlameBurst.mp4"></video>
<video controls width="200" src="effect-videos/NeonRing.mp4"></video>
<video controls width="200" src="effect-videos/LightRays.mp4"></video>
<video controls width="200" src="effect-videos/Meteors.mp4"></video>
<video controls width="200" src="effect-videos/GlitchNoise.mp4"></video>
<video controls width="200" src="effect-videos/EdgeGlow.mp4"></video>
<video controls width="200" src="effect-videos/EdgeFlow.mp4"></video>
<video controls width="200" src="effect-videos/MovingSpotlight.mp4"></video>
<video controls width="200" src="effect-videos/FloorLights.mp4"></video>
<video controls width="200" src="effect-videos/MagicCircle.mp4"></video>

## 開発体制

開発環境の設定、命名規則、Git 運用、Codex・Claude Code の使い方は [開発ガイド](CONTRIBUTING.md) を参照してください。

### 開発における工夫した点

#### 全般

- CLI、Electron のメインプロセス、画面演出、Arduino に分けて担当範囲を明確化。 [開発指示](AGENTS.md)
- 機能追加・修正・ドキュメント更新ごとにブランチを作り、プルリクエストで `develop` に統合。
  - ブランチ名とコミットメッセージに用途別の接頭辞を付け、変更の目的を追いやすくした。 [Git 運用のルール](CONTRIBUTING.md#git-運用)
- 開発ルールと検証手順をリポジトリ内で共有。
  - 命名規則と保存時の整形設定を統一。
  - Codex・Claude Code にも共通の実装ルールを用意し、演出レビューの手順を共有。 [開発ガイド](CONTRIBUTING.md)

#### CLI

- Git の実行と演出イベントの送信を分離。
  - オーバーレイが起動していないときも、標準入出力と終了コードをそのまま引き継ぐ。
- CLI と Electron で `GitCommandEvent` の型を共有し、イベントの項目を揃えた。 [共有型](packages/shared/types.ts)
- コミット前後の `HEAD` を比較し、実際にコミットが作られたときに変更行数を集計。 [CLI の実装と使い方](packages/cli/README.md#現在できること)

#### 画面演出と効果音

- 発動条件、再生回数や間隔、個々のアニメーションを分離。
  - 既存の演出を重ねたり、時間差でつないだりできる構成にした。 [演出ルールとプリセット](packages/overlay/README.md#5-演出のしくみ対応表プリセット重ねがけ)
- エフェクトごとに音量や再生のタイミングを調整。演出の終了時に再生中の音をフェードアウト。 [効果音の設定](packages/overlay/src/renderer/assets/sounds/README.md) · [再生処理](packages/overlay/src/renderer/hooks/useEffectSound.ts)

#### 物理ボタン

- 実際にコミットが作られたときに対象を保存し、Arduino に待機の合図を送信。
  - `commit --dry-run` の成功では待機に入らない。
- ボタン押下時に、保存したブランチと `HEAD` を照合。
  - 一致した場合だけ push。待機情報は一度の押下で消費し、連打による再実行を防止。 [シリアル受信と push の処理](packages/overlay/src/main/services/serialBridge.ts)

#### テストとレビュー

- GitHub Actions で Linux・macOS・Windows の自動チェックを実行。プルリクエスト上でテスト、型チェック、lint、ビルドの結果を確認できるようにした。 [ワークフロー](.github/workflows/test.yml)
- CLI は一時リポジトリでテストし、シリアル連携はテスト用の代役を使って確認。
- 演出レビュー用の GUI を用意。サンプルイベントで各演出を再生し、画面や効果音を個別に確認できるようにした。 [テストと目視レビューの手順](docs/testing.md)

## 開発技術

| 構成                               | 主な技術                                             | 役割                                                                                   |
| ---------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [CLI](packages/cli)                | TypeScript、Node.js、`ws`                            | Git を子プロセスで起動し、実行結果を送信する。PR 作成時は GitHub CLI（`gh`）を呼び出す |
| [オーバーレイ](packages/overlay)   | TypeScript、Electron、React、Vite、CSS、`serialport` | 画面演出と効果音を再生し、Arduino とシリアル通信する                                   |
| [共有型](packages/shared)          | TypeScript、npm workspaces                           | CLI とオーバーレイで使うイベント型を管理する                                           |
| [物理ボタン](hardware/push-button) | Arduino（C++）、RGB LED、タクトスイッチ              | 待機・押下時に LED を制御し、確定ボタンの押下を PC に通知する                          |
| 開発・検証                         | Git、GitHub Actions、Vitest、ESLint、Prettier        | 変更管理、テスト、静的解析、整形を行う                                                 |

## 技術仕様

```mermaid
flowchart LR
    CLI[dgit CLI] -->|コマンド実行| Git[Git / GitHub CLI]
    CLI -->|WebSocket / JSON| Main[Electron メインプロセス]
    Main -->|IPC / preload| Renderer[React の画面演出と効果音]
    Main -->|READY| Arduino[Arduino と物理ボタン]
    Arduino -->|PUSHED| Main
    Main -->|dgit push を起動| CLI
```

### CLI とオーバーレイ

- CLI は Git の実行後、`GitCommandEvent` を JSON としてローカルの `ws://127.0.0.1:17394` に送信します。CLI の送信先は `DGIT_EFFECT_WS_URL` で変更できます。 [WebSocket 設定](packages/cli/src/effectConfig.ts)
- イベントにはサブコマンド、終了コードに基づく成否、変更行数などの統計を含めます。コミットが作成された場合は、取得できたリポジトリパスとコミットハッシュも送ります。直近24時間のコミット数は Git の設定メールアドレスを使って集計します。 [イベントの型定義](packages/shared/types.ts)
- Electron は受信データの基本構造を検証し、IPC で React に渡します。レンダラーはルールに従って演出を選び、効果音が登録されていれば WAV または MP3 を再生します。 [イベント受信](packages/overlay/src/main/services/effectServer.ts) · [演出ルール](packages/overlay/src/renderer/constants/effectRules.ts) · [効果音の設定](packages/overlay/src/renderer/assets/sounds/README.md)

### Arduino と物理ボタン

- USB シリアル通信は 9600 bps で、メッセージは改行区切りです。新しいコミットが作成され、push に必要な情報がそろうと、オーバーレイは対象を保存してから `READY` を送ります。 [シリアル通信仕様](hardware/push-button/README.md#シリアル通信仕様)
- Arduino は待機中に確定ボタンが押されると `PUSHED` を送信し、LED を虹色に点滅させます。オーバーレイは保存した対象を一度だけ取り出し、ブランチと `HEAD` の一致を確認してから `dgit push origin <ブランチ名>` を実行します。 [シリアル受信と push の処理](packages/overlay/src/main/services/serialBridge.ts)

## GitHub Actions の自動チェック

プルリクエストの作成・更新時と、`develop`・`main` への push 時に、次の3環境で同じチェックを実行します。ある OS で失敗しても、ほかの OS のチェックは続行します。 [ワークフロー設定](.github/workflows/test.yml)

| OS      | GitHub Actions のランナー | 成功時のカバレッジ成果物         |
| ------- | ------------------------- | -------------------------------- |
| Ubuntu  | `ubuntu-latest`           | `coverage-report-ubuntu-latest`  |
| macOS   | `macos-latest`            | `coverage-report-macos-latest`   |
| Windows | `windows-latest`          | `coverage-report-windows-latest` |

各ジョブは Node.js 26 をセットアップし、npm のダウンロードキャッシュを使います。`npm ci` でロックファイルに沿って依存関係をインストールしたあと、`npm run test:all:auto` で次の項目を順番に確認します。

1. Vitest によるテストとカバレッジ計測
2. テストコードとアプリ本体の型チェック
3. ESLint による lint
4. Electron オーバーレイのビルド

ローカルで同じ自動チェックを実行するには、リポジトリのルートで以下を実行します。

```bash
npm ci
npm run test:all:auto
```

Electron を起動して画面や効果音を確認する場合は、ローカルの目視レビューを使います。 [テストと目視レビューの手順](docs/testing.md)
