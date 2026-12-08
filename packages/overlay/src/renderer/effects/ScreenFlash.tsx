/**
 * 【このファイルの役割】画面全体を一瞬光らせる演出の部品（コンポーネント）
 *
 * このファイルには「見た目」だけを書きます。「いつ光るか」は書きません。
 * （いつ光るかは constants/effectRules.ts の対応表で決めて、App.tsx から playCount で渡される）
 *
 * 動き：
 *   1. App.tsx から playCount（再生回数）を受け取る
 *   2. playCount が増えるたびに、画面全体を覆う白い板を描く
 *   3. ScreenFlash.css のアニメーションで、板がだんだん透明になって消える
 *
 * 色・時間・濃さは constants/flashConfig.ts から読み込んでいます（ここに数値は書かない）。
 *
 * 部品の名前とファイル名は PascalCase（単語の頭を大文字）にします。
 * 新しい演出を作るときは、このファイルをお手本にしてください。
 */
import type { CSSProperties } from 'react';
import { FLASH_COLOR, FLASH_DURATION_MS, FLASH_MAX_OPACITY } from '../constants/flashConfig';
import './ScreenFlash.css';

interface ScreenFlashProps {
  // 再生回数。増えるたびに、最初から再生し直す
  playCount: number;
}

function ScreenFlash({ playCount }: ScreenFlashProps) {
  // まだ一度も再生していなければ、何も描かない（null を返すと何も出ない）
  if (playCount === 0) return null;

  // 設定ファイルの値を、この板の見た目（style）に入れる
  const style = {
    backgroundColor: FLASH_COLOR, // 板の色
    animationDuration: `${FLASH_DURATION_MS}ms`, // 消えるまでの時間
    '--flash-max-opacity': FLASH_MAX_OPACITY, // CSS 側で使う「最初の濃さ」
  } as CSSProperties;

  // ポイント：key={playCount}
  // key が変わると、React は板を「新しく作り直す」。
  // そのおかげで、続けて再生しても毎回アニメーションが最初から始まる。
  return <div key={playCount} className="screen-flash" style={style} />;
}

export default ScreenFlash;
