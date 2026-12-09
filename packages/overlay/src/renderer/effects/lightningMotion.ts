/**
 * 【このファイルの役割】雷の「時間による動き」の計算
 *
 * 雷が1回落ちるときの流れ（約1.3秒）を、時間から計算します。
 *   1. 落ちる（リーダー）… 稲妻の先が、上の端から落ちる場所まで伸びていく
 *   2. 光る（ピーク）……… 地面に届いた瞬間にいちばん強く光り、2回ほど光り直す
 *   3. 消える（フェード）… 最後の 0.4 秒で、だんだん消えていく
 *
 * 数式は React Bits の Lightning（クリックで落ちる strike）から借りています。
 * https://github.com/DavidHDev/react-bits （MIT + Commons Clause）
 * 借りてきた数式なので、式の中の数字はそのままにしています（シェーダーと同じ考え方）。
 * 調整したい値は constants/lightningConfig.ts にまとめています。
 */
import {
  LIGHTNING_DURATION_MS,
  LIGHTNING_LEADER_MS,
  LIGHTNING_SPEED,
} from '../constants/lightningConfig';

// 1秒 = 1000ミリ秒
const MS_PER_SECOND = 1000;

// speed が 1 のとき、1秒で uPhase（揺れの時間）が進む量（React Bits と同じ：speed / 10）
const PHASE_PER_SECOND = 0.1;

// 形のもと（seed）をランダムに選ぶ範囲（React Bits と同じ）
const STRIKE_SEED_RANGE = 100;

// 最後にだんだん消えていく時間（秒）
const FADE_OUT_SECONDS = 0.4;

// 稲妻の先が伸びるときの「加速のしかた」（大きいほど、最後に一気に伸びる）
const FRONT_CURVE = 1.6;

// ある瞬間の雷の状態
export interface StrikeEnvelope {
  frontScale: number; // 稲妻の先の位置（1 = まだ上の端 〜 0 = 落ちる場所に届いた）
  strength: number; // 雷の強さ（0 なら何も見えない）
  flash: number; // ピカッと光る強さ（0 〜 1）
  isLaunched: boolean; // もう地面に届いたか
}

// 0 〜 1 の値を、なめらかに 0 〜 1 に変える（はじめと終わりがゆっくりになる）
function smootherstep(t: number): number {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

// 雷の「形のもと」をランダムに作る。これが変わると、稲妻の形が毎回変わる
export function createStrikeSeed(): number {
  return Math.random() * STRIKE_SEED_RANGE;
}

// 揺れの時間（phase）を、前のフレームからの経過時間ぶん進める（0 〜 1 をくり返す）
export function advancePhase(phase: number, deltaMs: number): number {
  const next = phase + (deltaMs / MS_PER_SECOND) * LIGHTNING_SPEED * PHASE_PER_SECOND;
  return next % 1;
}

// 落ち始めてからの時間（ミリ秒）から、その瞬間の雷の状態を計算する
export function calcStrikeEnvelope(ageMs: number): StrikeEnvelope {
  const age = ageMs / MS_PER_SECOND;
  const leader = LIGHTNING_LEADER_MS / MS_PER_SECOND;
  const life = LIGHTNING_DURATION_MS / MS_PER_SECOND;

  // まだ始まっていない・もう終わったときは、何も見えない
  if (age < 0 || age > life) {
    return { frontScale: 1, strength: 0, flash: 0, isLaunched: false };
  }

  // 1. 落ちる：progress は 0（落ち始め）〜 1（地面に届いた）
  const progress = Math.min(1, age / leader);
  const since = age - leader; // 地面に届いてからの時間（マイナスならまだ落ちている途中）
  let strength = 0.45 + 0.35 * progress;
  let flash = 0;

  // 2. 光る：地面に届いた瞬間に強く光り、0.17秒後と 0.33秒後にもう一度光る
  if (since >= 0) {
    strength = 1.8 * Math.exp(-since * 5.5) * (0.85 + 0.2 * Math.sin(since * 70));
    if (since > 0.17) strength += Math.exp(-(since - 0.17) * 9);
    if (since > 0.33) strength += 0.7 * Math.exp(-(since - 0.33) * 10);
    flash += 0.5 * Math.exp(-since * 9);
    if (since > 0.17) flash += 0.25 * Math.exp(-(since - 0.17) * 12);
  }

  // 3. 消える：最後の FADE_OUT_SECONDS 秒で、だんだん弱くする
  strength *= 1 - smootherstep((age - (life - FADE_OUT_SECONDS)) / FADE_OUT_SECONDS);

  return {
    frontScale: 1 - progress ** FRONT_CURVE,
    strength,
    flash: Math.min(1, flash),
    isLaunched: since >= 0,
  };
}