# @dgit/shared

`@dgit/shared` は、dgit の各部分が受け渡すデータの**型**をまとめたパッケージです。現在は CLI から Electron へ送る予定の Git コマンドイベントを定義しています。

型を共通にすると、CLI 側で作るデータと Electron 側で受け取るデータの項目名や値の種類を合わせられます。現在、このパッケージには実行用の JavaScript はありません。

## 現在の型

型の定義は `types.ts` にあります。

### `GitSubcommand`

演出の対象として識別する Git のサブコマンドです。`add`、`commit`、`push` などを含みます。定義にないサブコマンドは `other` として扱います。

これは **イベントに記録する分類**です。Git に渡せるコマンドを制限するものではありません。

### `GitOperationStats`

Git 操作から得た統計情報です。

| 項目            | 型                 | 意味                 |
| --------------- | ------------------ | -------------------- |
| `linesAdded`    | `number`           | 追加された行数       |
| `linesDeleted`  | `number`           | 削除された行数       |
| `filesChanged`  | `number`           | 変更されたファイル数 |
| `branchName`    | `string`（省略可） | 対象のブランチ名     |
| `commitMessage` | `string`（省略可） | コミットメッセージ   |

最初の 3 項目は必須です。まだ統計を取得していない操作では、CLI はこれらに `0` を入れます。`branchName` と `commitMessage` は、取得できない場合には含めなくて構いません。

### `GitCommandEvent`

CLI が Git の実行結果をまとめるイベントです。

| 項目         | 型                  | 意味                   |
| ------------ | ------------------- | ---------------------- |
| `subcommand` | `GitSubcommand`     | 実行した操作の分類     |
| `success`    | `boolean`           | Git が成功したかどうか |
| `stats`      | `GitOperationStats` | その操作の統計情報     |

イベントの形は次のようになります。これは**形式の例**であり、現在の CLI がこの行数を計算しているわけではありません。

```json
{
  "subcommand": "commit",
  "success": true,
  "stats": {
    "linesAdded": 12,
    "linesDeleted": 3,
    "filesChanged": 2,
    "branchName": "feat-example",
    "commitMessage": "feat: add example"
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

CLI は `GitCommandEvent` の形でデータを作るところまで実装中です。現在の統計値は `0` で、WebSocket での送信や実際の変更行数の計算はまだありません。Electron と Arduino の実装も、この型の利用はこれからです。
