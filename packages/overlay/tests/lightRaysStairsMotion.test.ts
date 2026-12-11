import { describe, expect, it } from 'vitest';
import { LIGHT_RAYS_DURATION_MS } from '../src/renderer/effects/LightRays/lightRaysConfig';
import { calcStairsEnvelope } from '../src/renderer/effects/LightRaysStairs/lightRaysStairsMotion';
import {
  STAIRS_CLOUDS_REVEAL_MS,
  STAIRS_DELAY_MS,
  STAIRS_DISAPPEAR_MS,
  STAIRS_DISAPPEAR_START_MS,
  STAIRS_MAX_STEPS,
  STAIRS_RISE_MS,
} from '../src/renderer/effects/LightRaysStairs/lightRaysStairsConfig';

describe('calcStairsEnvelope', () => {
  it('始まった瞬間は、雲も階段もまだ出ていない', () => {
    const env = calcStairsEnvelope(0);
    expect(env.cloudsReveal).toBe(0);
    expect(env.stairsReveal).toBe(0);
    expect(env.stairsGone).toBe(0);
    expect(env.opacity).toBe(1);
  });

  it('階段が伸びきると、いちばん上の段まで見えている', () => {
    const env = calcStairsEnvelope(STAIRS_DELAY_MS + STAIRS_RISE_MS);
    expect(env.stairsReveal).toBeGreaterThan(STAIRS_MAX_STEPS);
    expect(calcStairsEnvelope(STAIRS_CLOUDS_REVEAL_MS).cloudsReveal).toBe(1);
  });

  it('階段が連なったあと、下の段から消えていき、最後はいちばん上まで消える', () => {
    expect(calcStairsEnvelope(STAIRS_DISAPPEAR_START_MS).stairsGone).toBe(0);
    const halfway = calcStairsEnvelope(STAIRS_DISAPPEAR_START_MS + STAIRS_DISAPPEAR_MS / 2);
    expect(halfway.stairsGone).toBeGreaterThan(0);
    expect(halfway.stairsGone).toBeLessThan(STAIRS_MAX_STEPS);
    const done = calcStairsEnvelope(STAIRS_DISAPPEAR_START_MS + STAIRS_DISAPPEAR_MS);
    expect(done.stairsGone).toBeGreaterThan(STAIRS_MAX_STEPS);
  });

  it('階段が伸びきってから消え始める', () => {
    expect(STAIRS_DISAPPEAR_START_MS).toBeGreaterThanOrEqual(STAIRS_DELAY_MS + STAIRS_RISE_MS);
  });

  it('光（LightRays）が消えるのに合わせて、全部消える', () => {
    expect(calcStairsEnvelope(LIGHT_RAYS_DURATION_MS).opacity).toBe(0);
  });
});
