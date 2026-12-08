/**
 * 【このファイルの役割】演出の部品が共通で受け取るもの（props）の型
 *
 * どの演出も、この形の props を受け取ります。
 *   - onFinish … 再生が終わったら、必ず1回呼ぶ。呼ぶと画面から消える
 *
 * 演出の部品は「1回分の再生」だけを書きます。
 * くり返し（n 回）や重ねがけは、hooks/useEffectPlays.ts と effects/EffectLayer.tsx がやってくれます。
 */
export interface EffectProps {
  onFinish: () => void;
}
