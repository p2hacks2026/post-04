// main から届くフラッシュの合図を数える。数が増えるたびに演出をやり直す
import { useEffect, useState } from 'react';

export function useFlashTrigger(): number {
  const [flashCount, setFlashCount] = useState(0);

  useEffect(() => {
    const unsubscribe = window.overlayApi.onFlash(() => {
      setFlashCount((count) => count + 1);
    });
    // 画面が消えるときは受け取りをやめる
    return unsubscribe;
  }, []);

  return flashCount;
}
