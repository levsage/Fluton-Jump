import { describe, it, expect, beforeEach } from 'vitest';
import { World } from '../src/core/World.js';
import { EventBus, EVENTS } from '../src/core/EventBus.js';
import { landsOn, isBelowView } from '../src/systems/Collision.js';
import { Player } from '../src/entities/Player.js';
import { Mite } from '../src/entities/Mite.js';
import { VIEW, PHYSICS } from '../src/config/constants.js';

const makeWorld = () => {
  const bus = new EventBus();
  return { world: new World({ bus, audio: null }), bus };
};

describe('Collision', () => {
  it('lands only when falling onto the platform top', () => {
    const player = new Player(100, 100);
    player.prevBottom = 80;
    player.vy = 300;
    const platform = { x: 100, y: 122, width: 60, left: 70, right: 130, dead: false };
    player.y = 100;
    expect(landsOn(player, platform)).toBe(true);

    player.vy = -300; // rising
    expect(landsOn(player, platform)).toBe(false);
  });

  it('does not land when horizontally offset', () => {
    const player = new Player(10, 100);
    player.prevBottom = 100;
    player.vy = 300;
    const platform = { x: 300, y: 122, width: 40, left: 280, right: 320, dead: false };
    expect(landsOn(player, platform)).toBe(false);
  });

  it('detects falling out of view', () => {
    const player = new Player(100, 1200);
    expect(isBelowView(player, 0, VIEW.height)).toBe(true);
    player.y = 100;
    expect(isBelowView(player, 0, VIEW.height)).toBe(false);
  });
});

describe('World simulation', () => {
  let world;
  let bus;

  beforeEach(() => {
    const made = makeWorld();
    world = made.world;
    bus = made.bus;
  });

  it('boots with platforms and a live player', () => {
    expect(world.platforms.length).toBeGreaterThan(4);
    expect(world.player.y).toBeLessThan(VIEW.height);
  });

  it('bounces the player off a platform and scores altitude', () => {
    let bounced = 0;
    bus.on(EVENTS.BOUNCE, () => (bounced += 1));
    const p = world.platforms.find((pl) => pl.isGround);
    world.player.x = p.x;
    world.player.y = p.y - 200;
    world.player.prevBottom = world.player.bottom;
    world.player.vy = 600;
    for (let i = 0; i < 120 && bounced === 0; i += 1) world.update(1 / 120, null);
    expect(bounced).toBeGreaterThan(0);
    expect(world.player.vy).toBeLessThan(0);
  });

  it('keeps the player inside the side walls', () => {
    for (let i = 0; i < 200; i += 1) {
      world.update(1 / 120, { axis: 1, consumeAction: () => false });
    }
    expect(world.player.x).toBeLessThanOrEqual(VIEW.width);
    for (let i = 0; i < 400; i += 1) {
      world.update(1 / 120, { axis: -1, consumeAction: () => false });
    }
    expect(world.player.x).toBeGreaterThanOrEqual(0);
  });

  it('collects orbs and increments the orb counter', () => {
    world.orbs.push({ x: world.player.x, y: world.player.y, dead: false, phase: 0, value: 1 });
    world.update(1 / 120, null);
    expect(world.orbsCollected).toBeGreaterThan(0);
    expect(world.score).toBeGreaterThanOrEqual(10);
  });

  it('dies when falling out of the sky and reports the run', () => {
    let over = null;
    bus.on(EVENTS.GAME_OVER, (payload) => (over = payload));
    world.player.y = VIEW.height * 4;
    world.update(1 / 120, null);
    expect(over).not.toBeNull();
    expect(over.reason).toBe('fell');
    expect(over.score).toBeGreaterThanOrEqual(0);
  });

  it('never lets the score go backwards', () => {
    let prev = 0;
    for (let i = 0; i < 600; i += 1) {
      world.update(1 / 120, { axis: i % 120 < 60 ? 1 : -1, consumeAction: () => false });
      expect(world.score).toBeGreaterThanOrEqual(prev);
      prev = world.score;
    }
  });

  it('respects the terminal fall speed', () => {
    world.player.y = -5000;
    for (let i = 0; i < 240; i += 1) world.update(1 / 120, null);
    expect(world.player.vy).toBeLessThanOrEqual(PHYSICS.maxFall + 1);
  });

  it('generates platforms lazily as the camera climbs', () => {
    const before = world.platforms.length;
    world.camera.y -= 900;
    world.update(1 / 120, null);
    expect(world.platforms.length).toBeGreaterThan(before);
  });

  it('stomping a mite gives points and a bounce', () => {
    const mite = new Mite(world.player.x, world.player.y + 6, { speed: 0, range: 0 });
    mite.phase = 0;
    world.mites = [mite];
    world.player.invuln = 0;
    world.player.prevBottom = world.player.y - 40;
    world.player.y = mite.y - 30;
    world.player.vy = 400;
    const before = world.score;
    let stomps = 0;
    bus.on(EVENTS.MITE_STOMP, () => (stomps += 1));
    world.update(1 / 120, null);
    expect(stomps).toBe(1);
    expect(world.score).toBeGreaterThan(before);
    expect(world.player.vy).toBeLessThan(0);
  });

  it('shield absorbs one hit instead of ending the run', () => {
    world.player.invuln = 0;
    world.player.applyPowerup('shield');
    expect(world.player.shieldTime).toBeGreaterThan(0);
    const res = world.player.hurt(world);
    expect(res).toBe('shield');
    expect(world.dead).toBe(false);
  });

  it('reset restores a clean run', () => {
    world.update(1 / 120, null);
    world.reset();
    expect(world.score).toBe(0);
    expect(world.orbsCollected).toBe(0);
    expect(world.dead).toBe(false);
    expect(world.camera.y).toBe(0);
  });
});
