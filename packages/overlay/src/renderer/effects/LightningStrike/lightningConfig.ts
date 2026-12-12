/**
 * 【このファイルの役割】雷の演出（LightningStrike）の「調整用の数値」をまとめる場所
 *
 * チームのルールで、時間や色などの数値をコードの中に直接書くこと（マジックナンバー）は禁止です。
 * 雷の見た目や動きを変えたいときは、このファイルの数値だけを変えます。
 *
 * 見た目の初期値は、React Bits の Lightning の初期値と同じにしています。
 * （https://reactbits.dev/backgrounds/lightning）
 *
 * 名前は UPPER_SNAKE_CASE（全部大文字 + アンダーバー）にします。
 */

// ───── 見た目（シェーダーに渡す値） ─────

// 雷の色（'#rrggbb' の形で書く。例：'#ffcc00' で黄色）
export const LIGHTNING_COLOR = '#4d6bff';

// 稲妻のギザギザの細かさ（大きくすると、細かく折れ曲がる）
export const LIGHTNING_SIZE = 1;

// 中心の白い線の太さ
export const LIGHTNING_THICKNESS = 1;

// 周りの光の広がり（大きくすると、ぼんやり広く光る）
export const LIGHTNING_GLOW = 1;

// 明るさ
export const LIGHTNING_INTENSITY = 1;

// 枝分かれの多さ（0 = 枝なし 〜 1 = いちばん多い）
export const LIGHTNING_BRANCHES = 0.5;

// チカチカする強さ（0 = チカチカしない 〜 1 = いちばん強い）
export const LIGHTNING_FLICKER = 0.6;

// 稲妻がゆらゆら揺れる速さ
export const LIGHTNING_SPEED = 1;

// ───── 時間（落ちる流れ） ─────

// 稲妻が上から地面まで伸びる時間（ミリ秒）。110 = 0.11 秒
export const LIGHTNING_LEADER_MS = 110;

// 落ち始めてから消えるまでの全体の時間（ミリ秒）。この時間がたったら onFinish を呼ぶ
export const LIGHTNING_DURATION_MS = 1300;

// ───── 落ちる場所（画面に対する割合。0 〜 1） ─────

// 落ちる場所の左の限界（0.2 = 画面の左から 20% の位置）
export const LIGHTNING_STRIKE_X_MIN_RATIO = 0.2;

// 落ちる場所の右の限界（0.8 = 画面の左から 80% の位置）。MIN と MAX の間のどこかにランダムで落ちる
export const LIGHTNING_STRIKE_X_MAX_RATIO = 0.8;

// 稲妻の先が届く高さ（0.9 = 画面の上から 90% の位置。ほぼ画面の下）
export const LIGHTNING_STRIKE_Y_RATIO = 0.9;

// ───── その他 ─────

// 高解像度の画面で、canvas の細かさをどこまで上げるか（上げすぎると重くなる）
export const LIGHTNING_MAX_PIXEL_RATIO = 2;

// 何回か続けて落とすときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const LIGHTNING_REPEAT_INTERVAL_MS = 400;
