/**
 * 【このファイルの役割】画面のいちばん外側の部品（コンポーネント）
 *
 * useEffectPlays が、dgit の結果と対応表（constants/effectRules.ts）を見て、
 * 「いま再生中の演出の一覧」を作ってくれます。
 * それを EffectLayer に渡すと、演出が重なって表示されます。
 *
 * 新しい演出を足しても、このファイルを変える必要はありません。
 *   1. effects/ に部品を作る（例：RainbowGrass.tsx。終わったら onFinish を呼ぶ）
 *   2. effects/effectRegistry.ts に登録する
 *   3. constants/effectPresets.ts に、何回・どのくらいの間で出すかをプリセットとして書く
 *   4. constants/effectRules.ts に、いつそのプリセットを出すかを書く
 */
import { useEffect, useRef, useState } from 'react';
import type { GitCommandEvent } from '@dgit/shared';
import { EFFECT_RULES } from './constants/effectRules';
import EffectLayer from './effects/EffectLayer';
import type { EffectName } from './effects/effectRegistry';
import { useEffectPlays } from './hooks/useEffectPlays';
import './styles/visualReview.css';

const query = new URLSearchParams(window.location.search);
const isVisualReview = query.get('visualReview') === '1';
const isVisualReviewFullscreen = query.get('visualReviewFullscreen') === '1';
const isVisualReviewGui = query.get('visualReviewGui') === '1';
const notifyReviewFinished = () => window.overlayApi.notifyVisualReviewEffectFinished();
const visualReviewEvent: GitCommandEvent = {
  subcommand: 'commit',
  success: true,
  stats: {
    linesAdded: 0,
    linesDeleted: 0,
    filesChanged: 0,
    commitMessage: 'Visual review',
  },
};

function App() {
  const [reviewEffect, setReviewEffect] = useState<{
    id: number;
    name: EffectName;
    playing: boolean;
  } | null>(null);
  const [reviewPlaybackVersion, setReviewPlaybackVersion] = useState(0);
  const nextReviewId = useRef(0);
  const { activePlays, finishPlay, latestEvent, resetPlays } = useEffectPlays({
    replaceOnEvent: isVisualReviewGui,
    onPlaybackIdle: isVisualReview && !isVisualReviewGui ? notifyReviewFinished : undefined,
    onEvent: isVisualReview
      ? () => {
          setReviewEffect(null);
          if (isVisualReviewGui) setReviewPlaybackVersion((version) => version + 1);
        }
      : undefined,
  });
  const hasConfiguredEffect =
    latestEvent !== null && EFFECT_RULES.some((rule) => rule.when(latestEvent));

  useEffect(() => {
    if (!isVisualReview) return;
    const unsubscribe = window.overlayApi.onVisualReviewEffect((name) => {
      if (isVisualReviewGui) {
        resetPlays();
        setReviewPlaybackVersion((version) => version + 1);
      }
      setReviewEffect(name === null ? null : { id: --nextReviewId.current, name, playing: true });
    });
    window.overlayApi.notifyVisualReviewReady();
    return unsubscribe;
  }, [resetPlays]);

  function finishReviewEffect(id: number) {
    if (!reviewEffect?.playing || reviewEffect.id !== id) return;
    setReviewEffect({ ...reviewEffect, playing: false });
    notifyReviewFinished();
  }

  const reviewPlays = reviewEffect?.playing
    ? [{ id: reviewEffect.id, name: reviewEffect.name, event: visualReviewEvent }]
    : [];

  return (
    // overlay-root は画面全体を覆う透明な箱（styles/global.css で指定）
    <div className="overlay-root">
      <EffectLayer
        key={reviewPlaybackVersion}
        activePlays={reviewEffect ? reviewPlays : activePlays}
        onFinish={reviewEffect ? finishReviewEffect : finishPlay}
      />
      {isVisualReview && !isVisualReviewFullscreen && (
        <div className="visual-review-panel" data-testid="visual-review-panel" aria-live="polite">
          <strong>演出の目視レビュー</strong>
          {reviewEffect ? (
            <>
              <span>単体再生 / {reviewEffect.name}</span>
              <span>{reviewEffect.playing ? '再生中' : '再生完了'}</span>
            </>
          ) : latestEvent ? (
            <>
              <span>
                {latestEvent.subcommand} / {latestEvent.success ? '成功' : '失敗'}
              </span>
              <span>{hasConfiguredEffect ? '演出あり' : '演出未設定'}</span>
            </>
          ) : (
            <span>再生の準備中…</span>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
