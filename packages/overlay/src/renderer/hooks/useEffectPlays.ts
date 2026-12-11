/**
 * 【このファイルの役割】届いた結果を対応表と比べて、「いま再生中の演出の一覧」を作るフック（振り分け係）
 *
 * 動き：
 *   1. useGitCommandEvent で、dgit の結果を受け取る
 *   2. 結果が届くたびに、constants/effectRules.ts の表を上から全部見る
 *   3. 当てはまった行のプリセット（constants/effectPresets.ts）を見て、
 *      演出を times の回数ぶん、intervalMs ずつずらして一覧に「足す」
 *      （行に steps が書いてあるときは、段ごとに waitMs ずつ遅らせて、順番に足す）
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
import { MAX_ACTIVE_EFFECTS, MAX_DELAY_MS, MAX_REPEAT_TIMES } from '../constants/effectLayerConfig';
import {
  EFFECT_PRESETS,
  type EffectPreset,
  type EffectPresetName,
} from '../constants/effectPresets';
import { EFFECT_RULES, type EffectRule } from '../constants/effectRules';
import type { EffectName } from '../effects/effectRegistry';
import { useGitCommandEvent } from './useGitCommandEvent';

// 再生中の演出1つ分。id は1回の再生ごとにちがう番号
export interface ActivePlay {
  id: number;
  name: EffectName;
  event: GitCommandEvent; // この演出のきっかけになった結果（演出の部品に渡す）
}

export interface EffectPlaysState {
  activePlays: ActivePlay[];
  finishPlay: (id: number) => void;
  latestEvent: GitCommandEvent | null;
  resetPlays: () => void;
}

// 再生の予定1つ分：プリセットの中身 ＋ 合図から何ミリ秒後に始めるか
type PlayPlan = EffectPreset & { delayMs: number };

// プリセットの名前から中身を取り出して、始める時刻を付ける
// （回数は 1 〜 MAX_REPEAT_TIMES、始める時刻は 0 〜 MAX_DELAY_MS の間におさめる）
function resolvePreset(presetName: EffectPresetName, delayMs: number): PlayPlan {
  const preset: EffectPreset = EFFECT_PRESETS[presetName];
  return {
    ...preset,
    times: Math.min(Math.max(preset.times, 1), MAX_REPEAT_TIMES),
    delayMs: Math.min(Math.max(delayMs, 0), MAX_DELAY_MS),
  };
}

// 対応表の1行から、「どのプリセットを・合図から何ミリ秒後に始めるか」の一覧を作る
//   - effects のとき … 全部 0（すぐ・同時）
//   - steps のとき   … 1段目は 0、2段目は 1段目の waitMs、3段目は 1段目＋2段目の waitMs …
function presetsOfRule(rule: EffectRule): { presetName: EffectPresetName; delayMs: number }[] {
  if (rule.effects) {
    return rule.effects.map((presetName) => ({ presetName, delayMs: 0 }));
  }
  const result: { presetName: EffectPresetName; delayMs: number }[] = [];
  let startMs = 0; // いまの段が始まる時刻
  for (const step of rule.steps) {
    for (const presetName of step.effects) {
      result.push({ presetName, delayMs: startMs });
    }
    startMs += step.waitMs ?? 0; // 次の段は、この段の waitMs だけあとに始まる
  }
  return result;
}

// 届いた結果で再生するものを、対応表から集める
// 同じ演出が同じタイミングで2つの行に当てはまったときは、回数が多いほうを使う
// （タイミングがちがえば、別々に再生する。例：すぐ光る ＋ 1秒後にもう一度光る）
function findPlansToPlay(event: GitCommandEvent): PlayPlan[] {
  const plansByKey = new Map<string, PlayPlan>();
  for (const rule of EFFECT_RULES) {
    if (!rule.when(event)) continue;
    for (const { presetName, delayMs } of presetsOfRule(rule)) {
      const plan = resolvePreset(presetName, delayMs);
      const key = `${plan.name}@${plan.delayMs}`; // 「どの演出を・いつから」で見分ける
      const current = plansByKey.get(key);
      if (!current || plan.times > current.times) {
        plansByKey.set(key, plan);
      }
    }
  }
  return [...plansByKey.values()];
}

export function useEffectPlays({
  replaceOnEvent = false,
  onEvent,
}: { replaceOnEvent?: boolean; onEvent?: () => void } = {}): EffectPlaysState {
  const [activePlays, setActivePlays] = useState<ActivePlay[]>([]);
  const latestCommit = useRef<GitCommandEvent | null>(null);

  // 次に使う id（画面の描き直しとは関係ないので useRef で覚える）
  const nextIdRef = useRef(1);
  // まだ待っている「◯秒後に再生」の予約。画面が消えるときに取り消すため
  const timerIdsRef = useRef(new Set<number>());

  const clearScheduledPlays = useCallback(() => {
    const timerIds = timerIdsRef.current;
    timerIds.forEach((timerId) => window.clearTimeout(timerId));
    timerIds.clear();
  }, []);

  const resetPlays = useCallback(() => {
    clearScheduledPlays();
    setActivePlays([]);
  }, [clearScheduledPlays]);

  // 一覧に演出を1つ足す（上限を超えたら、古いものから消す）
  const addPlay = useCallback((name: EffectName, event: GitCommandEvent) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setActivePlays((prev) => [...prev, { id, name, event }].slice(-MAX_ACTIVE_EFFECTS));
  }, []);

  // 再生が終わった演出を一覧から消す
  const finishPlay = useCallback((id: number) => {
    setActivePlays((prev) => prev.filter((play) => play.id !== id));
  }, []);

  // 結果が届くたびに、当てはまった演出を始める時刻まで待ってから、times 回ぶん時間をずらして足す
  const { latestEvent } = useGitCommandEvent((event) => {
    if (replaceOnEvent) resetPlays();
    onEvent?.();
    if (event.subcommand === 'commit' && event.success && event.hasCreatedCommit) {
      latestCommit.current = event;
    }
    const commit = latestCommit.current;
    if (
      event.subcommand === 'push' &&
      event.success &&
      !event.stats.commitMessage &&
      event.stats.branchName &&
      commit?.stats.branchName === event.stats.branchName
    ) {
      event = { ...event, commitHash: commit.commitHash, stats: commit.stats };
      latestCommit.current = null;
    }
    for (const plan of findPlansToPlay(event)) {
      for (let count = 0; count < plan.times; count += 1) {
        const delayMs = plan.delayMs + count * plan.intervalMs;
        if (delayMs === 0) {
          addPlay(plan.name, event); // 待ち時間が無い 1回目は、すぐ
          continue;
        }
        // それ以外は、delayMs ＋ intervalMs × 回数 だけ遅らせて足す
        const timerId = window.setTimeout(() => {
          timerIdsRef.current.delete(timerId);
          addPlay(plan.name, event);
        }, delayMs);
        timerIdsRef.current.add(timerId);
      }
    }
  });

  // 画面が消えるときに、まだ待っている予約をすべて取り消す（後片付け）
  useEffect(() => clearScheduledPlays, [clearScheduledPlays]);

  return { activePlays, finishPlay, latestEvent, resetPlays };
}
