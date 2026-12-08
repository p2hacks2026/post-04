# overlay（画面演出アプリ）

パソコンの画面全体に **透明なウィンドウ** をかぶせて、その上に演出を出すアプリです。
Electron + React + TypeScript で作っています。

- 透明なので、ふだんは何も見えません
- クリックは下のアプリにそのまま届くので、作業のじゃまになりません
- 今は「**dgit で commit すると、画面が一瞬白く光る**」機能だけが入っています

---

## まず動かしてみる（3ステップ）

### 1. 必要なものを入れる（最初の1回だけ）

`post-04/`（いちばん上のフォルダ）で実行します。

```bash
npm install
```

### 2. 起動する

```bash
npm run dev:overlay
```

### 3. commit してみる

overlay を起動したまま、**別のターミナル**で dgit を使って commit すると、画面が光ります。

```bash
dgit commit -m "feat: test"
```

dgit の準備のしかたは `packages/cli/README.md` を見てください。
dgit がまだ使えないときは、下の「[dgit なしで試す](#dgit-なしで試す)」の方法で試せます。

止めるときは、overlay を起動したターミナルで `Ctrl + C` を押します。

---

## しくみ（commit してから光るまで）

```
dgit commit（CLI）
   ↓  WebSocket で結果（JSON）を送る … ws://127.0.0.1:17394
[main]     services/effectServer.ts   … 結果を受け取る
   ↓  IPC で画面へ渡す
[preload]  preload.ts                  … main と画面の窓口
   ↓
[画面]     hooks/useFlashTrigger.ts    … 「commit できた」ときだけ数える
   ↓
[画面]     effects/ScreenFlash.tsx     … 画面が光る ✨
```

dgit から届く結果は、たとえばこんな形です（型は `packages/shared/types.ts` の `GitCommandEvent`）。

```json
{
  "subcommand": "commit",
  "success": true,
  "hasCreatedCommit": true,
  "stats": { "linesAdded": 12, "linesDeleted": 3, "filesChanged": 2 }
}
```

dgit は `add` や `status` などでも結果を送ってきます。光るのは、次の3つがそろったときだけです。

- `subcommand` が `"commit"`
- `success` が `true`（git が成功した）
- `hasCreatedCommit` が `true`（本当にコミットができた。`--dry-run` では `false`）

Electron は、大きく 2 つの部分に分かれています。

| 部分         | 何をするところ？                                              | フォルダ        |
| ------------ | ------------------------------------------------------------- | --------------- |
| **main**     | パソコン側の仕事（ウィンドウを作る、WebSocket・シリアル通信） | `src/main/`     |
| **renderer** | 画面に映るところ（React で作る）                              | `src/renderer/` |

安全のため、画面からはパソコンの機能を直接さわれません。
そのため **preload** という「窓口」を通して、決めた機能だけを画面に渡しています。

---

## フォルダとファイルの役割

```
packages/overlay/
├── package.json             使うライブラリとコマンドの一覧
├── tsconfig.json            TypeScript の設定
├── electron.vite.config.ts  ビルドの設定（main・preload・画面の場所）
└── src/
    ├── main/                ── パソコン側 ──
    │   ├── index.ts         アプリの入り口（起動と終了）
    │   ├── window.ts        透明ウィンドウを作る / 画面へメッセージを送る
    │   ├── preload.ts       画面に渡す機能の窓口（window.overlayApi）
    │   ├── ipc/
    │   │   ├── index.ts     画面から頼まれたときの処理を登録する場所
    │   │   └── channels.ts  IPC のチャンネル名（定数）
    │   ├── constants/
    │   │   └── effectServerConfig.ts  WebSocket の待ち受け場所（ポート番号など）
    │   └── services/
    │       └── effectServer.ts  dgit からの結果を受け取る WebSocket サーバー
    │
    └── renderer/            ── 画面側（React）──
        ├── index.html       画面の土台
        ├── main.tsx         React を起動する
        ├── App.tsx          画面のいちばん外側。演出はここに置く
        ├── env.d.ts         window.overlayApi の型
        ├── components/      ふつうの部品
        ├── effects/         演出の部品（ScreenFlash.tsx など）
        ├── hooks/           使い回す処理（useFlashTrigger.ts など）
        ├── constants/       調整用の数値（flashConfig.ts など）
        └── styles/          全体の CSS
```

### 迷ったらここに置く

| 作りたいもの                      | 置く場所                   |
| --------------------------------- | -------------------------- |
| 新しい演出                        | `src/renderer/effects/`    |
| 演出の時間・色・閾値などの数値    | `src/renderer/constants/`  |
| WebSocket・シリアル通信           | `src/main/services/`       |
| main 側の設定値（ポート番号など） | `src/main/constants/`      |
| main ↔ 画面でやり取りする名前     | `src/main/ipc/channels.ts` |
| CLI などと共通のデータの型        | `packages/shared/types.ts` |

---

## 光り方を変えてみる

`src/renderer/constants/flashConfig.ts` の数字を変えて保存するだけです。

```ts
export const FLASH_DURATION_MS = 300; // 光っている時間（ミリ秒）
export const FLASH_COLOR = '#ffffff'; // 光の色
export const FLASH_MAX_OPACITY = 0.6; // いちばん明るいときの濃さ（0〜1）
```

数値はコードの中に直接書かず、このように `constants/` にまとめます（チームのルールです）。

---

## 実行の例：フラッシュを動かしてみる

### 起動するとどうなる？

```bash
npm run dev:overlay
```

ターミナルには、だいたい次のように出ます（バージョンなどで少し違うことがあります）。

```
vite v8.x.x building ssr environment for development...
✓ built in 40ms
dev server running for the electron renderer process at:
  ➜  Local:   http://localhost:5173/
start electron app...
```

`start electron app...` が出たら起動完了です。

そのあと、次の1行が出ていれば、dgit からの結果を待っている状態です。

```
[effectServer] ws://127.0.0.1:17394 で待っています
```

| やること                          | 起きること                                    |
| --------------------------------- | --------------------------------------------- |
| 起動した直後                      | 何も見えない（透明なウィンドウなので正常）    |
| `dgit commit -m "..."` でコミット | 画面全体が白く「パッ」と光って、0.3秒で消える |
| 続けて commit する                | コミットするたびに光る                        |
| `dgit add` や `dgit status`       | 光らない                                      |
| commit に失敗した・`--dry-run`    | 光らない                                      |
| 光っている間にクリック            | 下のアプリにそのままクリックが届く            |
| overlay のターミナルで `Ctrl + C` | アプリが終わる                                |

### dgit なしで試す

dgit がまだ使えないときは、dgit と同じ形の JSON を自分で送って試せます。
overlay を起動したまま、別のターミナルで `post-04/` から実行してください。

```bash
node -e "const WebSocket = require('ws'); const socket = new WebSocket('ws://127.0.0.1:17394'); socket.on('open', () => { socket.send(JSON.stringify({ subcommand: 'commit', success: true, hasCreatedCommit: true, stats: { linesAdded: 1, linesDeleted: 0, filesChanged: 1 } })); socket.close(); });"
```

画面が光れば成功です。`subcommand` を `'add'` に変えて送ると、光らないことも確かめられます。

---

## フラッシュはこうやって作った（新しい演出を作るときのお手本）

新しい演出を作るときは、この順番をまねすれば OK です。
各ファイルの中にもくわしいコメントを書いてあるので、あわせて読んでください。

```
① 数値を決める     constants/flashConfig.ts
② 合図の名前を決める ipc/channels.ts
③ 合図を送る       services/effectServer.ts（main 側）
④ 窓口を作る       preload.ts
⑤ 合図を受け取る   hooks/useFlashTrigger.ts（画面側。光るタイミングもここで決める）
⑥ 見た目を作る     effects/ScreenFlash.tsx + ScreenFlash.css
⑦ 画面に置く       App.tsx
```

### ① 数値を決める（`src/renderer/constants/flashConfig.ts`）

演出で使う数値を先に決めて、ここにまとめます。名前は `UPPER_SNAKE_CASE` です。

```ts
export const FLASH_DURATION_MS = 300;
export const FLASH_COLOR = '#ffffff';
export const FLASH_MAX_OPACITY = 0.6;
```

### ② 合図の名前を決める（`src/main/ipc/channels.ts`）

main から画面へ送るメッセージの名前です。送る側と受け取る側で同じ定数を使うので、打ち間違えが起きません。

```ts
export const IPC_CHANNELS = {
  GIT_COMMAND_EVENT: 'git:command-event',
} as const;
```

### ③ 合図を送る（`src/main/services/effectServer.ts`）

dgit から結果が届いたら、`sendToOverlay()` で画面にそのまま渡します。
（`sendToOverlay` は `window.ts` にある、画面へメッセージを送るための関数です）

```ts
server = new WebSocketServer({ host: EFFECT_SERVER_HOST, port: EFFECT_SERVER_PORT });

server.on('connection', (socket) => {
  socket.on('message', (data) => {
    const event = parseGitCommandEvent(data); // JSON を読んで、形を確かめる
    if (event) {
      sendToOverlay(IPC_CHANNELS.GIT_COMMAND_EVENT, event);
    }
  });
});
```

ポート番号（`17394`）は `src/main/constants/effectServerConfig.ts` にまとめてあります。
CLI 側の送り先（`packages/cli/src/effectConfig.ts`）と同じにしておく必要があります。
作った `startEffectServer()` は、`src/main/index.ts` で起動時に呼んでいます。

### ④ 窓口を作る（`src/main/preload.ts`）

画面は IPC を直接さわれないので、「結果を受け取る関数」を窓口に用意して渡します。

```ts
const overlayApi = {
  onGitCommand: (callback: (event: GitCommandEvent) => void): (() => void) => {
    const listener = (_ipcEvent: IpcRendererEvent, event: GitCommandEvent) => callback(event);
    ipcRenderer.on(IPC_CHANNELS.GIT_COMMAND_EVENT, listener);
    // 受け取りをやめる関数を返す（後片付け用）
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.GIT_COMMAND_EVENT, listener);
    };
  },
};
```

これで、画面側から `window.overlayApi.onGitCommand(...)` が使えるようになります。

### ⑤ 合図を受け取る（`src/renderer/hooks/useFlashTrigger.ts`）

React のフックで結果を受け取り、「commit できた」ときだけ回数を数えます。
光るタイミングを変えたいときは、`shouldFlash` だけを書きかえます。

```ts
function shouldFlash(event: GitCommandEvent): boolean {
  return event.subcommand === 'commit' && event.success && event.hasCreatedCommit === true;
}

export function useFlashTrigger(): number {
  const [flashCount, setFlashCount] = useState(0);

  useEffect(() => {
    const unsubscribe = window.overlayApi.onGitCommand((event) => {
      if (shouldFlash(event)) {
        setFlashCount((count) => count + 1);
      }
    });
    return unsubscribe; // 部品が消えるときに受け取りをやめる
  }, []);

  return flashCount;
}
```

### ⑥ 見た目を作る（`src/renderer/effects/ScreenFlash.tsx`）

回数が増えるたびに、画面全体を覆う板を描きます。数値は ① のファイルから読み込みます。

```tsx
function ScreenFlash() {
  const flashCount = useFlashTrigger();
  if (flashCount === 0) return null;

  const style = {
    backgroundColor: FLASH_COLOR,
    animationDuration: `${FLASH_DURATION_MS}ms`,
    '--flash-max-opacity': FLASH_MAX_OPACITY,
  } as CSSProperties;

  // key が変わると板が作り直され、アニメーションが最初から再生される
  return <div key={flashCount} className="screen-flash" style={style} />;
}
```

消えていく動きは `ScreenFlash.css` の `@keyframes` で書いています。

### ⑦ 画面に置く（`src/renderer/App.tsx`）

```tsx
<div className="overlay-root">
  <ScreenFlash />
</div>
```

---

## コマンド一覧

`post-04/`（いちばん上のフォルダ）で実行します。

| コマンド                | 何が起きる？                               |
| ----------------------- | ------------------------------------------ |
| `npm run dev:overlay`   | 開発用に起動（保存すると画面がすぐ変わる） |
| `npm run build:overlay` | 配る用にビルド（`out/` にできる）          |
| `npm run typecheck`     | 型のまちがいがないか調べる                 |
| `npm run lint`          | ESLint でコードをチェック                  |
| `npm run format`        | Prettier で見た目を整える                  |

---

## 困ったとき

**`Error: Electron uninstall` と出て起動しない**
Electron 本体のダウンロードが終わっていません。次のコマンドを実行してください。

```bash
node node_modules/electron/install.js
```

**commit しても光らない**

- overlay のターミナルに `[effectServer] ws://127.0.0.1:17394 で待っています` が出ているか確かめてください
- `演出サーバーを起動できませんでした` と出ていたら、ポート `17394` を別のアプリが使っています。overlay を二重に起動していないか確かめてください
- `git commit` ではなく `dgit commit` を使っているか確かめてください
- 「dgit なしで試す」のコマンドで光るなら、overlay は正常です。dgit 側の送り先を確かめてください

**型のエラーで `@dgit/shared` が見つからないと出る**
`@dgit/shared` の型ファイルは、ビルドしてできるものです。`npm run dev:overlay` などは自動でビルドしますが、エディタで赤線が出るときは次を実行してください。

```bash
npm run build -w @dgit/shared
```

**画面に何も出ない**
正常です。透明なウィンドウなので、演出が出るまでは何も見えません。

---

## 参考リンク

- Electron 公式（日本語）：https://www.electronjs.org/ja/docs/latest/
- main と画面のやり取り（IPC）：https://www.electronjs.org/docs/latest/tutorial/ipc
- React 公式チュートリアル（日本語）：https://ja.react.dev/learn
- electron-vite：https://electron-vite.org/
