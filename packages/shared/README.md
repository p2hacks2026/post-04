# @dgit/shared

`@dgit/shared` は、dgit の各部分が受け渡すデータの**型**をまとめたパッケージです。現在は CLI から Electron へ WebSocket で送るコマンドイベントを定義しています。

型を共通にすると、CLI 側で作るデータと Electron 側で受け取るデータの項目名や値の種類を合わせられます。現在、このパッケージには実行用の JavaScript はありません。

## 現在の型

型の定義は `types.ts` にあります。

### `GitSubcommand`

演出の対象として識別する操作です。`add`、`commit`、`push` などの Git コマンドと、GitHub CLI で PR を作る `pr` を含みます。定義にない操作は `other` として扱います。

これは **イベントに記録する分類**です。Git に渡せるコマンドを制限するものではありません。

### `GitOperationStats`

Git 操作から得た統計情報です。

| 項目                | 型                 | 意味                         |
| ------------------- | ------------------ | ---------------------------- |
| `linesAdded`        | `number`           | 対象コードファイルの追加行数 |
| `linesDeleted`      | `number`           | 対象コードファイルの削除行数 |
| `filesChanged`      | `number`           | 対象コードファイルの変更数   |
| `branchName`        | `string`（省略可） | 現在のローカルブランチ名     |
| `commitMessage`     | `string`（省略可） | コミットメッセージ           |
| `recentCommitCount` | `number`（省略可） | 直近24時間の自分のコミット数 |

最初の 3 項目は必須です。コミット以外の操作や失敗したコミットでは、CLI はこれらに `0` を入れます。コミット成功時には `git show --numstat` の結果から、`gitStats.ts` に列挙されたコードの拡張子・ファイル名だけを集計します。README や `package-lock.json` は対象外です。`recentCommitCount` は Git の設定メールアドレスと一致するコミットを、すべてのローカル参照から数えます。

### `GitCommandEvent`

CLI が Git の実行結果をまとめるイベントです。

| 項目               | 型                  | 意味                                        |
| ------------------ | ------------------- | ------------------------------------------- |
| `subcommand`       | `GitSubcommand`     | 実行した操作の分類                          |
| `success`          | `boolean`           | 実行した Git または `gh` が成功したかどうか |
| `stats`            | `GitOperationStats` | その操作の統計情報                          |
| `hasCreatedCommit` | `boolean`（省略可） | `commit` が実際にコミットを作成したか       |
| `repositoryPath`   | `string`（省略可）  | コミットしたリポジトリのルートディレクトリ  |
| `commitHash`       | `string`（省略可）  | 作成したコミットのハッシュ                  |

`success` は起動したコマンドの終了コードが `0` かどうかを表します。`commit --dry-run` は `success: true` でも、`HEAD` が変わらないので `hasCreatedCommit: false` になります。コミット以外の操作では `hasCreatedCommit` を省略します。`repositoryPath` と `commitHash` は実際にコミットを作成した場合だけ付けます。overlay はこの2項目と `stats.branchName` を使い、物理ボタンで push する対象を記憶します。

イベントの形は次のようになります。数値とメッセージは説明用の例です。

```json
{
  "subcommand": "commit",
  "success": true,
  "hasCreatedCommit": true,
  "repositoryPath": "/home/user/project",
  "commitHash": "a45049f7791dd645e23bd3574d9f31719b70310d",
  "stats": {
    "linesAdded": 12,
    "linesDeleted": 3,
    "filesChanged": 2,
    "branchName": "feat-example",
    "commitMessage": "feat: add example",
    "recentCommitCount": 2
  }
}
```

## CLI からの使い方

CLI は次のように、パッケージ名を使って型を読み込みます。

```ts
import type { GitCommandEvent } from '@dgit/shared';
```

`import type` は TypeScript の型だけを読み込みます。ビルド後の JavaScript には残らず、実行時に `@dgit/shared` のコードを呼び出すこともありません。型チェックは開発中に項目の不足や型の違いを見つけるためのものです。受信した JSON の内容を実行時に検証する機能ではありません。

## ビルド方法

リポジトリのルートで実行します。

```bash
npm install
npm run build -w @dgit/shared
```

`tsconfig.json` の `emitDeclarationOnly` により、`types.ts` から `dist/types.d.ts` が生成されます。`package.json` の `types` は、その生成先を指しています。`dist` は生成物なので Git の管理対象から除外されています。

`types.ts` を変更したときは shared を再ビルドしてください。その後、CLI もビルドすると、変更後の型との一致を確認できます。

```bash
npm run build -w @dgit/shared
npm run build -w @dgit/cli
```

## 現在の実装範囲

CLI は `GitCommandEvent` を作り、ローカル WebSocket に JSON で送ります。コミット成功時にはコードファイルの行数・直近コミット数・リポジトリの場所・コミットハッシュを付け、`dgit pr create` の結果は `pr` イベントとして送ります。Electron はイベントを受信し、実際に作成されたコミットなら Arduino へ `READY` を送ります。Arduino から `PUSHED` が届くと、保存した対象で CLI を起動します。型は TypeScript のビルド時に確認されます。Electron は受信した JSON の基本的な形と、物理ボタンに必要な項目を実行時にも確認します。
