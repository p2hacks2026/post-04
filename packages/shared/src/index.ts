/**
 * 【このファイルの役割】CLI・Electron・Web で共通に使う「データの型」を置く場所
 *
 * dgit（CLI）から overlay（画面演出）へ送るデータの形などを、ここで1つに決めます。
 * 送る側と受け取る側が同じ型を使うので、形のずれによるバグを防げます。
 *
 * まだ中身は決まっていないので空です。決まったら、例えばこう書きます：
 *   export type EffectRank = 1 | 2 | 3 | 4 | 5;
 *   export interface CommitPayload { type: 'commit'; exitCode: number; ... }
 *
 * 使う側では：import type { CommitPayload } from '@post-04/shared';
 */
export {};
