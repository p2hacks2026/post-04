/**
 * 【このファイルの役割】画面全体を一瞬光らせる演出の部品（コンポーネント）
 *
 * 動き：
 *   1. useFlashTrigger で、合図が何回届いたか（flashCount）を受け取る
 *   2. 合図が来るたびに、画面全体を覆う白い板を描く
 *   3. ScreenFlash.css のアニメーションで、板がだんだん透明になって消える
 *
 * 色・時間・濃さは constants/flashConfig.ts から読み込んでいます（ここに数値は書かない）。
 *
 * 部品の名前とファイル名は PascalCase（単語の頭を大文字）にします。
 */
import type { CSSProperties } from 'react';
import { FLASH_COLOR, FLASH_DURATION_MS, FLASH_MAX_OPACITY } from '../constants/flashConfig';
import { useFlashTrigger } from '../hooks/useFlashTrigger';
import './ScreenFlash.css';

function ScreenFlash() {
  const flashCount = useFlashTrigger();

  // まだ一度も合図が来ていなければ、何も描かない（null を返すと何も出ない）
  if (flashCount === 0) return null;

  // 設定ファイルの値を、この板の見た目（style）に入れる
  const style = {
    backgroundColor: FLASH_COLOR, // 板の色
    animationDuration: `${FLASH_DURATION_MS}ms`, // 消えるまでの時間
    '--flash-max-opacity': FLASH_MAX_OPACITY, // CSS 側で使う「最初の濃さ」
  } as CSSProperties;

  // ポイント：key={flashCount}
  // key が変わると、React は板を「新しく作り直す」。
  // そのおかげで、続けて commit しても毎回アニメーションが最初から再生される。
  return <div key={flashCount} className="screen-flash" style={style} />;
}

export default ScreenFlash;
