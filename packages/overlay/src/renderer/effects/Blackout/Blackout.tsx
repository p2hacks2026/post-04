/**
 * 【このファイルの役割】画面全体がだんだん暗くなって、また明るく戻る演出（暗転）の部品
 *
 * このファイルには「1回分の見た目」だけを書きます。「いつ・何回暗転するか」は書きません。
 * （何回暗転するかは constants/effectPresets.ts、いつ暗転するかは constants/effectRules.ts で決める）
 *
 * 動き：
 *   1. EffectLayer から、再生1回ごとにこの部品が1つ作られる
 *   2. 画面全体を覆う黒い板を、透明 → 真っ暗 へだんだん濃くする（フェードイン）
 *   3. 真っ暗のまま少し止める
 *   4. 真っ暗 → 透明 へだんだん薄くする（フェードアウト）
 *   5. 透明に戻ったら onFinish を呼ぶ → 一覧から消えて、画面からなくなる
 *
 * ScreenFlash は CSS の @keyframes で動かしていますが、暗転は「暗くなる・止まる・戻る」の
 * 3つの時間をそれぞれ設定ファイルで変えられるように、JavaScript（Web Animations API）で動かしています。
 *
 * 色・時間・濃さは同じフォルダの blackoutConfig.ts から読み込んでいます（ここに数値は書かない）。
 */
import { useEffect, useRef } from 'react';
import type { EffectProps } from '../effectTypes';
import {
  BLACKOUT_COLOR,
  BLACKOUT_FADE_IN_MS,
  BLACKOUT_FADE_OUT_MS,
  BLACKOUT_HOLD_MS,
  BLACKOUT_MAX_OPACITY,
} from './blackoutConfig';
import './Blackout.css';

function Blackout({ onFinish }: EffectProps) {
  const boardRef = useRef<HTMLDivElement>(null);

  // onFinish は再描画のたびに新しくなることがあるので、いつも最新のものを ref に入れておく
  // （hooks/useGitCommandEvent.ts、GlassShatter.tsx と同じやり方）
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    const board = boardRef.current;
    if (!board) {
      onFinishRef.current(); // 描けない環境では、何もせずすぐ終わる
      return;
    }

    // 全体の時間と、「暗くなり終わる」「明るくなり始める」が全体のどのあたりか（0 〜 1）
    const total = BLACKOUT_FADE_IN_MS + BLACKOUT_HOLD_MS + BLACKOUT_FADE_OUT_MS;
    const darkStart = BLACKOUT_FADE_IN_MS / total;
    const darkEnd = (BLACKOUT_FADE_IN_MS + BLACKOUT_HOLD_MS) / total;

    // 透明 → 真っ暗（ゆっくり始まる）→ そのまま → 透明（ゆっくり終わる）
    const animation = board.animate(
      [
        { opacity: 0, offset: 0, easing: 'ease-in' },
        { opacity: BLACKOUT_MAX_OPACITY, offset: darkStart },
        { opacity: BLACKOUT_MAX_OPACITY, offset: darkEnd, easing: 'ease-out' },
        { opacity: 0, offset: 1 },
      ],
      { duration: total, fill: 'forwards' },
    );

    // アニメーションが終わったら onFinish を呼ぶ → 一覧から消える
    animation.onfinish = () => onFinishRef.current();

    // この部品が画面から消えるとき（途中で止められたときも）、アニメーションを止める
    return () => animation.cancel();
  }, []);

  return <div ref={boardRef} className="blackout" style={{ backgroundColor: BLACKOUT_COLOR }} />;
}

export default Blackout;
