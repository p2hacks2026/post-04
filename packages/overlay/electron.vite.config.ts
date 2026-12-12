/**
 * 【このファイルの役割】ビルドの設定（electron-vite に「どこに何があるか」を教える）
 *
 * Electron アプリは3つの部分でできていて、それぞれ別々にビルドします。
 *   - main     … パソコン側の本体        → src/main/index.ts
 *   - preload  … main と画面の窓口        → src/main/preload.ts
 *   - renderer … 画面（React）            → src/renderer/index.html
 *
 * ビルドすると out/main, out/preload, out/renderer にそれぞれ出力されます。
 *
 * ※ チームのディレクトリ構成（src/main と src/renderer の2つだけ）に合わせるため、
 *   preload は src/main/ の中に置いています。
 */
import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        input: resolve(__dirname, 'src/main/index.ts'),
      },
    },
  },
  preload: {
    build: {
      rollupOptions: {
        input: resolve(__dirname, 'src/main/preload.ts'),
      },
    },
  },
  renderer: {
    // 画面のファイルが置いてあるフォルダ
    root: resolve(__dirname, 'src/renderer'),
    build: {
      rollupOptions: {
        input: resolve(__dirname, 'src/renderer/index.html'),
      },
    },
    // React を使えるようにするプラグイン
    plugins: [react()],
  },
});
