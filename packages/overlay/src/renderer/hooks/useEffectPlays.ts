/**
 * 【このファイルの役割】届いた結果を対応表と比べて、「いま再生中の演出の一覧」を作るフック（振り分け係）
 *
 * 動き：
 *   1. useGitCommandEvent で、dgit の結果を受け取る
 *   2. 結果が届くたびに、constants/effectRules.ts の表を上から全部見る
 *   3. 当てはまった行のプリセット（constants/effectPresets.ts）を見て、
 *      演出を times の回数ぶん、intervalMs ずつずらして一覧に「足す」
 *      （行に steps が書いてあるときは、段ごとに waitMs ずつ遅らせて、順番に足す）
 *      （sequence の各グループは、直前のグループの全演出が終わってから足す）
 *      （variants がある場合は、候補のうち1つだけを再生する）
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
import { EFFECT_RULES, type EffectGroup, type EffectSequenceStage } from '../constants/effectRules';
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

const EXCLUDED_RANDOM_EFFECTS = new Set<EffectName>([
  'Blackout',
  'CrtOff',
  'CrtOffPop',
  'BranchSwitch',
  'PushLogo',
  'PushCutIn',
  'LedTicker',
]);
const RANDOM_EFFECT_PRESETS = new Map<EffectName, EffectPresetName>();
for (const presetName of Object.keys(EFFECT_PRESETS) as EffectPresetName[]) {
  const { name, times } = EFFECT_PRESETS[presetName];
  if (times === 1 && !EXCLUDED_RANDOM_EFFECTS.has(name)) {
    RANDOM_EFFECT_PRESETS.set(name, presetName);
  }
}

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
function presetsOfGroup(rule: EffectGroup): { presetName: EffectPresetName; delayMs: number }[] {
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

function pickRandomEffects(groups: EffectSequenceStage[], count: number): EffectGroup {
  const usedNames = new Set(
    groups.flatMap((group) =>
      'randomDraw' in group
        ? []
        : presetsOfGroup(group).map(({ presetName }) => EFFECT_PRESETS[presetName].name),
    ),
  );
  const candidates = [...RANDOM_EFFECT_PRESETS.entries()].filter(([name]) => !usedNames.has(name));
  const effects: EffectPresetName[] = [];
  while (effects.length < count && candidates.length > 0) {
    const index = Math.floor(Math.random() * candidates.length);
    const [[, presetName]] = candidates.splice(index, 1);
    effects.push(presetName);
  }
  // 複数の演出を抽選した場合、画面を覆う演出の上に残りの演出を描画する。
  effects.sort(
    (a, b) =>
      Number(EFFECT_PRESETS[b].name === 'ScreenShake') -
      Number(EFFECT_PRESETS[a].name === 'ScreenShake'),
  );
  return { effects };
}

// 届いた結果で再生するものを、対応表から集める
// 同じ演出が同じタイミングで2つの行に当てはまったときは、回数が多いほうを使う
// （タイミングがちがえば、別々に再生する。例：すぐ光る ＋ 1秒後にもう一度光る）
function findPlansToPlay(groups: EffectGroup[]): PlayPlan[] {
  const plansByKey = new Map<string, PlayPlan>();
  for (const group of groups) {
    for (const { presetName, delayMs } of presetsOfGroup(group)) {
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
  onPlaybackIdle,
}: {
  replaceOnEvent?: boolean;
  onEvent?: () => void;
  onPlaybackIdle?: () => void;
} = {}): EffectPlaysState {
  const [activePlays, setActivePlays] = useState<ActivePlay[]>([]);
  const activePlaysRef = useRef<ActivePlay[]>([]);
  const completionCallbacks = useRef(new Map<number, (finished: boolean) => void>());
  const latestCommit = useRef<GitCommandEvent | null>(null);

  // 次に使う id（画面の描き直しとは関係ないので useRef で覚える）
  const nextIdRef = useRef(1);
  // まだ待っている「◯秒後に再生」の予約。画面が消えるときに取り消すため
  const timerIdsRef = useRef(new Set<number>());

  const notifyWhenIdle = useCallback(() => {
    if (activePlaysRef.current.length === 0 && timerIdsRef.current.size === 0) {
      onPlaybackIdle?.();
    }
  }, [onPlaybackIdle]);

  const clearScheduledPlays = useCallback(() => {
    const timerIds = timerIdsRef.current;
    timerIds.forEach((timerId) => window.clearTimeout(timerId));
    timerIds.clear();
    completionCallbacks.current.clear();
  }, []);

  const resetPlays = useCallback(() => {
    clearScheduledPlays();
    activePlaysRef.current = [];
    setActivePlays([]);
  }, [clearScheduledPlays]);

  // 一覧に演出を1つ足す（上限を超えたら、古いものから消す）
  function addPlay(
    name: EffectName,
    event: GitCommandEvent,
    onComplete?: (finished: boolean) => void,
  ) {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    if (onComplete) completionCallbacks.current.set(id, onComplete);
    const next = [...activePlaysRef.current, { id, name, event }];
    if (next.length > MAX_ACTIVE_EFFECTS) {
      const [evicted] = next.splice(0, 1);
      completionCallbacks.current.get(evicted.id)?.(false);
      completionCallbacks.current.delete(evicted.id);
    }
    activePlaysRef.current = next;
    setActivePlays(next);
  }

  // 再生が終わった演出を一覧から消す
  const finishPlay = useCallback(
    (id: number) => {
      const current = activePlaysRef.current;
      const next = current.filter((play) => play.id !== id);
      if (next.length === current.length) return;
      activePlaysRef.current = next;
      setActivePlays(next);
      const onComplete = completionCallbacks.current.get(id);
      completionCallbacks.current.delete(id);
      onComplete?.(true);
      notifyWhenIdle();
    },
    [notifyWhenIdle],
  );

  function playPlans(
    plans: PlayPlan[],
    event: GitCommandEvent,
    onComplete?: (finished: boolean) => void,
    isCancelled?: () => boolean,
  ) {
    for (const plan of plans) {
      for (let count = 0; count < plan.times; count += 1) {
        const delayMs = plan.delayMs + count * plan.intervalMs;
        if (delayMs === 0) {
          if (!isCancelled?.()) addPlay(plan.name, event, onComplete);
          continue;
        }
        const timerId = window.setTimeout(() => {
          timerIdsRef.current.delete(timerId);
          if (!isCancelled?.()) addPlay(plan.name, event, onComplete);
          notifyWhenIdle();
        }, delayMs);
        timerIdsRef.current.add(timerId);
      }
    }
  }

  function playSequence(
    groups: EffectSequenceStage[],
    event: GitCommandEvent,
    randomGroup?: EffectGroup,
  ) {
    let isCancelled = false;

    function playGroup(index: number) {
      const stage = groups[index];
      if (!stage) return;
      const group = 'randomDraw' in stage ? pickRandomEffects(groups, stage.randomDraw) : stage;
      // 追加演出を先に描画し、元の演出を前面に重ねる。
      const plans = findPlansToPlay(index === 0 && randomGroup ? [randomGroup, group] : [group]);
      let remaining = plans.reduce((total, plan) => total + plan.times, 0);
      if (remaining === 0) {
        playGroup(index + 1);
        return;
      }
      playPlans(
        plans,
        event,
        (finished) => {
          if (!finished) isCancelled = true;
          remaining -= 1;
          if (!isCancelled && remaining === 0) playGroup(index + 1);
        },
        () => isCancelled,
      );
    }

    playGroup(0);
  }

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
    const immediateGroups: EffectGroup[] = [];
    for (const rule of EFFECT_RULES) {
      if (!rule.when(event)) continue;
      const playback =
        'variants' in rule ? rule.variants[Math.floor(Math.random() * rule.variants.length)] : rule;
      const groups = 'sequence' in playback ? playback.sequence : [playback];
      const randomGroup = rule.randomEffectCount
        ? pickRandomEffects(groups, rule.randomEffectCount)
        : undefined;
      if ('sequence' in playback) playSequence(playback.sequence, event, randomGroup);
      else {
        if (randomGroup) immediateGroups.push(randomGroup);
        immediateGroups.push(playback);
      }
    }
    playPlans(findPlansToPlay(immediateGroups), event);
    notifyWhenIdle();
  });

  // 画面が消えるときに、まだ待っている予約をすべて取り消す（後片付け）
  useEffect(() => clearScheduledPlays, [clearScheduledPlays]);

  return { activePlays, finishPlay, latestEvent, resetPlays };
}
