/**
 * 【このファイルの役割】dgit（CLI）から届く結果を受け取るフック（受け取り係）
 *
 * フック（hook）は、React の部品で使い回せる処理のことです。名前は use で始めます。
 *
 * 画面側で dgit の結果を受け取るのは、このフックだけにしています。
 * 演出ごとに受け取りの処理を書かなくてよいように、どこからでも使い回せる形にしています。
 *
 * 返すもの：
 *   - latestEvent … 最後に届いた結果（まだ何も届いていなければ null）
 *   - eventCount  … これまでに届いた回数
 *
 * 使い方：
 *   const { latestEvent } = useGitCommandEvent();
 *   // 届くたびに何かしたいときは、関数を渡す
 *   useGitCommandEvent((event) => console.log(event.subcommand));
 */
import { useEffect, useRef, useState } from 'react';
import type { GitCommandEvent } from '@dgit/shared';

export interface GitCommandEventState {
  latestEvent: GitCommandEvent | null;
  eventCount: number;
}

export function useGitCommandEvent(
  onEvent?: (event: GitCommandEvent) => void,
): GitCommandEventState {
  // useState … 部品が覚えておく値。変えると画面が描き直される
  const [state, setState] = useState<GitCommandEventState>({ latestEvent: null, eventCount: 0 });

  // 渡された関数を覚えておく箱。いつも最新の関数を呼べるように、描き直すたびに入れかえる
  // （useRef の中身を変えても、画面は描き直されない）
  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  });

  // 部品が画面に出たときに1回だけ、受け取りを始める（[] を渡しているため）
  useEffect(() => {
    // preload.ts の窓口を使う。戻り値は「受け取りをやめる関数」
    const unsubscribe = window.overlayApi.onGitCommand((event) => {
      setState((prev) => ({ latestEvent: event, eventCount: prev.eventCount + 1 }));
      onEventRef.current?.(event);
    });

    // 部品が画面から消えるときに、受け取りをやめる（後片付け）
    return unsubscribe;
  }, []);

  return state;
}
