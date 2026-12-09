/**
 * 【このファイルの役割】画面全体を一瞬光らせる演出の部品（コンポーネント）
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回光るか」は書きません。
 * （何回光るかは constants/effectPresets.ts、いつ光るかは constants/effectRules.ts で決める）
 *
 * 動き：
 *   1. EffectLayer から、再生1回ごとにこの部品が1つ作られる
 *   2. 画面全体を覆う白い板を描く
 *   3. ScreenFlash.css のアニメーションで、板がだんだん透明になる
 *   4. アニメーションが終わったら onFinish を呼ぶ → 一覧から消えて、画面からなくなる
 *
 * くり返し（n 回）や重ねがけは、hooks/useEffectPlays.ts と effects/EffectLayer.tsx がやるので、
 * この部品は気にしなくてよい。
 *
 * 色・時間・濃さは constants/flashConfig.ts から読み込んでいます（ここに数値は書かない）。
 *
 * 部品の名前とファイル名は PascalCase（単語の頭を大文字）にします。
 * 新しい演出を作るときは、このファイルをお手本にしてください。
 */
import type { CSSProperties } from 'react';
import { FLASH_COLOR, FLASH_DURATION_MS, FLASH_MAX_OPACITY } from '../../constants/flashConfig';
import type { EffectProps } from '../effectTypes';
import './ScreenFlash.css';

function ScreenFlash({ onFinish }: EffectProps) {
  // 設定ファイルの値を、この板の見た目（style）に入れる
  const style = {
    backgroundColor: FLASH_COLOR, // 板の色
    animationDuration: `${FLASH_DURATION_MS}ms`, // 消えるまでの時間
    '--flash-max-opacity': FLASH_MAX_OPACITY, // CSS 側で使う「最初の濃さ」
  } as CSSProperties;

  // アニメーションが終わったら onFinish を呼ぶ → 一覧から消える
  return <div className="screen-flash" style={style} onAnimationEnd={onFinish} />;
}

export default ScreenFlash;
