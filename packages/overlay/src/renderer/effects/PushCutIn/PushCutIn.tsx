import { useEffect, useEffectEvent, type CSSProperties } from 'react';
import { useEffectSound } from '../../hooks/useEffectSound';
import type { EffectProps } from '../effectTypes';
import { PUSH_CUT_IN_DURATION_MS } from './pushCutInConfig';
import './PushCutIn.css';

const formatCount = new Intl.NumberFormat('ja-JP');

function PushCutIn({ event, onFinish }: EffectProps) {
  const finish = useEffectEvent(onFinish);
  useEffect(() => {
    const timer = window.setTimeout(() => finish(), PUSH_CUT_IN_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const { branchName, commitMessage, filesChanged, linesAdded, linesDeleted } = event.stats;
  const subject = commitMessage?.split(/\r?\n/, 1)[0];
  const hash = event.commitHash?.slice(0, 8);
  const hasCommit = Boolean(subject || hash);

  return (
    <div
      className="push-cut-in"
      style={{ '--cut-in-duration': `${PUSH_CUT_IN_DURATION_MS}ms` } as CSSProperties}
    >
      <div className="push-cut-in-flash" aria-hidden="true" />
      <div className="push-cut-in-backdrop" aria-hidden="true" />
      <div className="push-cut-in-sunburst" aria-hidden="true" />
      <div className="push-cut-in-trail" aria-hidden="true" />
      <div className="push-cut-in-screen-glitch" aria-hidden="true" />

      <div className="push-cut-in-impact-wrapper">
        <div className="push-cut-in-strip">
          {/* 多重金枠・漆塗りベース */}
          <div className="push-cut-in-frame-outer" aria-hidden="true" />
          <div className="push-cut-in-frame-gold" aria-hidden="true" />
          <div className="push-cut-in-frame-inner" aria-hidden="true" />

          {/* 左右の役物風サイドブレード */}
          <div className="push-cut-in-side-blade is-left" aria-hidden="true" />
          <div className="push-cut-in-side-blade is-right" aria-hidden="true" />

          {/* 上部中央の亀甲エンブレム */}
          <div className="push-cut-in-emblem" aria-hidden="true">
            <span>★ 激熱確定 ★</span>
          </div>

          {/* 四隅の宝玉リベット */}
          <div className="push-cut-in-rivets" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>

          <div className="push-cut-in-sheen" aria-hidden="true" />
          <div className="push-cut-in-sparkles" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => (
              <span key={index} />
            ))}
          </div>

          <div className="push-cut-in-content">
            <header className="push-cut-in-header">
              <p className="push-cut-in-status">
                <strong>
                  PUSH
                  <span className="push-cut-in-glitch" aria-hidden="true">
                    PUSH
                  </span>
                  <span className="push-cut-in-glitch" aria-hidden="true">
                    PUSH
                  </span>
                </strong>
                <span className="push-cut-in-success">
                  <small>REMOTE</small>
                  成功
                </span>
              </p>
              {branchName && <span className="push-cut-in-branch">{branchName}</span>}
            </header>

            {hasCommit && (
              <>
                <dl className="push-cut-in-stats">
                  <div className="push-cut-in-add">
                    <dt>追加行</dt>
                    <dd>
                      <span>+{formatCount.format(linesAdded)}</span>
                    </dd>
                  </div>
                  <div className="push-cut-in-delete">
                    <dt>削除行</dt>
                    <dd>
                      <span>−{formatCount.format(linesDeleted)}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>変更ファイル</dt>
                    <dd>
                      <span>{formatCount.format(filesChanged)}</span>
                    </dd>
                  </div>
                </dl>
                <footer className="push-cut-in-commit">
                  {hash && <code>{hash}</code>}
                  {subject && <span>{subject}</span>}
                </footer>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PushCutInWithSound(props: EffectProps) {
  const finishSound = useEffectSound('PushCutIn');
  return (
    <PushCutIn
      event={props.event}
      onFinish={() => {
        finishSound();
        props.onFinish();
      }}
    />
  );
}

export default PushCutIn;
