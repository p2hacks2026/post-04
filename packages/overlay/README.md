# overlay（画面演出アプリ）

パソコンの画面全体に **透明なウィンドウ** をかぶせて、その上に演出を出すアプリです。
Electron + React + TypeScript で作っています。

- 透明なので、ふだんは何も見えません
- クリックは下のアプリにそのまま届くので、作業のじゃまになりません
- 今はテストとして「**エンターを押すと画面が一瞬白く光る**」機能だけが入っています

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

### 3. エンターを押してみる

どのアプリでもいいので、エンターを押すと画面が光ります。
止めるときは、ターミナルで `Ctrl + C` を押します。

> **Mac の人へ**：最初の起動で「アクセシビリティ」の許可を求められます。
> 「システム設定 → プライバシーとセキュリティ → アクセシビリティ」で **Electron** をオンにして、起動し直してください。
> これがないと、他のアプリで押したキーを受け取れません。

---

## しくみ（エンターを押してから光るまで）

```
キーボード
   ↓  エンターが押された！
[main]     services/keyboardHook.ts   … キー入力を見張る
   ↓  IPC で「光って」と送る
[preload]  preload.ts                  … main と画面の窓口
   ↓
[画面]     hooks/useFlashTrigger.ts    … 合図を受け取る
   ↓
[画面]     effects/ScreenFlash.tsx     … 画面が光る ✨
```

Electron は、大きく 2 つの部分に分かれています。

| 部分         | 何をするところ？                                                        | フォルダ        |
| ------------ | ----------------------------------------------------------------------- | --------------- |
| **main**     | パソコン側の仕事（ウィンドウを作る、キー入力・WebSocket・シリアル通信） | `src/main/`     |
| **renderer** | 画面に映るところ（React で作る）                                        | `src/renderer/` |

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
    │   └── services/
    │       └── keyboardHook.ts  キー入力の見張り（テスト用）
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

| 作りたいもの                   | 置く場所                   |
| ------------------------------ | -------------------------- |
| 新しい演出                     | `src/renderer/effects/`    |
| 演出の時間・色・閾値などの数値 | `src/renderer/constants/`  |
| WebSocket・シリアル通信        | `src/main/services/`       |
| main ↔ 画面でやり取りする名前  | `src/main/ipc/channels.ts` |
| CLI などと共通のデータの型     | `packages/shared/`         |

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

| やること                 | 起きること                                    |
| ------------------------ | --------------------------------------------- |
| 起動した直後             | 何も見えない（透明なウィンドウなので正常）    |
| どこかのアプリでエンター | 画面全体が白く「パッ」と光って、0.3秒で消える |
| エンターを連打           | 押すたびに光る                                |
| 光っている間にクリック   | 下のアプリにそのままクリックが届く            |
| ターミナルで `Ctrl + C`  | アプリが終わる                                |

もし Mac の許可がないと、ターミナルに次のように出て、エンターを押しても光りません。

```
[keyboardHook] アクセシビリティの許可がありません。許可してから再起動してください
```

→ 上の「Mac の人へ」の手順で許可して、もう一度起動してください。

---

## フラッシュはこうやって作った（新しい演出を作るときのお手本）

新しい演出を作るときは、この順番をまねすれば OK です。
各ファイルの中にもくわしいコメントを書いてあるので、あわせて読んでください。

```
① 数値を決める     constants/flashConfig.ts
② 合図の名前を決める ipc/channels.ts
③ 合図を送る       services/keyboardHook.ts（main 側）
④ 窓口を作る       preload.ts
⑤ 合図を受け取る   hooks/useFlashTrigger.ts（画面側）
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
  FLASH_TRIGGER: 'effect:flash-trigger',
} as const;
```

### ③ 合図を送る（`src/main/services/keyboardHook.ts`）

エンターが押されたら、`sendToOverlay()` で画面に合図を送ります。
（`sendToOverlay` は `window.ts` にある、画面へメッセージを送るための関数です）

```ts
uIOhook.on('keydown', (event) => {
  const isEnterKey = event.keycode === UiohookKey.Enter || event.keycode === UiohookKey.NumpadEnter;
  if (isEnterKey) {
    sendToOverlay(IPC_CHANNELS.FLASH_TRIGGER);
  }
});
```

作った `startKeyboardHook()` は、`src/main/index.ts` で起動時に呼んでいます。

### ④ 窓口を作る（`src/main/preload.ts`）

画面は IPC を直接さわれないので、「合図を受け取る関数」を窓口に用意して渡します。

```ts
const overlayApi = {
  onFlash: (callback: () => void): (() => void) => {
    const listener = () => callback();
    ipcRenderer.on(IPC_CHANNELS.FLASH_TRIGGER, listener);
    // 受け取りをやめる関数を返す（後片付け用）
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.FLASH_TRIGGER, listener);
    };
  },
};
```

これで、画面側から `window.overlayApi.onFlash(...)` が使えるようになります。

### ⑤ 合図を受け取る（`src/renderer/hooks/useFlashTrigger.ts`）

React のフックで合図を受け取り、届いた回数を数えます。

```ts
export function useFlashTrigger(): number {
  const [flashCount, setFlashCount] = useState(0);

  useEffect(() => {
    const unsubscribe = window.overlayApi.onFlash(() => {
      setFlashCount((count) => count + 1);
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

**エンターを押しても光らない**

- ターミナルに「アクセシビリティの許可がありません」と出ていたら、上の「Mac の人へ」を見てください
- 許可をオンにしたあとは、アプリを起動し直してください

**画面に何も出ない**
正常です。透明なウィンドウなので、演出が出るまでは何も見えません。

---

## 参考リンク

- Electron 公式（日本語）：https://www.electronjs.org/ja/docs/latest/
- main と画面のやり取り（IPC）：https://www.electronjs.org/docs/latest/tutorial/ipc
- React 公式チュートリアル（日本語）：https://ja.react.dev/learn
- electron-vite：https://electron-vite.org/
