/**
 * 【このファイルの役割】IPC の「チャンネル名」をまとめる場所
 *
 * IPC（main と画面のやり取り）では、メッセージに名前をつけて送ります。
 * 送る側と受け取る側で名前が1文字でも違うと届かないので、
 * 文字列を直接書かずに、ここの定数を使います。
 *
 * 新しい合図を足すときは、ここに1行足してください。
 * 名前は「種類:内容」の形にしています（例：'git:command-event'）。
 */
export const IPC_CHANNELS = {
  // dgit（CLI）から git コマンドの結果が届いたことを、画面に知らせる合図
  GIT_COMMAND_EVENT: 'git:command-event',
  // 画面から main に「いまの画面を撮って」と頼む合図（画面揺れの演出で使う）
  SCREEN_CAPTURE: 'screen:capture',
  // 目視レビューで、画面側のイベント受信準備が終わったことを main に知らせる。
  VISUAL_REVIEW_READY: 'visual-review:ready',
  VISUAL_REVIEW_PLAY_EFFECT: 'visual-review:play-effect',
  VISUAL_REVIEW_EFFECT_FINISHED: 'visual-review:effect-finished',
  VISUAL_REVIEW_PREVIEW: 'visual-review:preview',
} as const; // as const … 中身を書きかえられないようにする（型も文字列そのものになる）
