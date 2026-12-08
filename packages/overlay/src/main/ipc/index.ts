/**
 * 【このファイルの役割】「画面から main に頼みごとをする」処理を登録する場所
 *
 * IPC には2つの向きがあります。
 *   - main → 画面：sendToOverlay() で送る（dgit の結果を画面へ渡すのはこちら。services/effectServer.ts）
 *   - 画面 → main：ここで ipcMain.handle() を登録して、答えを返す
 *
 * 今は画面から頼むことが無いので、中身は空です。
 *
 * 書き方の例（アプリのバージョンを画面に教える場合）：
 *   ipcMain.handle('app:get-version', () => app.getVersion());
 *   → preload.ts にも getVersion: () => ipcRenderer.invoke('app:get-version') を足す
 *
 * index.ts から、アプリ起動時に1回だけ呼ばれます。
 */
export function registerIpcHandlers(): void {
  // ここに ipcMain.handle(...) を足していく
}
