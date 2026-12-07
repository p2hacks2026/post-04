/**
 * 【このファイルの役割】main から届く「フラッシュして」の合図を受け取るフック
 *
 * フック（hook）は、React の部品で使い回せる処理のことです。名前は use で始めます。
 *
 * このフックは「合図が何回届いたか」を数えて返します。
 *   - 最初は 0
 *   - 合図が届くたびに 1, 2, 3 … と増える
 * 数が増えると、このフックを使っている部品（ScreenFlash）が描き直されます。
 *
 * 使い方：
 *   const flashCount = useFlashTrigger();
 */
import { useEffect, useState } from 'react';

export function useFlashTrigger(): number {
  // useState … 部品が覚えておく値。setFlashCount で変えると画面が描き直される
  const [flashCount, setFlashCount] = useState(0);

  // useEffect … 部品が画面に出たときに1回だけ動く処理（[] を渡しているため）
  useEffect(() => {
    // preload.ts の窓口を使って、合図の受け取りを始める
    const unsubscribe = window.overlayApi.onFlash(() => {
      // count + 1 で、前の値から1つ増やす
      setFlashCount((count) => count + 1);
    });

    // return した関数は、部品が画面から消えるときに呼ばれる（後片付け）
    // ここでは受け取りをやめている
    return unsubscribe;
  }, []);

  return flashCount;
}
