# 自動テストの実行方法と確認内容

この資料では、dgit の自動テストの実行方法と確認内容、Electron での演出レビュー、新しいエフェクトのテスト追加手順を説明します。

## 1. 準備と実行

Node.js、npm、Git を用意し、`package.json` があるリポジトリのルートで実行します。CI では Node.js 26 を使います。

```bash
npm ci
npm test
```

`npm ci` は `package-lock.json` に記録された依存関係を入れ直します。すでに `npm install` 済みなら、そのまま `npm test` を実行できます。

`npm test` の前には `pretest` が自動で動き、共有型と CLI をビルドします。その後、Vitest が `packages/cli/tests/` と `packages/overlay/tests/` の `*.test.ts` と `*.test.tsx` を実行します。最後に成功したファイル数とテスト件数が表示されます。

すべての自動チェックをまとめて実行する場合は、次のコマンドを使います。

```bash
npm run test:all:auto
```

これにはテストとカバレッジ計測、テストコード・アプリ本体の型チェック、lint、オーバーレイのビルドが含まれます。画面は開きません。CIもこのコマンドを使います。

自動チェックの後で、Electronを開いて演出も順番に目視確認する場合は次を使います。

```bash
npm run test:all
```

デスクトップ画面が必要です。自動チェックが失敗したらそこで停止し、成功した場合だけElectronを起動します。コマンド別の12ケースに続けて、登録済みエフェクトを1種類ずつ再生します。目視結果は画面を見て確認してください。

```bash
npm run test:typecheck
npm run typecheck
```

前者はテストコード、後者はアプリ本体の型を確認します。型チェックだけではテストは実行されません。

## 2. テスト環境の仕組み

[tempRepo.ts](../packages/cli/tests/helpers/tempRepo.ts) は OS の一時フォルダに新しい Git リポジトリを作り、専用の Git ユーザー名とメールアドレスを設定します。テスト用のリポジトリでは改行の自動変換、コミットへの署名、フックを無効にします。テスト後にフォルダを削除します。作業中のリポジトリやグローバル Git 設定は変更しません。

CLI のテストは、ビルド済みの `packages/cli/dist/index.js` を別プロセスで起動します。イベント送信を確認するテストだけはテスト用 WebSocket サーバーを起動します。ほかの CLI テストでは、接続できない URL を指定して演出サーバー不在を再現します。GitHub など外部のリモートへ push するテストはありません。

シリアル通信のテストでは、Arduino、push 対象の取り出し、dgit の起動をテスト用の代役に置き換えます。実際のシリアルポートは開きません。

## 3. 各テストの内容

### CLI の実動作：5 件

場所：[cli.test.ts](../packages/cli/tests/cli.test.ts)

| テスト              | 準備・操作                                                                                   | 確認する結果                                                                                                                                             |
| ------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`            | 未追跡の `sample.py` を作り、`dgit status --short` と `git status --short` を実行            | dgit の終了コードが `0`、標準出力が Git と一致する                                                                                                       |
| `commit` とイベント | 2 行の Python ファイルをステージし、テスト用 WebSocket サーバーを立てて `dgit commit` を実行 | 終了コードが `0`。イベントが commit 成功・コミット作成済みを示し、追加 2 行、変更 1 ファイル、メッセージ、リポジトリのパス、実際の HEAD のハッシュを含む |
| 演出サーバー不在    | 接続できない WebSocket URL を使って `dgit commit` を実行                                     | 終了コードが `0` で、指定したメッセージのコミットが Git 履歴に残る                                                                                       |
| `commit --dry-run`  | 既存コミットの後に変更をステージして `dgit commit --dry-run` を実行                          | 終了コードが `0` で、実行前後の HEAD のハッシュが一致する                                                                                                |
| Git コマンド失敗    | 存在しないサブコマンドを dgit に渡す                                                         | 終了コードが `1` で、Git のエラーにサブコマンド名が含まれる                                                                                              |

このファイルでは、`--dry-run` 時に送られるイベントの中身や、リモートへの push は確認していません。

### コード変更行数の集計：5 件

場所：[gitStats.test.ts](../packages/cli/tests/gitStats.test.ts)

Git の `--numstat` 形式の文字列を `parseNumstat()` に渡します。実際のコミットは作りません。

| テスト           | 入力                                        | 確認する結果                                         |
| ---------------- | ------------------------------------------- | ---------------------------------------------------- |
| 複数言語         | Python、Java、README、`package-lock.json`   | Python と Java の行数・ファイル数だけを合計する      |
| 特別なファイル名 | `Dockerfile`、`Makefile`、`App.PY`          | 拡張子のないコード用ファイルと大文字の拡張子も数える |
| 不正な行         | 画像の `-`、形式の違う行、TypeScript の変更 | 結果が壊れず、有効な TypeScript の変更だけを数える   |

空入力、CRLF、rename後のファイル名、不正な行数も確認します。不正な行数はファイル集計にも加えません。

### 物理 push の対象：5 件

場所：[physicalPush.test.ts](../packages/overlay/tests/physicalPush.test.ts)

一時リポジトリで実際にコミットを作り、保存したブランチ名と HEAD のハッシュを照合します。

| テスト             | 操作                                       | 確認する結果                                   |
| ------------------ | ------------------------------------------ | ---------------------------------------------- |
| 一度だけ取り出す   | push 対象を保存して 2 回取り出す           | 1 回目は対象、2 回目は `null` が返る           |
| 対象が変わらない   | コミット直後にブランチと HEAD を照合する   | 現在の push 対象として有効と判定する           |
| 別コミットができた | 対象を保存した後に新しいコミットを作る     | HEAD が違うため push 対象として拒否する        |
| リポジトリが消えた | 対象を保存した後に一時リポジトリを削除する | Git 情報を読めないため push 対象として拒否する |

HEADが同じでもブランチが変わった場合は、push対象として拒否することも確認します。

ここで確認するのは対象の判定までで、実際の push は行いません。

### シリアル通信：5 件

場所：[serialBridge.test.ts](../packages/overlay/tests/serialBridge.test.ts)

| テスト               | 操作                                                   | 確認する結果                                               |
| -------------------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| `READY` 送信         | 接続済みの状態で `sendReadyToArduino()` を呼ぶ         | `READY\n` が書き込まれる                                   |
| `PUSHED` と連打      | `PUSHED` を 2 回渡す。1 回目だけ待機対象を返す         | push 起動処理が 1 回だけ呼ばれる。行末の `\r` も受け付ける |
| 不要・古いメッセージ | `READY` と `PUSHED` を渡し、後者の対象判定を無効にする | `READY` は無視され、push は起動しない                      |
| 対象なし             | 待機対象がない状態で `PUSHED` を渡す                   | push は起動しない                                          |
| 未接続               | シリアルポートを未接続状態にして `READY` を要求        | ポートへの書き込みが発生しない                             |

このテストでは「対象が有効か」の判定結果を模擬します。実際のブランチ・HEAD の照合は `physicalPush.test.ts` で確認します。

### 演出ルール：3 件

場所：[effectRules.test.ts](../packages/overlay/tests/effectRules.test.ts)

| テスト      | 入力イベント                            | 確認する結果                              |
| ----------- | --------------------------------------- | ----------------------------------------- |
| push 成功   | `subcommand: 'push'`、`success: true`   | 候補に `SINGLE_PUSH_LOGO` が含まれる      |
| push 失敗   | `subcommand: 'push'`、`success: false`  | 成功用の `SINGLE_PUSH_LOGO` が選ばれない  |
| commit 成功 | `subcommand: 'commit'`、`success: true` | push 用の `SINGLE_PUSH_LOGO` が選ばれない |

これは演出の**選択ルール**のテストです。画面描画と演出終了通知はRendererのテストで確認します。実際の見た目は目視レビューで確認してください。

### WebSocket受信から物理push対象登録：7 件

場所：[effectServer.test.ts](../packages/overlay/tests/effectServer.test.ts)

テスト用WebSocketサーバーとシリアル通信のモックを使い、Arduinoなしでイベント受信後の処理を確認します。正常なコミットでは画面への通知、push対象登録、`READY`送信を確認し、dry-run・失敗・必須情報不足・不正JSON・不正な`stats`ではpush対象を登録しないことを確認します。

### Renderer の演出状態と描画

場所：[useEffectPlays.test.tsx](../packages/overlay/tests/useEffectPlays.test.tsx)、[EffectLayer.test.tsx](../packages/overlay/tests/EffectLayer.test.tsx)、[ScreenFlash.test.tsx](../packages/overlay/tests/ScreenFlash.test.tsx)

DOM 環境で、全コマンドの失敗時に演出や抽選を開始しないこと、push が同時再生の終了を待ってカットインへ進むこと、checkout と switch が先行する演出の終了後に抽選することを確認します。抽選の除外対象と、アンマウントや手動レビューの停止時に遅延予約が解除されることも確認します。

`EffectLayer` のテストでは、重ねがけとアニメーションの終了通知に加え、効果音の音量、重複防止、消音、遅延、演出終了後のフェードアウト、エラー時の動作を確認します。`ScreenFlash` のテストでは表示設定と終了通知、`GlassShatter` のテストでは最初の描画時刻が古い場合も完了することを確認します。 [発音テスト](../packages/overlay/tests/EffectLayer.test.tsx) · [GlassShatter の回帰テスト](../packages/overlay/tests/GlassShatter.test.tsx)

### 目視レビューのシナリオ：2 件

場所：[visualReviewScenarios.test.ts](../packages/overlay/tests/visualReviewScenarios.test.ts)

| テスト               | 確認する結果                                                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| サブコマンドの網羅   | `init`、`add`、`commit`、`push`、`pull`、`merge`、`checkout`、`switch`、`status`、`pr`、`other` の成功ケースが順番に1回ずつあり、最後にpush失敗がある |
| 実リポジトリ情報なし | どのサンプルイベントにも `repositoryPath` と `commitHash` が入らない                                                                                  |

## 4. Electron で演出を目視確認する

画面が使える PC で、リポジトリのルートから実行します。

| 確認したいこと                                 | コマンド                                                      |
| ---------------------------------------------- | ------------------------------------------------------------- |
| Git コマンド別の12ケースをウィンドウで再生     | `npm run review:overlay`                                      |
| 1種類の演出をウィンドウで再生                  | `npm run review:overlay -- --effect ScreenFlash`              |
| コマンド別12ケースと登録済み全エフェクトを再生 | `npm run review:overlay -- --all`                             |
| 全ケースを透過全画面で再生                     | `npm run review:overlay -- --all --fullscreen`                |
| 1種類の演出を透過全画面で再生                  | `npm run review:overlay -- --effect ScreenFlash --fullscreen` |
| GUI から演出やコマンドを選び、透過全画面で再生 | `npm run review:overlay -- --gui`                             |
| 自動チェックの後で全ケースをウィンドウで再生   | `npm run test:all`                                            |
| 自動チェックの後で全ケースを透過全画面で再生   | `npm run test:all -- --fullscreen`                            |

### 自動で順番に再生する

ウィンドウ表示では固定サイズと暗い背景を使い、左上に再生内容を表示します。`--fullscreen` を付けると、通常起動と同じくメインディスプレイを透過オーバーレイで覆い、クリックを背後のアプリに通します。全画面では再生内容がターミナルに表示されます。

コマンド別のレビューは、11種類の成功ケースと最後の push 失敗ケースを順に再生します。同時再生、順次再生、遅延予約がすべて終わってから、3秒後に次のケースへ進みます。演出が割り当てられていないケースはすぐに完了扱いになり、60秒以内に完了通知が届かない場合は終了コード `1` で止まります。 [コマンドごとの演出](../packages/overlay/README.md#2-5-どんなときに何が起きる) · [サンプルイベント](../packages/overlay/src/main/services/visualReviewScenarios.ts)

`--effect` には大文字・小文字も含めて登録名を指定します。`--all` ではコマンド別の後に全エフェクトを1種類ずつ再生します。単体再生は完了通知を受けてから次に進み、10秒以内に届かなければ終了コード `1` で止まります。正常に最後まで進むと自動で閉じます。 [演出の登録一覧](../packages/overlay/src/renderer/effects/effectRegistry.ts) · [再生間隔とタイムアウト](../packages/overlay/src/main/constants/visualReviewConfig.ts)

### push のカットインを確認する

GUI の `push / 成功` を選ぶと、`PushLogo` と `EdgeGlow` が同時に始まり、両方の終了後に `PushCutIn` が表示されます。カットインにはサンプルのブランチ・コミット件名・変更行数が表示されます。単体で再生するには `npm run review:overlay -- --effect PushCutIn --fullscreen` を実行します。

実際の push では、Electron が直前に受け取った成功 commit のブランチ名が一致すると、件名と変更統計をカットインに引き継ぎます。一致する commit がなければ、受信した push イベントで表示できる項目だけを出します。

### GUI から好きなタイミングで再生する

```bash
npm run review:overlay -- --gui
```

「演出レビュー」の操作パネルが開きます。「エフェクトを再生」は選んだエフェクトを直接1回再生し、「コマンドを再生」は選んだサンプルの成否や統計を既存の演出ルールに渡します。演出が割り当てられていないときは、パネルに「演出未設定」と表示されます。

別の再生を始めると、前の演出と効果音、その後の再生予約を取り消します。「停止」では表示中の演出と予約を消します。操作パネルを閉じるとレビューも終了します。GUI の自動テストでは、エフェクト・コマンド・停止の操作がそれぞれ正しい要求を送ることを確認します。 [GUI のテスト](../packages/overlay/tests/VisualReviewControls.test.tsx)

レビューでは実際の Git コマンドを実行せず、WebSocket サーバーや Arduino にも接続しません。`ScreenShake` と `CrtOff` では通常起動と同じ画面取得処理を使うため、OS によって画面選択や許可が表示されます。

### 新しいエフェクトを追加したとき

1. **単体再生に登録する。** 新しいコンポーネントを `EFFECT_REGISTRY` に登録すると、`--effect 登録名` や GUI で指定でき、`--all` と `npm run test:all` の目視工程にも自動で入ります。Git コマンドへの割り当ては不要です。コンポーネントは1回分を描画し、演出が終わったときに `onFinish` を1回呼びます。 [演出レジストリ](../packages/overlay/src/renderer/effects/effectRegistry.ts) · [共通の props](../packages/overlay/src/renderer/effects/effectTypes.ts)
2. **CI 用のテストを追加する。** `packages/overlay/tests/<エフェクト名>.test.tsx` を作り、先頭で `// @vitest-environment jsdom` を指定します。React Testing Library でコンポーネントを直接描画し、設定値の反映、終了前は `onFinish` が呼ばれないこと、終了イベントなどで1回呼ばれることを確認します。現在の例では `ScreenFlash` に `fireEvent.animationEnd` を送っています。ファイルを追加すれば Vitest が検出し、`npm test` と CI の `npm run test:all:auto` で実行します。 [ScreenFlash の単体テスト](../packages/overlay/tests/ScreenFlash.test.tsx) · [Vitest の設定](../vitest.config.mts)
3. **Electron で見た目を確認する。** `--effect 登録名` を実行して、アニメーションの見た目、消えるタイミング、再生後に表示が残らないことを確認します。CI で自動判定する範囲は、追加したテストに書いた期待値です。

開発中に、既存の単体テストだけを実行する例です。新しいエフェクトではファイル名を置き換えます。

```bash
npm test -- packages/overlay/tests/ScreenFlash.test.tsx
```

## 5. カバレッジを確認する

```bash
npm run test:coverage
```

テストと同時にカバレッジを計測し、結果をターミナルと `coverage/index.html` に出力します。HTML ファイルをブラウザで開くと、行ごとの実行状況を確認できます。`coverage/` は Git の管理対象から除外しています。

[設定ファイル](../vitest.config.mts)では `gitStats.ts`、`physicalPush.ts`、`effectServer.ts`、`effectRules.ts`、`EffectLayer.tsx`、`ScreenFlash.tsx`、`useEffectPlays.ts` を集計します。「All files」はこれら **7 ファイルだけ**の合計です。ターミナルの表では 100% のファイルが省略されることがありますが、HTML レポートでは個別に確認できます。

新しいエフェクトの実装もカバレッジに表示したい場合は、対象の `.tsx` ファイルを `coverage.include` に追加します。テストファイルの検出は `test.include` で行います。

`cli.test.ts` は dgit を別プロセスで起動するため、その内部コードは現在のカバレッジに含まれません。CLI の動作はテストの成否で確認します。カバレッジの数値だけでなく、失敗ケースを含む各テストの内容も合わせて確認してください。

## 6. CI での実行

[GitHub Actions の設定](../.github/workflows/test.yml)は、PR と `develop`・`main` への push で動きます。Ubuntu、macOS、Windows でそれぞれ以下を実行します。

1. `npm ci`
2. `npm run test:all:auto`（テスト・カバレッジ・型チェック・lint・ビルド）

成功した実行では、`coverage/` が `coverage-report-ubuntu-latest` など OS ごとの成果物として保存されます。

## 7. 現在確認していないこと

- GitHub など実際のリモートへの push と、ボタン押下から push 成功までの通し動作
- Arduino の配線、LED、物理ボタンのチャタリング
- Electron 画面に表示される演出の見た目と音の自動判定

これらは実機確認や今後のテスト追加で扱います。テストが通っても、上記まで確認済みという意味にはなりません。
