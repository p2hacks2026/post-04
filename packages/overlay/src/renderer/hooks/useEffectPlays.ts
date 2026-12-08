/**
 * 【このファイルの役割】届いた結果を対応表と比べて、「いま再生中の演出の一覧」を作るフック（振り分け係）
 *
 * 動き：
 *   1. useGitCommandEvent で、dgit の結果を受け取る
 *   2. 結果が届くたびに、constants/effectRules.ts の表を上から全部見る
 *   3. 当てはまった演出を、times の回数ぶん、intervalMs ずつずらして一覧に「足す」
 *   4. 演出の再生が終わったら（finishPlay が呼ばれたら）、一覧から消す
 *
 *   例：push 成功が届いた（TRIPLE_FLASH の場合）
 *       すぐ      → [Flash#1]
 *       0.15秒後  → [Flash#1, Flash#2]
 *       0.3秒後   → [Flash#1(終わって消える), Flash#2, Flash#3]
 *
 * 一覧には「足す」だけなので、前の演出が終わる前に次が来ても、消えずに重なって再生されます（重ねがけ）。
 * App.tsx で1回だけ呼び、結果を EffectLayer に渡します。
 *
 * 返すもの：
 *   - activePlays … いま再生中の演出の一覧（例：[{ id: 1, name: 'ScreenFlash' }]）
 *   - finishPlay  … 再生が終わった演出を一覧から消す関数（EffectLayer が呼ぶ）
 *   - latestEvent … 最後に届いた結果
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GitCommandEvent } from '@dgit/shared';
import {
  DEFAULT_REPEAT_INTERVAL_MS,
  MAX_ACTIVE_EFFECTS,
  MAX_REPEAT_TIMES,
} from '../constants/effectLayerConfig';
import { EFFECT_RULES, type EffectEntry } from '../constants/effectRules';
import type { EffectName } from '../effects/effectRegistry';
import { useGitCommandEvent } from './useGitCommandEvent';

// 再生中の演出1つ分。id は1回の再生ごとにちがう番号
export interface ActivePlay {
  id: number;
  name: EffectName;
}

export interface EffectPlaysState {
  activePlays: ActivePlay[];
  finishPlay: (id: number) => void;
  latestEvent: GitCommandEvent | null;
}

// 対応表の書き方（名前だけ / 回数つき）を、同じ形にそろえたもの
interface ResolvedPlan {
  name: EffectName;
  times: number;
  intervalMs: number;
}

// 'ScreenFlash' のような名前だけの書き方も、回数つきの形にそろえる
function resolvePlan(entry: EffectEntry): ResolvedPlan {
  const plan = typeof entry === 'string' ? { name: entry } : entry;
  return {
    name: plan.name,
    // 1 〜 MAX_REPEAT_TIMES の間におさめる
    times: Math.min(Math.max(plan.times ?? 1, 1), MAX_REPEAT_TIMES),
    intervalMs: plan.intervalMs ?? DEFAULT_REPEAT_INTERVAL_MS,
  };
}

// 届いた結果で再生するものを、対応表から集める
// 同じ演出が2つの行に当てはまったときは、回数が多いほうを使う
function findPlansToPlay(event: GitCommandEvent): ResolvedPlan[] {
  const plansByName = new Map<EffectName, ResolvedPlan>();
  for (const rule of EFFECT_RULES) {
    if (!rule.when(event)) continue;
    for (const entry of rule.effects) {
      const plan = resolvePlan(entry);
      const current = plansByName.get(plan.name);
      if (!current || plan.times > current.times) {
        plansByName.set(plan.name, plan);
      }
    }
  }
  return [...plansByName.values()];
}

export function useEffectPlays(): EffectPlaysState {
  const [activePlays, setActivePlays] = useState<ActivePlay[]>([]);

  // 次に使う id（画面の描き直しとは関係ないので useRef で覚える）
  const nextIdRef = useRef(1);
  // まだ待っている「◯秒後に再生」の予約。画面が消えるときに取り消すため
  const timerIdsRef = useRef(new Set<number>());

  // 一覧に演出を1つ足す（上限を超えたら、古いものから消す）
  const addPlay = useCallback((name: EffectName) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setActivePlays((prev) => [...prev, { id, name }].slice(-MAX_ACTIVE_EFFECTS));
  }, []);

  // 再生が終わった演出を一覧から消す
  const finishPlay = useCallback((id: number) => {
    setActivePlays((prev) => prev.filter((play) => play.id !== id));
  }, []);

  // 結果が届くたびに、当てはまった演出を times 回ぶん、時間をずらして足す
  const { latestEvent } = useGitCommandEvent((event) => {
    for (const plan of findPlansToPlay(event)) {
      for (let count = 0; count < plan.times; count += 1) {
        const delayMs = count * plan.intervalMs;
        if (delayMs === 0) {
          addPlay(plan.name); // 1回目はすぐ
          continue;
        }
        // 2回目からは、intervalMs ずつ遅らせて足す
        const timerId = window.setTimeout(() => {
          timerIdsRef.current.delete(timerId);
          addPlay(plan.name);
        }, delayMs);
        timerIdsRef.current.add(timerId);
      }
    }
  });

  // 画面が消えるときに、まだ待っている予約をすべて取り消す（後片付け）
  useEffect(() => {
    const timerIds = timerIdsRef.current;
    return () => {
      timerIds.forEach((timerId) => window.clearTimeout(timerId));
      timerIds.clear();
    };
  }, []);

  return { activePlays, finishPlay, latestEvent };
}
