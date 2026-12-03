import { describe, it, expect } from 'vitest';
import { difficultyAt } from '../src/systems/Difficulty.js';
import { levelFromXp, xpForLevel } from '../src/services/ProfileService.js';
import { skyColors, mixHex, hash, clamp } from '../src/rendering/palette.js';
import { LEVEL_REACH } from '../src/config/constants.js';

describe('difficulty curve', () => {
  it('starts gentle and ends brutal', () => {
    const start = difficultyAt(0);
    const end = difficultyAt(3000);
    expect(start.t).toBe(0);
    expect(end.t).toBe(1);
    expect(end.gapMax).toBeGreaterThan(start.gapMax);
    expect(end.widthMin).toBeLessThan(start.widthMin);
    expect(end.miteChance).toBeGreaterThan(start.miteChance);
  });

  it('never produces unreachable gaps', () => {
    for (const m of [0, 250, 500, 1000, 2000, 5000, 99999]) {
      const d = difficultyAt(m);
      // Max vertical reach per bounce must exceed the widest gap.
      expect(d.gapMax).toBeLessThan(LEVEL_REACH.maxJumpHeight);
    }
  });

  it('keeps widths positive and ordered', () => {
    for (const m of [0, 400, 1200, 2600]) {
      const d = difficultyAt(m);
      expect(d.widthMin).toBeGreaterThan(20);
      expect(d.widthMax).toBeGreaterThan(d.widthMin);
    }
  });

  it('clamps beyond the design range', () => {
    expect(difficultyAt(-500).t).toBe(0);
    expect(difficultyAt(1e9).t).toBe(1);
  });
});

describe('level/XP curve', () => {
  it('level 1 starts at zero xp', () => {
    const l = levelFromXp(0);
    expect(l.level).toBe(1);
    expect(l.into).toBe(0);
    expect(l.progress).toBe(0);
  });

  it('levels up exactly at thresholds', () => {
    const need = xpForLevel(1);
    expect(levelFromXp(need - 1).level).toBe(1);
    expect(levelFromXp(need).level).toBe(2);
  });

  it('grows monotonically', () => {
    expect(xpForLevel(2)).toBeGreaterThan(xpForLevel(1));
    expect(levelFromXp(10_000).level).toBeGreaterThan(levelFromXp(1_000).level);
  });
});

describe('palette helpers', () => {
  it('clamps', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
  });
  it('mixes hex colours', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixHex('#ff0000', '#0000ff', 0)).toBe('#ff0000');
  });
  it('hash is deterministic and normalised', () => {
    expect(hash(42)).toBe(hash(42));
    for (const n of [0, 1, 2, 3, 99]) {
      const v = hash(n);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('sky bands get darker with altitude', () => {
    const low = skyColors(0);
    const high = skyColors(4000);
    expect(high.night).toBeGreaterThan(low.night);
    expect(high.name).not.toBe(low.name);
  });
});
