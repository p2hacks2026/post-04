/**
 * 【このファイルの役割】よく使う「演出 × 回数」の組み合わせに、名前をつけておく場所
 *
 * 対応表（constants/effectRules.ts）では、ここで決めた名前を書くだけで使えます。
 *   effects: [TRIPLE_FLASH]
 *
 * 書ける項目：
 *   - name       … 演出の名前（effects/effectRegistry.ts に登録したもの）
 *   - times      … 何回くり返すか（書かなければ 1 回）
 *   - intervalMs … 1回ごとの間（ミリ秒）。書かなければ effectLayerConfig.ts の初期値
 *
 * 名前は UPPER_SNAKE_CASE にします（定数なので）。
 */
import type { EffectPlan } from './effectRules';
import { FLASH_REPEAT_INTERVAL_MS } from './flashConfig';

// フラッシュを 3 回、少しずつずらして重ねる
export const TRIPLE_FLASH: EffectPlan = {
  name: 'ScreenFlash',
  times: 3,
  intervalMs: FLASH_REPEAT_INTERVAL_MS,
};
