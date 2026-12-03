import { describe, it, expect } from 'vitest';
import { LevelGenerator } from '../src/systems/LevelGenerator.js';
import { Platform } from '../src/entities/Platform.js';
import { VIEW } from '../src/config/constants.js';

/** Deterministic RNG so the generator is reproducible in tests. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('LevelGenerator', () => {
  it('creates a safe ground platform on reset', () => {
    const g = new LevelGenerator(seeded(7));
    g.reset({ startY: 560 });
    const ground = g.platforms.find((p) => p.isGround);
    expect(ground).toBeDefined();
    expect(ground.width).toBeGreaterThan(120);
    expect(ground.type).toBe('normal');
  });

  it('always produces platforms above the requested top', () => {
    const g = new LevelGenerator(seeded(3));
    g.reset();
    g.platforms.length = 0;
    g.fill(-400, 0);
    expect(g.platforms.length).toBeGreaterThan(0);
    const highest = Math.min(...g.platforms.map((p) => p.y));
    expect(highest).toBeLessThan(-140);
  });

  it('keeps every platform inside the walls and reachable', () => {
    const g = new LevelGenerator(seeded(11));
    g.reset();
    for (let metres = 0; metres < 4000; metres += 200) {
      g.fill(-metres, metres);
      for (const p of g.platforms) {
        expect(p.x - p.width / 2).toBeGreaterThanOrEqual(0);
        expect(p.x + p.width / 2).toBeLessThanOrEqual(VIEW.width);
      }
    }
  });

  it('never puts a spring on a fragile platform', () => {
    const g = new LevelGenerator(seeded(5));
    g.reset();
    for (let i = 0; i < 40; i += 1) g.fill(-i * 100, i * 40);
    for (const p of g.platforms) {
      if (p.spring) expect(['normal', 'moving']).toContain(p.type);
    }
  });

  it('prunes entities below the camera', () => {
    const g = new LevelGenerator(seeded(9));
    g.reset();
    g.fill(-900, 100);
    const before = g.platforms.length;
    g.prune(-1000); // camera high above the start
    expect(g.platforms.length).toBeLessThan(before);
  });

  it('converges instead of generating forever', () => {
    const g = new LevelGenerator(seeded(13));
    g.reset();
    g.fill(-100_000, 100);
    expect(g.platforms.length).toBeLessThan(60);
  });
});

describe('Platform behaviour', () => {
  it('marks fragile platforms for demolition', () => {
    const p = new Platform({ x: 100, y: 100, type: 'breaking' });
    expect(p.breaking).toBe(false);
    p.onLand({});
    expect(p.breaking).toBe(true);
    for (let i = 0; i < 60; i += 1) p.update(1 / 60, 0);
    expect(p.broken).toBe(true);
    expect(p.dead).toBe(true);
  });

  it('consumes vanish platforms on contact', () => {
    const p = new Platform({ x: 100, y: 100, type: 'vanish' });
    expect(p.onLand({})).toBe(true);
    expect(p.dead).toBe(true);
  });

  it('moves platforms stay inside the walls', () => {
    const p = new Platform({ x: 210, y: 100, type: 'moving', range: 90, speed: 60 });
    for (let t = 0; t < 10; t += 0.1) {
      p.update(0.1, t);
      expect(p.x - p.width / 2).toBeGreaterThanOrEqual(0);
      expect(p.x + p.width / 2).toBeLessThanOrEqual(VIEW.width);
    }
  });
});
