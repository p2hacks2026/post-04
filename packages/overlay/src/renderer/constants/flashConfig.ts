/**
 * 【このファイルの役割】フラッシュ演出の「調整用の数値」をまとめる場所
 *
 * チームのルールで、時間や色などの数値をコードの中に直接書くこと（マジックナンバー）は禁止です。
 * 数値はこのように constants/ にまとめ、ここを変えるだけで見た目を調整できるようにします。
 *
 * 名前は UPPER_SNAKE_CASE（全部大文字 + アンダーバー）にします。
 *
 * ためしに数字を変えて保存してみてください。開発中ならすぐ反映されます。
 */

// 光っている時間（ミリ秒）。300 = 0.3 秒
export const FLASH_DURATION_MS = 300;

// 光の色（CSS の色の書き方なら何でもよい。例：'#ff0000' で赤）
export const FLASH_COLOR = '#ffffff';

// いちばん明るいときの濃さ（0 = 透明 〜 1 = まったく透けない）
export const FLASH_MAX_OPACITY = 0.6;

// 何回か続けて光らせるときの、1回ごとの間（ミリ秒）。constants/effectPresets.ts で使う
export const FLASH_REPEAT_INTERVAL_MS = 150;
