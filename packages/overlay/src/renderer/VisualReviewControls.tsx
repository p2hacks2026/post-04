import { useState } from 'react';
import {
  VISUAL_REVIEW_SCENARIOS,
  type VisualReviewRequest,
} from '../main/services/visualReviewScenarios';
import { EFFECT_RULES } from './constants/effectRules';
import { EFFECT_REGISTRY, type EffectName } from './effects/effectRegistry';
import './styles/visualReviewControls.css';

const effectNames = Object.keys(EFFECT_REGISTRY) as EffectName[];

function VisualReviewControls() {
  const [effectName, setEffectName] = useState(effectNames[0]);
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const scenario = VISUAL_REVIEW_SCENARIOS[scenarioIndex];
  const hasEffect = EFFECT_RULES.some((rule) => rule.when(scenario.event));

  async function send(request: VisualReviewRequest, message: string) {
    setSending(true);
    try {
      await window.overlayApi.previewVisualReview(request);
      setStatus(message);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '再生要求を送れませんでした');
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="review-controls">
      <title>演出レビュー</title>
      <h1>演出レビュー</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send({ effectName }, `${effectName} の再生を送信しました`);
        }}
      >
        <label htmlFor="review-effect">エフェクト</label>
        <div className="review-controls-row">
          <select
            id="review-effect"
            value={effectName}
            onChange={(event) => setEffectName(event.target.value as EffectName)}
          >
            {effectNames.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <button type="submit" disabled={sending}>
            エフェクトを再生
          </button>
        </div>
      </form>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send(
            { scenarioIndex },
            `${scenario.event.subcommand} / ${scenario.event.success ? '成功' : '失敗'}${hasEffect ? ' を送信しました' : '（演出未設定）'}`,
          );
        }}
      >
        <label htmlFor="review-command">Git コマンドのサンプル</label>
        <div className="review-controls-row">
          <select
            id="review-command"
            value={scenarioIndex}
            onChange={(event) => setScenarioIndex(Number(event.target.value))}
          >
            {VISUAL_REVIEW_SCENARIOS.map(({ event }, index) => (
              <option key={index} value={index}>
                {event.subcommand} / {event.success ? '成功' : '失敗'}
              </option>
            ))}
          </select>
          <button type="submit" disabled={sending}>
            コマンドを再生
          </button>
        </div>
      </form>
      <footer className="review-controls-row">
        <output aria-live="polite">{status}</output>
        <button
          type="button"
          disabled={sending}
          onClick={() => void send(null, '再生を停止しました')}
        >
          停止
        </button>
      </footer>
    </main>
  );
}

export default VisualReviewControls;
