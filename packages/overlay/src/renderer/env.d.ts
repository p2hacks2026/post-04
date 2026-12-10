/**
 * 【このファイルの役割】TypeScript に「こういうものがあるよ」と教える型のファイル
 *
 * このファイルは実行されません。型チェックとエディタの補完のためだけにあります。
 *
 *   - vite/client … CSS などを import してもエラーにならないようにする
 *   - window.overlayApi … preload.ts で渡した窓口の型。
 *     これがあるので、画面側で window.overlayApi. と打つと候補が出る
 */
/// <reference types="vite/client" />

import type { OverlayApi } from '../main/preload';

declare global {
  interface Window {
    overlayApi: OverlayApi;
  }
}
