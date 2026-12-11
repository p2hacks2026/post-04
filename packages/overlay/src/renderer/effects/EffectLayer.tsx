/**
 * 【このファイルの役割】再生中の演出を、重ねて表示する係
 *
 * useEffectPlays から「いま再生中の演出の一覧」を受け取り、1つずつ部品として並べます。
 *   - 一覧の後ろにあるもの（あとから来たもの）ほど、上に重なって見える
 *   - 同じ演出が一覧に3つあれば、3枚重なって再生される（重ねがけ）
 *   - それぞれの演出は、再生が終わると onFinish を呼び、一覧から消える
 *
 * 名前から部品と効果音を探し、再生IDごとに組み合わせます。
 * 新しい演出を足しても、このファイルを変える必要はありません。
 */
import { useEffect, useState } from 'react';
import type { ActivePlay } from '../hooks/useEffectPlays';
import { FadingSoundsContext, useEffectSound } from '../hooks/useEffectSound';
import { EFFECT_REGISTRY } from './effectRegistry';

interface EffectLayerProps {
  activePlays: ActivePlay[]; // いま再生中の演出の一覧
  onFinish: (id: number) => void; // 演出の再生が終わったときに呼ぶ
}

function EffectPlayback({
  play,
  onFinish,
}: {
  play: ActivePlay;
  onFinish: EffectLayerProps['onFinish'];
}) {
  const Effect = EFFECT_REGISTRY[play.name];
  const finishSound = useEffectSound(play.name);

  return (
    <Effect
      event={play.event}
      onFinish={() => {
        finishSound();
        onFinish(play.id);
      }}
    />
  );
}

function EffectLayer({ activePlays, onFinish }: EffectLayerProps) {
  const [fadingSounds] = useState(() => new Set<() => void>());
  useEffect(() => () => fadingSounds.forEach((stopSound) => stopSound()), [fadingSounds]);

  return (
    <FadingSoundsContext value={fadingSounds}>
      {activePlays.map((play) => (
        <EffectPlayback key={play.id} play={play} onFinish={onFinish} />
      ))}
    </FadingSoundsContext>
  );
}

export default EffectLayer;
