# P2HACKS アピールシート

[CLI](packages/cli/README.md) · [画面演出](packages/overlay/README.md) · [物理ボタン](hardware/push-button/README.md) · [テストとデモ](docs/testing.md)

## プロダクト名

**dgit -ドパガGit-**
<img width="1672" height="941" alt="logo" src="https://github.com/user-attachments/assets/b8587639-0078-4ed7-8569-8c0572418113" />
<img width="300" height="300" alt="icon" src="https://github.com/user-attachments/assets/84e89d87-4733-4b1b-a676-38a4a5049417" />

## コンセプト

**コミットを光らせて、ボタンで push しよう！**

普段は画面の文字だけで静かに終わる CLIの Git 操作に、カットインや雷などの多様な画面演出、効果音、そして物理ボタンの押し心地を加えることで、開発中のあらゆる操作に「！」（驚き・爽快感・達成感）を生み出します！

## 対象ユーザ

- 毎日 Git を使い、コミットや push が完了した瞬間に手応えがほしい開発者
- 授業やハッカソンで Git を使い始め、操作ごとの違いを画面や音でも感じたい人
- CLIでのGit操作に抵抗がある人
- 普段の開発でモチベーションを保ちたい人
- ハッカソンのデモなどで、実際の Git 操作を物理ボタンで体験してもらいたい人

## 利用の流れ

1. **インストール。** 自身のOSに併せて本体にインストール。[インストーラーはこちら](https://drive.google.com/drive/folders/1LGxAxitWlqwKXEeKINxN-7ksj0edYJi_?usp=sharing)
2. **作業を始める。** オーバーレイを起動し、作業するリポジトリで `dgit status` や `dgit add` を使います。
3. **変更を記録する。** `dgit commit` でコミットを作ると、電光掲示板にメッセージが流れます。Arduino を接続していれば、LED がオレンジ色に明滅して push 待機を知らせます。
4. **変更を共有する。** 待機中に確定ボタンを押すと LED が虹色に点滅し、オーバーレイが対象ブランチを push します。ターミナルから `dgit push` を実行することもできます。push に成功すると、「PUSH」のロゴと効果音に続いて、ブランチや取得できたコミット情報がカットインに表示されます。

## 推しポイント

### 25種類の圧倒的エフェクト数！！

モダンでリッチなエフェクトがなんと25種類もあります！！予期せぬエフェクトで驚きの連続！！！

### コマンドごとに違う演出！！

`dgit add` では画面にひびが走り、`dgit status` では雷が落ちます。ブランチの切り替えに成功すると、切り替え先の名前が大きく表示されます。

### 自分の変更がカットインに出る！！

push に成功するとロゴが回転しながら落ちてきます。続くカットインにはブランチ名が入り、対応するコミット情報があれば、コミット件名や追加・削除行数も表示されます。

### 光る物理ボタンで push！！

新しいコミットができると LED が明滅し、押せるタイミングが分かります。確定ボタンを押したときの虹色の点滅と、push が成功したときの画面演出で、手元と画面の両方から操作の結果を受け取れます。

### 演出の間も作業を続けられる！！

演出は普段使っているエディタやターミナルに重なります。透明なウィンドウはクリックを背後のアプリに通し、フォーカスを奪わずに表示されます。

### デモ機能も充実！！

GUI でコマンドや演出を選び、画面と音を確認できます。レビューにはサンプルイベントを使うため、コミットや push の準備は不要です。

```bash
npm run review:overlay -- --gui
```

GUI で `push / 成功` を選ぶと、落下するロゴからコミット情報のカットインまでを続けて再生します。

## スクリーンショット（任意）

### コマンドごとの演出

実際に dgit コマンドを実行したときの演出です。一部のコマンドは演出が抽選で変わります。画像をクリックすると、効果音つきの mp4 を開けます。

<table>
  <tr><td align="center"><a href="effect-videos/commands/init.mp4"><img width="200" alt="dgit init" src="effect-videos/commands/gif/init.gif" /></a><br /><b>dgit init</b></td><td align="center"><a href="effect-videos/commands/status.mp4"><img width="200" alt="dgit status" src="effect-videos/commands/gif/status.gif" /></a><br /><b>dgit status</b></td><td align="center"><a href="effect-videos/commands/add.mp4"><img width="200" alt="dgit add" src="effect-videos/commands/gif/add.gif" /></a><br /><b>dgit add</b></td><td align="center"><a href="effect-videos/commands/commit.mp4"><img width="200" alt="dgit commit" src="effect-videos/commands/gif/commit.gif" /></a><br /><b>dgit commit</b></td><td align="center"><a href="effect-videos/commands/push.mp4"><img width="200" alt="dgit push" src="effect-videos/commands/gif/push.gif" /></a><br /><b>dgit push</b></td></tr>
  <tr><td align="center"><a href="effect-videos/commands/switch.mp4"><img width="200" alt="dgit switch" src="effect-videos/commands/gif/switch.gif" /></a><br /><b>dgit switch</b></td><td align="center"><a href="effect-videos/commands/checkout.mp4"><img width="200" alt="dgit checkout" src="effect-videos/commands/gif/checkout.gif" /></a><br /><b>dgit checkout</b></td><td align="center"><a href="effect-videos/commands/pull.mp4"><img width="200" alt="dgit pull" src="effect-videos/commands/gif/pull.gif" /></a><br /><b>dgit pull</b></td><td align="center"><a href="effect-videos/commands/merge.mp4"><img width="200" alt="dgit merge" src="effect-videos/commands/gif/merge.gif" /></a><br /><b>dgit merge</b></td><td align="center"><a href="effect-videos/commands/pr.mp4"><img width="200" alt="dgit pr create" src="effect-videos/commands/gif/pr.gif" /></a><br /><b>dgit pr create</b></td></tr>
  <tr><td align="center"><a href="effect-videos/commands/other.mp4"><img width="200" alt="その他（dgit log）" src="effect-videos/commands/gif/other.gif" /></a><br /><b>その他（dgit log）</b></td></tr>
</table>

### それぞれの演出

画像をクリックすると、効果音つきの mp4 を開けます。

<table>
  <tr><td align="center"><a href="effect-videos/PushLogo.mp4"><img width="200" alt="PushLogo" src="effect-videos/gif/PushLogo.gif" /></a><br /><b>PushLogo</b></td><td align="center"><a href="effect-videos/PushCutIn.mp4"><img width="200" alt="PushCutIn" src="effect-videos/gif/PushCutIn.gif" /></a><br /><b>PushCutIn</b></td><td align="center"><a href="effect-videos/LedTicker.mp4"><img width="200" alt="LedTicker" src="effect-videos/gif/LedTicker.gif" /></a><br /><b>LedTicker</b></td><td align="center"><a href="effect-videos/BranchSwitch.mp4"><img width="200" alt="BranchSwitch" src="effect-videos/gif/BranchSwitch.gif" /></a><br /><b>BranchSwitch</b></td><td align="center"><a href="effect-videos/LightningStrike.mp4"><img width="200" alt="LightningStrike" src="effect-videos/gif/LightningStrike.gif" /></a><br /><b>LightningStrike</b></td></tr>
  <tr><td align="center"><a href="effect-videos/GlassCrack.mp4"><img width="200" alt="GlassCrack" src="effect-videos/gif/GlassCrack.gif" /></a><br /><b>GlassCrack</b></td><td align="center"><a href="effect-videos/ClawScratch.mp4"><img width="200" alt="ClawScratch" src="effect-videos/gif/ClawScratch.gif" /></a><br /><b>ClawScratch</b></td><td align="center"><a href="effect-videos/WaterRipple.mp4"><img width="200" alt="WaterRipple" src="effect-videos/gif/WaterRipple.gif" /></a><br /><b>WaterRipple</b></td><td align="center"><a href="effect-videos/Meteors.mp4"><img width="200" alt="Meteors" src="effect-videos/gif/Meteors.gif" /></a><br /><b>Meteors</b></td><td align="center"><a href="effect-videos/MagicCircle.mp4"><img width="200" alt="MagicCircle" src="effect-videos/gif/MagicCircle.gif" /></a><br /><b>MagicCircle</b></td></tr>
  <tr><td align="center"><a href="effect-videos/GlassShatter.mp4"><img width="200" alt="GlassShatter" src="effect-videos/gif/GlassShatter.gif" /></a><br /><b>GlassShatter</b></td><td align="center"><a href="effect-videos/FocusLines.mp4"><img width="200" alt="FocusLines" src="effect-videos/gif/FocusLines.gif" /></a><br /><b>FocusLines</b></td><td align="center"><a href="effect-videos/CrtOff.mp4"><img width="200" alt="CrtOff" src="effect-videos/gif/CrtOff.gif" /></a><br /><b>CrtOff</b></td><td align="center"><a href="effect-videos/Blackout.mp4"><img width="200" alt="Blackout" src="effect-videos/gif/Blackout.gif" /></a><br /><b>Blackout</b></td><td align="center"><a href="effect-videos/ScreenShake.mp4"><img width="200" alt="ScreenShake" src="effect-videos/gif/ScreenShake.gif" /></a><br /><b>ScreenShake</b></td></tr>
  <tr><td align="center"><a href="effect-videos/ScreenFlash.mp4"><img width="200" alt="ScreenFlash" src="effect-videos/gif/ScreenFlash.gif" /></a><br /><b>ScreenFlash</b></td><td align="center"><a href="effect-videos/SideCannon.mp4"><img width="200" alt="SideCannon" src="effect-videos/gif/SideCannon.gif" /></a><br /><b>SideCannon</b></td><td align="center"><a href="effect-videos/FlameBurst.mp4"><img width="200" alt="FlameBurst" src="effect-videos/gif/FlameBurst.gif" /></a><br /><b>FlameBurst</b></td><td align="center"><a href="effect-videos/NeonRing.mp4"><img width="200" alt="NeonRing" src="effect-videos/gif/NeonRing.gif" /></a><br /><b>NeonRing</b></td><td align="center"><a href="effect-videos/LightRays.mp4"><img width="200" alt="LightRays" src="effect-videos/gif/LightRays.gif" /></a><br /><b>LightRays</b></td></tr>
  <tr><td align="center"><a href="effect-videos/GlitchNoise.mp4"><img width="200" alt="GlitchNoise" src="effect-videos/gif/GlitchNoise.gif" /></a><br /><b>GlitchNoise</b></td><td align="center"><a href="effect-videos/EdgeGlow.mp4"><img width="200" alt="EdgeGlow" src="effect-videos/gif/EdgeGlow.gif" /></a><br /><b>EdgeGlow</b></td><td align="center"><a href="effect-videos/EdgeFlow.mp4"><img width="200" alt="EdgeFlow" src="effect-videos/gif/EdgeFlow.gif" /></a><br /><b>EdgeFlow</b></td><td align="center"><a href="effect-videos/MovingSpotlight.mp4"><img width="200" alt="MovingSpotlight" src="effect-videos/gif/MovingSpotlight.gif" /></a><br /><b>MovingSpotlight</b></td><td align="center"><a href="effect-videos/FloorLights.mp4"><img width="200" alt="FloorLights" src="effect-videos/gif/FloorLights.gif" /></a><br /><b>FloorLights</b></td></tr>
</table>

### 物理ボタン

<table>
  <tr>
    <td align="center"><a href="hardware/push-button/movie/818762542.685965.mp4"><img width="400" alt="物理ボタンのデモ" src="hardware/push-button/movie/gif/push-button.gif" /></a><br /><b>物理ボタンのデモ</b></td>
  </tr>
</table>

## 開発体制

### 役割分担

| メンバー | 役割                               |
| -------- | ---------------------------------- |
| 湊雅也   | 演出内容作成・動画主演・スライド   |
| 佐伯世響 | D-gitCLI作成・物理ボタン・動画出演・編集・演出内容作成 |
| 泉直孝   | 演出基盤作成・物理ボタン・動画監督           |
| 加藤光祐 | 演出内容作成・スライド・動画出演             |
| 金濱一颯 | 演出内容作成・動画出演                       |

### 開発における工夫した点

#### 全般

- CLI、Electron のメインプロセス、画面演出、Arduino に分けて担当範囲を明確化。
- 機能追加・修正・ドキュメント更新ごとにブランチを作り、プルリクエストで `develop` に統合。
  - ブランチ名とコミットメッセージに用途別の接頭辞を付け、変更の目的を追いやすくした。
- 開発ルールと検証手順をリポジトリ内で共有。
  - 命名規則と保存時の整形設定を統一（コーディング規約・prettier・ESLinter）。
  - Codex・Claude Code にも共通の実装ルールを用意し、演出レビューの手順を共有。
  - github actionsでwin・mac・linux環境でテストをしてからマージ。
- タスクごとにissueを立ててprojectで進捗管理。
- IssueやPR、CIの結果などをDiscordで随時自動通知。
- CLI・オーバーレイ・共有型を npm workspaces で管理。
  - ルートの `npm ci` で依存関係を揃え、チーム全員が同じコマンドでビルドと検証を実行できるようにした。

#### CLI

- Git の実行と演出イベントの送信を分離。
  - オーバーレイが起動していないときも、標準入出力と終了コードをそのまま引き継ぐ。
  - WebSocket の接続と送信に待ち時間の上限を設け、演出サーバーの応答が遅い場合も端末に制御を返せるようにした。
- CLI と Electron で `GitCommandEvent` の型を共有し、イベントの項目を揃えた。
- コミット前後の `HEAD` を比較し、ファイルの変更行数は実際にコミットが作られた場合に集計。
  - `git show --numstat` から対象のコードファイルを絞り、カットインに表示する追加・削除行数を求めた。

#### オーバーレイと通信

- WebSocket の待ち受けをループバックアドレスに限定し、受信した JSON の基本構造を実行時にも検証。
  - 検証を通ったイベントを IPC 経由で描画側に渡し、通信と描画の処理を分けた。
- 透明ウィンドウをフォーカスを奪わずに表示し、クリックを背後のアプリに通す設定にした。
  - 演出が重なっている間も、エディタやターミナルで操作を続けられる。

#### 画面演出と効果音
- コマンドの実行が正常に行われたかを確認してから発動。
- 発動条件、再生回数や間隔、個々のアニメーションを分離。
  - 既存の演出を重ねたり、時間差でつないだりできる構成にした。
  - 順次再生では同じ段の演出がすべて終わったことを確認してから次の段へ進む。push のロゴや発光からカットインに切り替えるときも、この完了通知を使っている。
  - 一部の操作では複数の演出候補から抽選し、同じ Git 操作を繰り返しても表示に変化を出せるようにした。
- 再生回数、開始までの遅延、同時に表示できる演出数に上限を設定。
  - イベントが続いても表示中の演出が増え続けないよう、上限を超えた分は古いものから取り除く。
- エフェクトごとに音量や再生のタイミングを調整。演出の終了時に再生中の音をフェードアウト。
  - 重ねがけでも再生ごとに効果音を管理し、映像の終了、レビューの停止、別の演出への切り替えで対応する音と再生予約を処理する。
- 一部のサウンドはDAWで自前でさくせいした。 

#### 物理ボタン

- 玩具のの基盤の実装を確認し、必要の無い回路を切る等加工を行った。
- 実際にコミットが作られたときに対象を保存し、Arduino に待機の合図を送信。
- ボタン押下時に、保存したブランチと `HEAD` を照合。
  - 一致した場合だけ push。待機情報は一度の押下で消費し、連打による再実行を防止。
- Arduino と PC の間は改行区切りの短いメッセージで連携。
  - PC は `PUSHED` の行だけを押下通知として扱うため、同じシリアル出力に状態表示を流して実機の動きを確認できる。
- Arduino 側ではボタン入力のチャタリング対策を行い、ボタンと LED のピン番号をスケッチ冒頭に集約。
  - 押下を安定して検知し、配線の変更箇所もまとめて確認できるようにした。

#### テストとレビュー

- GitHub Actions で Linux・macOS・Windows の自動チェックを実行。プルリクエスト上でテスト、型チェック、lint、ビルドの結果を確認できるようにした。
- CLI は一時リポジトリでテストし、シリアル連携はテスト用の代役を使って確認。
  - 実際の Git コマンドで、コミット作成、終了コードの引き継ぎ、演出サーバーが停止している場合の動作を検証する。
  - ボタン待機後のブランチ変更やコミット追加、押下の連打など、通常の操作中に起こり得るケースも検証する。
- 演出レビュー用の GUI を用意。サンプルイベントで各演出を再生し、開発時に簡単に画面や効果音を個別に確認できるようにした。
  - 一括レビューでは実際の再生完了を待って次のケースに進む。完了通知が届かなければタイムアウトで止まるため、終了処理の不具合にも気づける。
- カバレッジを HTML レポートとして保存し、まだ通っていない分岐を確認できるようにした。

#### ビルドと配布

- 配布物にオーバーレイ、`dgit`、Node.js を同梱。
  - パッケージング後に、同梱した Node.js から `ws` が配布物内のパスで解決できることを検証し、開発環境の依存関係に頼る状態を検出する。
- Windows x64、macOS Apple Silicon、macOS Intel、Linux x64 の配布ビルドを GitHub Actions にまとめた。
  - 整形と自動テストを通過したあとに各環境で成果物を作成し、ワークフローから取得できるようにした。

## 開発技術
<img width="1262" height="712" alt="image" src="https://github.com/user-attachments/assets/284566c4-7a3b-4c0f-ad15-199e5a4d564f" />

### 利用したプログラミング言語

- TypeScript（CLI、Electron のメインプロセス、React の画面演出、共有型）
- C++（Arduino のスケッチ）
- CSS（画面演出のアニメーション）
- GLSL（WebGL で描く雷・光の筋・水の波紋のシェーダー）

### 利用したフレームワーク・ライブラリ

- Electron（透過オーバーレイのウィンドウ）
- React（画面演出）
- Vite、electron-vite（ビルドと開発サーバー）
- ws（CLI とオーバーレイの WebSocket 通信）
- serialport（Arduino とのシリアル通信）
- canvas-confetti（紙ふぶきの演出）
- React Bits（雷・光の筋のシェーダーを参考）
- Vitest、Testing Library、jsdom（テスト）
- npm workspaces（CLI、オーバーレイ、共有型のパッケージ管理）

### その他開発に使用したツール・サービス

- Git、GitHub、GitHub CLI（`gh`）
- GitHub Actions（Linux・macOS・Windows の自動チェック）
- GitHub Projects（issueの管理）
- ESLint、Prettier（静的解析と整形）
- Claude Code、Codex（実装とレビューの補助）
- Arduino IDE（スケッチの書き込み）
- VS Code（コーディング全般）
- Notion（アイデア、資料まとめ）
