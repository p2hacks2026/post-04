# post-04 の開発指示

チーム共通の命名、保存時の整形、ブランチとコミットの規則は [CONTRIBUTING.md](CONTRIBUTING.md) に従う。

## 担当範囲

- `packages/shared` は npm workspaces で共有する TypeScript の型定義を管理する。
- `packages/cli` は Git の実行とイベント送信を担当する。`packages/overlay/src/main` は Electron のウィンドウ、WebSocket、シリアル通信を担当し、`packages/overlay/src/renderer` は React の画面演出を担当する。
- `packages/web` は Web 担当領域。共有イベントを扱う実装を追加する場合は `@dgit/shared` の型を参照する。
- `hardware/push-button/pushButton.ino` は Arduino のボタンと LED を担当する。ピン番号はスケッチ冒頭の定数に集約する。

## 実装時に守る条件

- `dgit` は Git に引数と標準入出力を渡し、取得できた終了コードをそのまま返す。Electron が起動していない場合やオフラインでも Git は通常どおり動作する。WebSocket や API の処理は `try-catch` で分離し、非同期の通信エラーも処理して、Git の実行結果に影響させない。
- CLI から Electron へはローカル WebSocket で `GitCommandEvent` を JSON として送る。`subcommand`、`success`、変更行数などの統計は [共有型](packages/shared/types.ts) に従う。`recentCommitCount` は直近 24 時間のコミット数を表す任意項目。イベントを変更するときは共有型、CLI の送信、Electron の受信時検証、演出の分岐、関連テストを確認する。
- 演出は `subcommand` で選び、成功時の演出には `success` も確認する。閾値と持続時間は既存の設定ファイルに集約する。
- シリアル通信は改行区切りとし、Electron から Arduino へ `READY`、Arduino から Electron へ `PUSHED` を送る。実際にコミットが作成されたときは対象を保存してから `READY` を送り、`PUSHED` を受けたら対象リポジトリのブランチと HEAD を確認して push する。コマンドの変更時は両側と関連テストを確認する。 [シリアル通信仕様](hardware/push-button/README.md)

## 変更後の検証

- 整形には Prettier、静的解析には ESLint を使う。整形チェックは `npm run format:check`、lint は `npm run lint` で実行する。Arduino のスケッチは両ツールの対象外。
- コード変更の一括検証は `npm run test:all:auto` を使う。画面や効果音を変更した場合は `review-overlay` スキルと [テスト手順](docs/testing.md#4-electron-で演出を目視確認する) を参照する。
