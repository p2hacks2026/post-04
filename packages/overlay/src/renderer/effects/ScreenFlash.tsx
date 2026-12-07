// 画面全体を一瞬光らせる演出
import type { CSSProperties } from 'react';
import { FLASH_COLOR, FLASH_DURATION_MS, FLASH_MAX_OPACITY } from '../constants/flashConfig';
import { useFlashTrigger } from '../hooks/useFlashTrigger';
import './ScreenFlash.css';

function ScreenFlash() {
  const flashCount = useFlashTrigger();

  // まだ一度も合図が来ていなければ何も描かない
  if (flashCount === 0) return null;

  const style = {
    backgroundColor: FLASH_COLOR,
    animationDuration: `${FLASH_DURATION_MS}ms`,
    '--flash-max-opacity': FLASH_MAX_OPACITY,
  } as CSSProperties;

  // key が変わると React が要素を作り直すので、アニメーションが最初から再生される
  return <div key={flashCount} className="screen-flash" style={style} />;
}

export default ScreenFlash;
