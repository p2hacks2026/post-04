# エフェクトの効果音

このフォルダには、エフェクトごとに1つずつ、全15種類の WAV があります。ファイル名はエフェクトの登録名と同じです。たとえば `ScreenFlash.wav` は `ScreenFlash` が始まるたびに1回鳴ります。ビルドには音源も同梱されます。

## 音源を差し替える

1. 対象の WAV を同じファイル名で置き換えます。短い PCM 形式の WAV を使うと、演出が終わる前に音を鳴らし切れます。
2. リポジトリのルートで `npm run build:overlay` を実行し、オーバーレイを起動し直します。

## 音量やタイミングを変える

[effectSounds.ts](../../constants/effectSounds.ts) を編集します。

| 設定                         | 動作                                                           |
| ---------------------------- | -------------------------------------------------------------- |
| `EFFECT_SOUND_MASTER_VOLUME` | 全体の音量（0〜1）。初期値は `0.5`。                           |
| `volume`                     | エフェクトごとの音量（0〜1）。実際の音量は全体の音量との積。   |
| `muted`                      | `true` でそのエフェクトだけ消音。省略時は `false`。            |
| `delayMs`                    | 演出が始まってから音が鳴るまでの時間（ミリ秒）。省略時は `0`。 |

たとえば `ScreenFlash` の音を全体音量の半分にして、80 ミリ秒後に鳴らすには次のように設定します。

```ts
ScreenFlash: { src: screenFlash, volume: 0.5, delayMs: 80 },
```

演出が終了すると音も停止します。遅延中に演出が終了した場合は、発音の予約を取り消します。

## エフェクトと音源を追加する

1. [effectRegistry.ts](../../effects/effectRegistry.ts) にエフェクトを登録し、同じ名前の WAV をこのフォルダに置きます。
2. [effectSounds.ts](../../constants/effectSounds.ts) で `../assets/sounds/登録名.wav?no-inline` をインポートし、`EFFECT_SOUNDS` に同じ登録名と音量を追加します。

## 再生を確認する

```bash
npm run review:overlay -- --effect ScreenFlash
npm run review:overlay -- --all
```

`--effect` には確認したいエフェクトの登録名を指定します。`--all` は登録済みの全エフェクトを再生します。
