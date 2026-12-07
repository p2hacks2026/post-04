# dgit CLI（開発途中）

`dgit` は、Git のコマンドを実行し、その結果に応じて演出を出すための CLI です。この README は、**現在実装されている Git の呼び出し部分**を説明します。演出の通信や統計の取得は、まだ実装されていません。

## 現在できること

`packages/cli/src/index.ts` は、受け取った引数で本物の `git` を起動し、Git の入力と出力をターミナルにつなぎます。Git の終了コードを引き継ぎ、Git を起動できなかった場合はエラーを表示して終了コード `1` を返します。

たとえば、次のコマンドを実行すると、内部では `git status --short` が起動します。

```bash
./node_modules/.bin/dgit status --short
```

これは、npm が作るローカルの `dgit` コマンドです。`dgit` とだけ入力する方法は、後述の「コマンド名だけで実行する」を参照してください。

## 必要なもの

- Node.js と npm
- Git
- このリポジトリのルートでコマンドを実行できるターミナル

Node.js は TypeScript から生成した JavaScript を実行します。Git は `dgit` の内部から呼び出されます。

## 試し方

以下のコマンドは、すべてリポジトリのルートで実行します。

### 1. 依存パッケージを入れる

```bash
npm install
```

ルートの `package.json` は、`packages/cli` と `packages/shared` を npm workspaces として登録しています。CLI の TypeScript コンパイルには、ルートの `typescript` と CLI の `@types/node` を使います。

### 2. TypeScript をビルドする

```bash
npm run build -w @dgit/cli
npm install
```

`-w @dgit/cli` は、CLI パッケージの `build` スクリプトを指定します。成功すると、`src/index.ts` から `dist/index.js` が生成されます。続く `npm install` で、ローカルの `node_modules/.bin/dgit` が生成されたファイルを指すようにします。最初のインストール時に `dist/index.js` がまだなかったため、このリポジトリではビルド後にもう一度実行しました。`dist` は生成物なので Git の管理対象から除外されています。`src/index.ts` を編集した後は、もう一度ビルドしてください。

### 3. Git と出力を比べる

```bash
git status --short
./node_modules/.bin/dgit status --short
```

同じ作業ディレクトリで実行すれば、両方の表示が一致するはずです。`status` は状態を表示するだけなので、最初の確認に向いています。

### 4. コマンド名だけで実行する

```bash
export PATH="$PWD/node_modules/.bin:$PATH"
dgit --version
```

`PATH` は、ターミナルがコマンドを探す場所の一覧です。1 行目は、現在のリポジトリにある `node_modules/.bin` をその一覧に追加します。2 行目で Git のバージョンが表示されれば成功です。この設定は**今のターミナルだけ**に有効で、新しいターミナルでは再設定が必要です。ファイルは変更しません。

`export` をしなくても、`./node_modules/.bin/dgit` というパスを指定すれば実行できます。これらは開発中にローカルの CLI を試す方法で、システム全体へのインストールではありません。

### 5. 終了コードを確認する

```bash
./node_modules/.bin/dgit --version
echo $?
```

`echo $?` は、**直前のコマンド**の終了コードを表示します。成功時は `0` です。失敗も確かめる場合は、存在しない Git サブコマンドを渡し、その直後に `echo $?` を実行してください。

```bash
./node_modules/.bin/dgit this-command-does-not-exist
echo $?
```

この場合は `0` 以外の値になります。確認時には `1` が返りました。`echo $?` の前に別のコマンドを挟むと、その別のコマンドの終了コードが表示されます。

Git を起動できない場合は `dgit: Git を起動できません: ...` と表示し、終了コード `1` を返します。これは通常の Git コマンドの失敗とは別の、起動時のエラーです。

## コードの流れ

```text
入力した引数
    ↓
process.argv.slice(2)
    ↓
spawn('git', 引数, { stdio: 'inherit' })
    ↓
Git が終了 → process.exitCode に Git の終了コードを設定
Git を起動できない → エラーを表示して終了コード 1 を設定
```

| コード                      | 役割                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| `#!/usr/bin/env node`       | このファイルをコマンドとして実行するときに、Node.js を使う指定です。                              |
| `process.argv.slice(2)`     | Node.js とスクリプト自身の情報を除き、ユーザーが渡した引数を取り出します。                        |
| `spawn('git', gitArgs, …)`  | 別のプロセスとして Git を起動します。                                                             |
| `stdio: 'inherit'`          | Git の標準入力・標準出力・標準エラー出力を、今のターミナルにつなぎます。                          |
| `gitProcess.on('close', …)` | Git の終了を待ち、終了コードを受け取ります。取得した値が `null` または負数なら `1` を設定します。 |
| `gitProcess.on('error', …)` | Git の起動自体に失敗したときに、理由を表示します。                                                |

たとえば `node packages/cli/dist/index.js commit -m "test"` を実行すると、`gitArgs` は `['commit', '-m', 'test']` になります。`spawn` はその配列を Git に渡します。実際にコミットが作成されるため、仕組みを確認する際は先に `status` や `--version` を使ってください。

## ファイルの役割

| ファイル        | 内容                                                                |
| --------------- | ------------------------------------------------------------------- |
| `package.json`  | パッケージ名、ビルドコマンド、`dgit` コマンドの実行先を指定します。 |
| `tsconfig.json` | TypeScript の変換方法と、`src` から `dist` への出力先を指定します。 |
| `src/index.ts`  | 現在の CLI 本体です。Git を起動します。                             |
| `dist/index.js` | ビルドで作られる実行用ファイルです。直接編集しません。              |

共通イベント型は `../shared/types.ts` にありますが、現段階の CLI はまだ利用していません。

## 今後追加するもの

- Git がシグナルで終了した場合の扱い
- Git の実行結果を共通イベント型にまとめ、Electron に送る処理
- コミットの変更行数や作業量に応じた演出ランクの計算

現在、Git がシグナルで終了した場合は終了コード `1` として扱います。演出サーバーがなくても Git を実行できる構成ですが、演出そのものはまだ発火しません。
