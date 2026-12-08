/**
 * 【このファイルの役割】「フラッシュするタイミング」を決めて、その回数を数えるフック
 *
 * フック（hook）は、React の部品で使い回せる処理のことです。名前は use で始めます。
 *
 * dgit（CLI）からは、git のコマンドが終わるたびに結果が届きます（add・push・status なども）。
 * その中から「push が成功したとき」だけを選んで数えます。
 *   - 最初は 0
 *   - push が成功するたびに 1, 2, 3 … と増える
 * 数が増えると、このフックを使っている部品（ScreenFlash）が描き直されて光ります。
 *
 * 光らせるタイミングを変えたいときは、下の shouldFlash だけを書きかえます。
 *
 * 使い方：
 *   const flashCount = useFlashTrigger();
 */
import { useEffect, useState } from 'react';
import type { GitCommandEvent } from '@dgit/shared';

/**
 * この結果でフラッシュするかどうか。
 *   - subcommand === 'push' … push コマンドだった
 *   - success              … git が成功した（終了コードが 0）
 */
function shouldFlash(event: GitCommandEvent): boolean {
  return event.subcommand === 'push' && event.success;

  // ▼ commit で光らせたいときは、上の return を消して、下の1行のコメントを外す
  //   - subcommand === 'commit' … commit コマンドだった
  //   - success                … git が成功した（終了コードが 0）
  //   - hasCreatedCommit       … 本当にコミットが作られた（--dry-run などでは false）
  // return event.subcommand === 'commit' && event.success && event.hasCreatedCommit === true;
}

export function useFlashTrigger(): number {
  // useState … 部品が覚えておく値。setFlashCount で変えると画面が描き直される
  const [flashCount, setFlashCount] = useState(0);

  // useEffect … 部品が画面に出たときに1回だけ動く処理（[] を渡しているため）
  useEffect(() => {
    // preload.ts の窓口を使って、dgit からの結果の受け取りを始める
    const unsubscribe = window.overlayApi.onGitCommand((event) => {
      if (shouldFlash(event)) {
        // count + 1 で、前の値から1つ増やす
        setFlashCount((count) => count + 1);
      }
    });

    // return した関数は、部品が画面から消えるときに呼ばれる（後片付け）
    // ここでは受け取りをやめている
    return unsubscribe;
  }, []);

  return flashCount;
}
