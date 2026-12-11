import { describe, expect, it } from 'vitest';
import {
  STARRY_METEORS_COUNT,
  STARRY_METEORS_START_Y_MAX_RATIO,
  STARRY_METEORS_TOTAL_MS,
  STARS_COUNT,
  STARS_FADE_IN_MS,
  STARS_OPACITY_MAX,
  STARS_REFERENCE_HEIGHT_PX,
  STARS_REFERENCE_WIDTH_PX,
  STARS_TWINKLE_DEPTH,
} from '../src/renderer/effects/StarryMeteors/starryMeteorsConfig';
import {
  calcStarAlpha,
  calcStarryMeteorPose,
  calcStarsEnvelope,
  createStarryMeteors,
  createTwinkleStars,
} from '../src/renderer/effects/StarryMeteors/starryMeteorsShape';

const WIDTH = STARS_REFERENCE_WIDTH_PX;
const HEIGHT = STARS_REFERENCE_HEIGHT_PX;

describe('createStarryMeteors', () => {
  it('設定どおりの本数を出し、画面の下の方からも流れ始められる', () => {
    const meteors = createStarryMeteors(WIDTH, HEIGHT, () => 0.999);
    expect(meteors).toHaveLength(STARRY_METEORS_COUNT);
    expect(meteors[0].startY).toBeGreaterThan(HEIGHT / 2);
    expect(meteors[0].startY).toBeLessThanOrEqual(STARRY_METEORS_START_Y_MAX_RATIO * HEIGHT);
  });

  it('すべての流れ星が、演出の長さのうちに流れきる', () => {
    for (const meteor of createStarryMeteors(WIDTH, HEIGHT)) {
      expect(meteor.delayMs + meteor.durationMs).toBeLessThanOrEqual(STARRY_METEORS_TOTAL_MS);
    }
  });
});

describe('calcStarryMeteorPose', () => {
  const [meteor] = createStarryMeteors(WIDTH, HEIGHT, () => 0.5);

  it('流れる前と流れきったあとは描かない', () => {
    expect(calcStarryMeteorPose(meteor, meteor.delayMs)).toBeNull();
    expect(calcStarryMeteorPose(meteor, meteor.delayMs + meteor.durationMs)).toBeNull();
  });

  it('途中では、頭が左下へ進み、尾は頭の右上にある', () => {
    const pose = calcStarryMeteorPose(meteor, meteor.delayMs + meteor.durationMs / 2);
    expect(pose).not.toBeNull();
    if (!pose) return;
    expect(pose.headX).toBeLessThan(meteor.startX);
    expect(pose.headY).toBeGreaterThan(meteor.startY);
    expect(pose.tailX).toBeGreaterThan(pose.headX);
    expect(pose.tailY).toBeLessThan(pose.headY);
    expect(pose.alpha).toBeGreaterThan(0);
  });
});

describe('createTwinkleStars', () => {
  it('基準の画面では設定どおりの数、広さが4分の1なら約4分の1の数になる', () => {
    expect(createTwinkleStars(WIDTH, HEIGHT)).toHaveLength(STARS_COUNT);
    expect(createTwinkleStars(WIDTH / 2, HEIGHT / 2)).toHaveLength(Math.round(STARS_COUNT / 4));
  });

  it('星はすべて画面の中にある', () => {
    for (const star of createTwinkleStars(WIDTH, HEIGHT)) {
      expect(star.x).toBeGreaterThanOrEqual(0);
      expect(star.x).toBeLessThanOrEqual(WIDTH);
      expect(star.y).toBeGreaterThanOrEqual(0);
      expect(star.y).toBeLessThanOrEqual(HEIGHT);
    }
  });
});

describe('calcStarsEnvelope', () => {
  it('始めは見えず、ふわっと現れ、演出の終わりには消えている', () => {
    expect(calcStarsEnvelope(0)).toBe(0);
    expect(calcStarsEnvelope(STARS_FADE_IN_MS)).toBe(1);
    expect(calcStarsEnvelope(STARRY_METEORS_TOTAL_MS / 2)).toBe(1);
    expect(calcStarsEnvelope(STARRY_METEORS_TOTAL_MS)).toBe(0);
  });
});

describe('calcStarAlpha', () => {
  it('瞬いても、設定した強さより暗くはならず、基本の濃さより明るくもならない', () => {
    const [star] = createTwinkleStars(WIDTH, HEIGHT, () => 0);
    const alphas = Array.from({ length: 100 }, (_, index) =>
      calcStarAlpha(star, (index / 100) * star.periodMs),
    );
    expect(Math.max(...alphas)).toBeLessThanOrEqual(star.baseOpacity);
    expect(Math.min(...alphas)).toBeGreaterThanOrEqual(
      star.baseOpacity * (1 - STARS_TWINKLE_DEPTH) - Number.EPSILON,
    );
    expect(star.baseOpacity).toBeLessThanOrEqual(STARS_OPACITY_MAX);
  });
});
