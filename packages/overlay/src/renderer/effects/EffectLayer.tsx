/**
 * 【このファイルの役割】再生中の演出を、重ねて表示する係
 *
 * useEffectPlays から「いま再生中の演出の一覧」を受け取り、1つずつ部品として並べます。
 *   - 一覧の後ろにあるもの（あとから来たもの）ほど、上に重なって見える
 *   - 同じ演出が一覧に3つあれば、3枚重なって再生される（重ねがけ）
 *   - それぞれの演出は、再生が終わると onFinish を呼び、一覧から消える
 *
 * 名前から部品を探すのは effects/effectRegistry.ts の対応表です。
 * 新しい演出を足しても、このファイルを変える必要はありません。
 */
import type { ActivePlay } from '../hooks/useEffectPlays';
import { EFFECT_REGISTRY } from './effectRegistry';

interface EffectLayerProps {
  activePlays: ActivePlay[]; // いま再生中の演出の一覧
  onFinish: (id: number) => void; // 演出の再生が終わったときに呼ぶ
}

function EffectLayer({ activePlays, onFinish }: EffectLayerProps) {
  return (
    <>
      {activePlays.map((play) => {
        // 名前（'ScreenFlash' など）から、実際の部品を取り出す
        const Effect = EFFECT_REGISTRY[play.name];
        // key に id を使うので、React は再生1回ごとに別の部品として扱う
        return <Effect key={play.id} event={play.event} onFinish={() => onFinish(play.id)} />;
      })}
    </>
  );
}

export default EffectLayer;
