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
import EffectLayer from './effects/EffectLayer';
import { useEffectPlays } from './hooks/useEffectPlays';

function App() {
  // いま再生中の演出の一覧と、終わったときに一覧から消す関数
  const { activePlays, finishPlay } = useEffectPlays();

  return (
    // overlay-root は画面全体を覆う透明な箱（styles/global.css で指定）
    <div className="overlay-root">
      <EffectLayer activePlays={activePlays} onFinish={finishPlay} />
    </div>
  );
}

export default App;
