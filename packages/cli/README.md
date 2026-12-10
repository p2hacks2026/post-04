# dgit CLI（開発途中）

`dgit` は、Git のコマンドを実行し、その結果を演出サーバーへ送る CLI です。Git の実行、コミットの統計取得、ローカル WebSocket へのイベント送信、`gh` を使ったプルリクエスト作成の呼び出しまで実装されています。画面の演出は Electron 側で実装します。

## 現在できること

`packages/cli/src/index.ts` は、受け取った引数で本物の `git` を起動し、Git の入力と出力をターミナルにつなぎます。`dgit pr create` の場合だけ `gh pr create` を起動します。起動したコマンドの終了コードを引き継ぎ、起動できなかった場合はエラーを表示して終了コード `1` を返します。

たとえば、次のコマンドを実行すると、内部では `git status --short` が起動します。

```bash
./node_modules/.bin/dgit status --short
```

これは、npm が作るローカルの `dgit` コマンドです。`dgit` とだけ入力する方法は、後述の「コマンド名だけで実行する」を参照してください。

Git コマンドの終了後には `GitCommandEvent` を作り、`ws://127.0.0.1:17394` に JSON で送ります。サーバーが起動していない場合も Git の終了コードは変わりません。`dgit commit` で実際にコミットが作られた場合は、コードファイルの追加・削除行数、変更ファイル数、直近24時間の自分のコミット数、コミットメッセージ、リポジトリのルートとコミットハッシュを含めます。現在のローカルブランチ名は、取得できれば各イベントに含めます。

`commit --dry-run` は Git コマンドとして成功してもコミットを作りません。CLI は実行前後の `HEAD` を比べ、イベントに `hasCreatedCommit: false` を付けて統計を `0` にします。通常のコミットでは `hasCreatedCommit: true` です。演出側はこの値でコミット演出を出すか判断できます。

overlay と Arduino を起動している場合、成功したコミットのイベントで物理ボタンが待機状態になります。ボタンを押すと overlay が CLI を再び起動して `dgit push origin <現在のブランチ>` を実行します。CLI は通常の `dgit push` と同じように Git の終了コードと push イベントを扱います。詳しい接続・起動手順は `../overlay/README.md` を参照してください。

## 必要なもの

- Node.js と npm
- Git
- このリポジトリのルートでコマンドを実行できるターミナル
- PR 作成を使う場合は GitHub CLI（`gh`）と GitHub の認証

Node.js は TypeScript から生成した JavaScript を実行します。Git は `dgit` の内部から呼び出されます。`dgit pr create` は [GitHub CLI の `gh pr create`](https://cli.github.com/manual/gh_pr_create) に引数を渡します。`gh` がない場合は、理由を表示して終了コード `1` で終わります。

## 試し方

以下のコマンドは、すべてリポジトリのルートで実行します。

### 1. 依存パッケージを入れる

```bash
npm install
```

ルートの `package.json` は、`packages/*` を npm workspaces として登録しています。CLI の TypeScript コンパイルには、ルートの `typescript` と CLI の `@types/node` を使います。

### 2. shared と CLI をビルドする

```bash
npm run build -w @dgit/shared
npm run build -w @dgit/cli
```

`shared` の型定義を先に生成します。`-w @dgit/cli` は CLI パッケージの `build` スクリプトを指定し、`src/index.ts` などから `dist` に JavaScript を生成します。最初の `npm install` で作られた `node_modules/.bin/dgit` は、ビルド後の `dist/index.js` を指します。`dist` は生成物なので Git の管理対象から除外されています。ソースを編集した後は、該当するパッケージをもう一度ビルドしてください。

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

Git や `gh` を起動できない場合は、コマンド名を含むエラーを表示して終了コード `1` を返します。これはコマンドを起動できなかったときのエラーです。

### 6. イベントの送り先を変える

通常は自分の PC の `ws://127.0.0.1:17394` に送ります。別のテストサーバーを使う場合は、コマンド一回だけ環境変数で変更できます。

```bash
DGIT_EFFECT_WS_URL=ws://127.0.0.1:17395 ./node_modules/.bin/dgit status --short
```

送信する JSON の型は `../shared/types.ts` の `GitCommandEvent` です。通信の待ち時間は `src/effectConfig.ts` の定数で管理しています。演出サーバーがなくても Git の出力と終了コードは保たれます。

## 実際の Git リポジトリで `dgit` を使う

### 1. このプロジェクトで CLI を準備する

最初に `post-04` のルートで依存パッケージを入れ、`shared` と CLI をビルドします。次のパスはこの環境の例です。別の場所に置いた場合は、最初の `cd` を自分のパスに変えてください。

```bash
cd /home/sena/post-04
npm install
npm run build -w @dgit/shared
npm run build -w @dgit/cli
npm install
export PATH="$PWD/node_modules/.bin:$PATH"
command -v dgit
dgit --version
```

`command -v dgit` で `post-04/node_modules/.bin/dgit` へのパスが表示され、`dgit --version` で Git のバージョンが表示されれば準備完了です。`PATH` に追加されるのは**このターミナルだけ**です。新しいターミナルでは、`post-04` のルートで `export PATH="$PWD/node_modules/.bin:$PATH"` を再実行してください。ソースを変更した場合は、該当するパッケージを再ビルドします。

### 2. 作業したいリポジトリへ移動する

`dgit` は、コマンドを実行した**現在のフォルダ**で Git を動かします。以下のパスは自分の Git リポジトリの場所に置き換えてください。

```bash
cd /path/to/your-repository
dgit status --short
```

最初は `git status --short` と表示を比べると、同じリポジトリで実行できているか確認できます。`dgit` 自体の場所へ移動する必要はありません。`PATH` に登録したパスは、移動後も有効です。

### 3. 通常の Git 操作を行う

`dgit` の後ろには Git と同じ引数を渡します。次は操作例です。ファイル名とブランチ名は、実際の作業に合わせて変えてください。

| 操作               | コマンド例                           | 実際に起きること                            |
| ------------------ | ------------------------------------ | ------------------------------------------- |
| 状態を見る         | `dgit status`                        | `git status` を実行する                     |
| 変更をステージする | `dgit add src/example.ts`            | 指定したファイルを Git のステージに追加する |
| コミットする       | `dgit commit -m "feat: add example"` | ステージ済みの変更をコミットする            |
| プッシュする       | `dgit push origin feat-example`      | 指定したブランチをリモートへプッシュする    |
| 最新を取り込む     | `dgit pull origin feat-example`      | リモートの変更を取り込む                    |

`add`・`commit`・`push` などの結果は演出用イベントになります。`dgit` で実行しても、Git の標準出力と終了コードは引き継がれます。CLI のソースコードを変更した場合は、次に実行する前に CLI を再ビルドしてください。

### 4. プルリクエストを作る

PR 作成には GitHub CLI の `gh` が必要です。インストール・認証を済ませ、対象のリポジトリで実行します。

```bash
gh auth status
dgit pr create --fill
```

`dgit pr create --fill` は `gh pr create --fill` を実行し、**実際に GitHub 上へ PR を作成**します。現在の開発環境では、偽物の `gh` を使った引数とイベントの確認まで実施しました。実際の GitHub への PR 作成は未確認です。`pr create` 以外の `gh` コマンドは dgit から呼び出せません。

### 5. 演出イベントを確認する

現在は Electron の演出画面がまだないため、画面上のエフェクトは表示されません。イベントの JSON を見る場合は、**別のターミナル**で `post-04` のルートからテストサーバーを起動します。

```bash
node --input-type=module -e '
import { WebSocketServer } from "ws";
const server = new WebSocketServer({ host: "127.0.0.1", port: 17394 });
server.on("connection", (socket) => {
  socket.on("message", (data) => console.log(data.toString()));
});
console.log("waiting for dgit events...");
'
```

元のターミナルで `dgit status --short` を実行すると、テストサーバー側に `GitCommandEvent` の JSON が1行表示されます。確認後は、サーバー側のターミナルで `Ctrl+C` を押して終了します。サーバーがない場合も Git コマンドは動き、イベント送信だけが行われません。

## OS 別：新しいターミナルでも `dgit` を使う

上の `export PATH="$PWD/node_modules/.bin:$PATH"` は、実行したターミナルだけに有効です。毎回入力せずに `dgit` を使うには、**ビルド済みの `post-04/node_modules/.bin` の絶対パス**を、OS とシェルに合わせてコマンド検索先へ追加します。npm はローカルの実行コマンドを `node_modules/.bin` に置きます（[npm の説明](https://docs.npmjs.com/cli/v11/configuring-npm/folders/)）。

### Linux：zsh または Bash

`post-04` のルートで `pwd` を実行し、表示された絶対パスを確認します。zsh を使う場合は `~/.zshrc`、Bash を使う場合は `~/.bashrc` に、次の一行を追加します。パスは自分の環境に合わせてください。

```bash
export PATH="/home/sena/post-04/node_modules/.bin:$PATH"
```

このリポジトリを `/home/sena/post-04` に置いた場合の例です。新しいターミナルを開いて確認します。WSL で開発する場合も、WSL 内のシェル設定と Linux 側のパスを使います。

```bash
command -v dgit
dgit --version
```

### macOS：zsh

macOS の Terminal は標準で zsh を使います（[Apple の説明](https://support.apple.com/guide/terminal/change-the-default-shell-trml113/mac)）。`post-04` のルートで `pwd` を実行し、表示されたパスを使って `~/.zshrc` に次の一行を追加します。

```bash
export PATH="/Users/your-name/path/to/post-04/node_modules/.bin:$PATH"
```

`/Users/your-name/path/to/post-04` は例なので、実際のパスに置き換えます。新しいターミナルで `command -v dgit` と `dgit --version` を実行して確認してください。Bash を使っている場合は、利用中の Bash の起動設定に同じ一行を追加します。

### Windows：PowerShell またはコマンドプロンプト

PowerShell で `post-04` のルートへ移動し、追加すべきフォルダの絶対パスを調べます。

```powershell
Resolve-Path .\node_modules\.bin
```

Windows の「環境変数を編集」を開き、**ユーザー環境変数**の `Path` を選んで「編集」→「新規」から、表示された `C:\...\post-04\node_modules\.bin` のパスを追加します。`dgit.cmd` というファイル名までは含めません。ユーザー環境変数は、そのユーザーの新しいプロセスに渡されます（[Microsoft の説明](https://learn.microsoft.com/en-us/windows/win32/shell/user-environment-variables)）。

新しい PowerShell またはコマンドプロンプトを開いて確認します。VS Code の統合ターミナルで反映されない場合は、VS Code を再起動してから新しいターミナルを開いてください。

```powershell
Get-Command dgit
dgit --version
```

PowerShell でスクリプトの実行ポリシーによるエラーが出る場合は、npm が作る `dgit.cmd` を実行します。

```powershell
dgit.cmd --version
```

どの OS でも、リポジトリを移動した場合は登録した絶対パスを更新してください。`node_modules` を削除した場合は、プロジェクトのルートで `npm install` を再実行します。

## コードの流れ

```text
入力した引数
    ↓
process.argv.slice(2)
    ↓
通常は git、pr create は gh を spawn で起動
    ↓
コマンド終了 → GitCommandEvent を作成して WebSocket に送信
             → process.exitCode に実行したコマンドの終了コードを設定
起動できない → エラーを表示して終了コード 1 を設定
```

| コード                           | 役割                                                                                                                  |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `#!/usr/bin/env node`            | このファイルをコマンドとして実行するときに、Node.js を使う指定です。                                                  |
| `process.argv.slice(2)`          | Node.js とスクリプト自身の情報を除き、ユーザーが渡した引数を取り出します。                                            |
| `spawn(commandName, gitArgs, …)` | 別のプロセスとして Git または `gh` を起動します。                                                                     |
| `stdio: 'inherit'`               | 実行したコマンドの標準入力・標準出力・標準エラー出力を、今のターミナルにつなぎます。                                  |
| `commandProcess.on('close', …)`  | コマンドの終了を待ってイベントを作り、終了コードを受け取ります。取得した値が `null` または負数なら `1` を設定します。 |
| `commandProcess.on('error', …)`  | コマンドの起動自体に失敗したときに、理由を表示します。                                                                |

たとえば `node packages/cli/dist/index.js commit -m "test"` を実行すると、`gitArgs` は `['commit', '-m', 'test']` になります。`spawn` はその配列を Git に渡します。実際にコミットが作成されるため、仕組みを確認する際は先に `status` や `--version` を使ってください。

## ファイルの役割

| ファイル                 | 内容                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `package.json`           | パッケージ名、ビルドコマンド、`dgit` コマンドの実行先を指定します。                                    |
| `tsconfig.json`          | TypeScript の変換方法と、`src` から `dist` への出力先を指定します。                                    |
| `src/index.ts`           | Git または `gh` を起動し、結果をイベントにまとめます。                                                 |
| `src/gitStats.ts`        | コードファイルの行数、直近のコミット数、メッセージ、ブランチ名、リポジトリの場所と HEAD を取得します。 |
| `src/effectConfig.ts`    | 演出サーバーの URL と通信の待ち時間を定義します。                                                      |
| `src/sendEffectEvent.ts` | イベントをローカル WebSocket に送ります。                                                              |
| `dist/index.js`          | ビルドで作られる実行用ファイルです。直接編集しません。                                                 |

共通イベント型は `../shared/types.ts` にあり、CLI は `import type` で利用しています。

## 今後追加するもの

- Git がシグナルで終了した場合の扱い
- 作業量から演出ランクを決める処理と Electron 側の演出

現在、Git がシグナルで終了した場合は終了コード `1` として扱います。実際の GitHub への PR 作成は、`gh` が使える環境での確認が必要です。演出サーバーがなくても Git を実行でき、overlay が起動していれば push 成功時に画面の演出が発火します。
