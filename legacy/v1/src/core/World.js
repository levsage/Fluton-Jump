import { PHYSICS, PLAYER, SCORING, VIEW, POWERUPS } from '../config/constants.js';
import { Player } from '../entities/Player.js';
import { Projectile } from '../entities/Projectile.js';
import { Particle, Floater } from '../entities/Particle.js';
import { Platform } from '../entities/Platform.js';
import { Camera } from '../systems/Camera.js';
import { LevelGenerator } from '../systems/LevelGenerator.js';
import { landsOn, isBelowView, circleHit } from '../systems/Collision.js';
import { EVENTS } from './EventBus.js';
import { difficultyAt } from '../systems/Difficulty.js';

const START_Y = 560;

/**
 * The live game simulation. Deterministic given the same input sequence
 * (modulo Math.random for decoration), updated at a fixed timestep.
 */
export class World {
  constructor({ bus, audio, skin = 'classic' } = {}) {
    this.bus = bus;
    this.audio = audio;
    this.skin = skin;
    this.generator = new LevelGenerator();
    this.camera = new Camera({ startY: 0, followOffset: VIEW.height * 0.6 });
    this.player = new Player(VIEW.width / 2, START_Y - 40);
    this.platforms = [];
    this.mites = [];
    this.orbs = [];
    this.powerups = [];
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.reset();
  }

  reset() {
    this.viewHeight = this.viewHeight || VIEW.height;
    this.camera.followOffset = this.viewHeight * 0.6;
    this.generator.reset({ startY: START_Y });
    this.platforms = [];
    this.mites = [];
    this.orbs = [];
    this.powerups = [];
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.camera.reset(0);
    this.player.respawn(VIEW.width / 2, START_Y - 44);
    this.player.vy = -PHYSICS.jump * 0.55;
    this.time = 0;
    this.viewHeight = VIEW.height;
    this.score = 0;
    this.bonusScore = 0;
    this.orbsCollected = 0;
    this.mitesStomped = 0;
    this.maxAltitudePx = 0;
    this.altitudeMetres = 0;
    this.dead = false;
    this.deadTimer = 0;
    this.shootCooldown = 0;
    this.lastBand = 0;
    this.startedAt = 0;
    this.elapsed = 0;
    this.generator.fill(this.camera.y - 200, 0);
    this.syncEntities();
  }

  /** Pull newly generated entities out of the generator into the world. */
  syncEntities() {
    const g = this.generator;
    if (g.platforms.length) {
      this.platforms.push(...g.platforms);
      g.platforms.length = 0;
    }
    if (g.mites.length) {
      this.mites.push(...g.mites);
      g.mites.length = 0;
    }
    if (g.orbs.length) {
      this.orbs.push(...g.orbs);
      g.orbs.length = 0;
    }
    if (g.powerups.length) {
      this.powerups.push(...g.powerups);
      g.powerups.length = 0;
    }
  }

  emitEvent(type, payload) {
    this.bus?.emit(type, payload);
  }

  onWallHit(x, y) {
    this.spawnParticles(x, y, 3, '#dff3ff', 90, 'dot');
  }

  spawnParticles(x, y, count, color, spread = 200, kind = 'dot', size = 4) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = spread * (0.35 + Math.random() * 0.9);
      this.particles.push(
        new Particle(x, y, {
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - spread * 0.35,
          life: 0.35 + Math.random() * 0.45,
          size: size * (0.6 + Math.random()),
          color,
          kind,
          gravity: kind === 'star' ? 500 : 1100,
        }),
      );
    }
  }

  addFloater(x, y, text, opts) {
    const jitter = (Math.random() - 0.5) * 16;
    this.floaters.push(new Floater(x + jitter, y, text, opts));
    if (this.floaters.length > 24) this.floaters.shift();
  }

  /** Altitude in metres, based on the highest point the camera has reached. */
  metresFromPx(px) {
    return px / SCORING.pxPerMetre;
  }

  /** One fixed simulation step. */
  update(dt, input) {
    if (this.dead) {
      this.deadTimer += dt;
      this.camera.update(dt, this.player.y, { smooth: true });
      this.updateParticles(dt);
      return;
    }

    this.time += dt;
    this.elapsed += dt;
    this.shootCooldown = Math.max(0, this.shootCooldown - dt);

    const axis = input?.axis ?? 0;
    this.player.update(dt, axis, this);

    // --- Shooting ----------------------------------------------------------
    if (input?.consumeAction?.() && this.shootCooldown <= 0) {
      this.shootCooldown = 0.34;
      this.projectiles.push(new Projectile(this.player.x, this.player.top - 6));
      this.audio?.play('shoot');
      this.spawnParticles(this.player.x, this.player.top - 8, 4, 'rgba(190,255,235,0.9)', 90, 'dot', 3);
    }

    // --- Platforms --------------------------------------------------------
    for (const p of this.platforms) p.update(dt, this.time);
    for (const p of this.platforms) {
      if (p.dead) continue;
      if (landsOn(this.player, p)) this.land(p);
    }

    // --- Orbs -------------------------------------------------------------
    const magnet = this.player.magnetTime > 0;
    for (const o of this.orbs) {
      if (o.dead) continue;
      if (magnet) {
        const dx = this.player.x - o.x;
        const dy = this.player.y - o.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 260 && dist > 1) {
          const pull = 760;
          o.x += (dx / dist) * pull * dt;
          o.y += (dy / dist) * pull * dt;
        }
      }
      if (circleHit(this.player.x, this.player.y, 24, o.x, o.y, 14)) this.collectOrb(o);
    }

    // --- Power-ups --------------------------------------------------------
    for (const pw of this.powerups) {
      if (pw.dead) continue;
      if (circleHit(this.player.x, this.player.y, 24, pw.x, pw.y, 20)) this.collectPowerup(pw);
    }

    // --- Mites ------------------------------------------------------------
    for (const m of this.mites) {
      if (m.dead || m.stomped) continue;
      m.update(dt, this.time);
      const hit = circleHit(this.player.x, this.player.y, 20, m.x, m.y, m.width * 0.44);
      if (hit) {
        const falling = this.player.vy > 60;
        const fromAbove = this.player.prevBottom <= m.top + 14;
        if (falling && fromAbove) this.stompMite(m);
        else this.hurtPlayer(m);
      }
    }
    // --- Projectiles ------------------------------------------------------
    for (const pr of this.projectiles) {
      pr.update(dt);
      if (pr.y < this.camera.y - 40) pr.dead = true;
      for (const m of this.mites) {
        if (m.dead || m.stomped) continue;
        if (pr.dead) break;
        if (circleHit(pr.x, pr.y, 8, m.x, m.y, m.width * 0.5)) {
          m.stomp();
          pr.dead = true;
          this.mitesStomped += 1;
          this.addScore(SCORING.mite, m.x, m.y, `+${SCORING.mite}`);
          this.spawnParticles(m.x, m.y, 8, '#ff9ec4', 220, 'star', 5);
          this.audio?.play('stomp');
          this.cameraBump(3);
        }
      }
    }

    // Contact shadow: find the platform directly beneath the hero.
    this.player.shadow = null;
    let bestGap = Infinity;
    for (const p of this.platforms) {
      if (p.dead) continue;
      if (p.x - p.width / 2 > this.player.x || p.x + p.width / 2 < this.player.x) continue;
      const gap = p.y - (this.player.y + this.player.height / 2);
      if (gap >= 0 && gap < bestGap && gap < 240) {
        bestGap = gap;
        this.player.shadow = p.y;
      }
    }

    // --- Camera & altitude -----------------------------------------------
    this.camera.update(dt, this.player.y);
    this.camera.followOffset = this.viewHeight * 0.6;
    const climbedPx = Math.max(0, START_Y - this.player.y);
    this.maxAltitudePx = Math.max(this.maxAltitudePx, climbedPx);
    const metres = this.metresFromPx(
      Math.max(0, START_Y - Math.min(this.player.y, this.camera.y + VIEW.height * 0.6)),
    );
    if (metres > this.altitudeMetres) {
      this.altitudeMetres = metres;
      this.emitEvent(EVENTS.ALTITUDE, { metres });
    }
    this.score = Math.floor(this.altitudeMetres) + this.bonusScore;

    // Band / difficulty escalations
    this.lastBand = Math.floor(this.altitudeMetres / 250);

    // --- Generation & pruning --------------------------------------------
    this.generator.fill(this.camera.y - 260, this.altitudeMetres);
    this.syncEntities();
    if (this.platforms.length > 80) this.prune();

    // --- Cleanup ----------------------------------------------------------
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    this.orbs = this.orbs.filter((o) => !o.dead);
    this.mites = this.mites.filter((m) => !m.dead);
    this.powerups = this.powerups.filter((p) => !p.dead);
    this.updateParticles(dt);

    // --- Falling out ------------------------------------------------------
    if (isBelowView(this.player, this.camera.y, this.viewHeight)) this.die('fell');
  }

  updateParticles(dt) {
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => !p.dead);
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
    for (const f of this.floaters) f.update(dt);
    this.floaters = this.floaters.filter((f) => !f.dead);
  }

  land(platform) {
    const isSpring = platform.spring && !platform.isGround;
    if (isSpring) {
      this.player.y = platform.y - PLAYER.height / 2;
      this.player.bounce(PHYSICS.springJump);
      platform.springT = 1;
      this.audio?.play('spring');
      this.cameraBump(5);
      this.spawnParticles(platform.x, platform.y, 14, '#ffe9a8', 300, 'star', 5);
      this.addFloater(platform.x, platform.y - 24, 'BOING!', { color: '#ffd166', size: 15 });
      this.emitEvent(EVENTS.SPRING, { platform });
      return;
    }

    this.player.y = platform.y - PLAYER.height / 2;
    this.player.bounce(PHYSICS.jump);
    if (platform.isGround) {
      this.player.vy = PHYSICS.jump;
    }
    this.audio?.play('bounce');
    this.spawnParticles(platform.x, platform.y + 4, 5, 'rgba(255,255,255,0.9)', 130, 'dot', 3);
    this.cameraBump(1.5);

    if (platform.onLand(this.player)) {
      this.spawnParticles(platform.x, platform.y, 10, 'rgba(180,160,255,0.9)', 160, 'dot', 4);
    }
    this.emitEvent(EVENTS.BOUNCE, { platform });
  }

  collectOrb(orb) {
    if (orb.dead) return;
    orb.dead = true;
    this.orbsCollected += 1;
    this.addScore(SCORING.orb, orb.x, orb.y, `+${SCORING.orb}`, '#ffd166');
    this.spawnParticles(orb.x, orb.y, 8, '#ffe9a8', 200, 'star', 5);
    this.audio?.play('orb');
    this.emitEvent(EVENTS.ORB, { orb });
  }

  collectPowerup(pw) {
    if (pw.dead) return;
    pw.dead = true;
    this.player.applyPowerup(pw.type);
    const label = POWERUPS[pw.type]?.label ?? 'POWER';
    this.addFloater(pw.x, pw.y, label, { color: '#9fffe0', size: 17 });
    this.spawnParticles(pw.x, pw.y, 16, 'rgba(160,255,230,0.95)', 260, 'star', 6);
    this.audio?.play('powerup');
    this.emitEvent(EVENTS.POWERUP, { type: pw.type, pw });
  }

  stompMite(mite) {
    if (mite.stomped) return;
    mite.stomp();
    this.mitesStomped += 1;
    this.player.stompBounce();
    this.addScore(SCORING.mite, mite.x, mite.y, `+${SCORING.mite}`, '#ff9ec4');
    this.spawnParticles(mite.x, mite.y, 12, '#c9a4ff', 260, 'star', 5);
    this.audio?.play('stomp');
    this.cameraBump(5);
    this.emitEvent(EVENTS.MITE_STOMP, { mite });
  }

  hurtPlayer(mite) {
    const result = this.player.hurt(this);
    if (result === 'ignored') return;
    if (result === 'shield') {
      mite.stomp();
      this.audio?.play('shield');
      this.spawnParticles(this.player.x, this.player.y, 20, 'rgba(140,255,220,0.95)', 320, 'star', 6);
      this.addFloater(this.player.x, this.player.y - 34, 'SHIELD SAVED YOU', { color: '#6ef2c4', size: 14 });
      this.cameraBump(8);
      this.emitEvent(EVENTS.HURT, { shielded: true });
      return;
    }
    this.audio?.play('hurt');
    this.cameraBump(12, '255,120,150');
    this.spawnParticles(this.player.x, this.player.y, 26, 'rgba(255,150,180,0.95)', 340, 'star', 6);
    this.emitEvent(EVENTS.HURT, { shielded: false });
    this.die('mite');
  }

  die(reason = 'fell') {
    if (this.dead) return;
    this.dead = true;
    this.deadTimer = 0;
    this.player.hidden = reason === 'mite';
    if (reason === 'fell') {
      this.spawnParticles(this.player.x, this.player.y, 18, 'rgba(255,255,255,0.9)', 260, 'dot', 5);
    }
    this.emitEvent(EVENTS.GAME_OVER, {
      reason,
      score: this.score,
      metres: Math.floor(this.altitudeMetres),
      orbs: this.orbsCollected,
      mites: this.mitesStomped,
      elapsed: this.elapsed,
    });
  }

  cameraBump(amount, color) {
    this.camera.shake = Math.min(20, (this.camera.shake ?? 0) + amount);
    this.lastShake = { amount, color };
  }

  addScore(points, x, y, text, color = '#ffffff') {
    this.rawScore += points;
    if (text) this.addFloater(x, y, text, { color, size: 15 });
    this.score = Math.floor(this.altitudeMetres) + this.bonusScore;
    return this.score;
  }

  /** Drop anything far below the camera. */
  prune() {
    const cutoff = this.camera.y + this.viewHeight + 520;
    this.platforms = this.platforms.filter((p) => !p.dead && p.y < cutoff);
    this.mites = this.mites.filter((m) => !m.dead && m.y < cutoff);
    this.orbs = this.orbs.filter((o) => !o.dead && o.y < cutoff);
    this.powerups = this.powerups.filter((p) => !p.dead && p.y < cutoff);
  }

  /** Fraction 0..1 for the music intensity. */
  get intensity() {
    return Math.min(1, this.altitudeMetres / 900);
  }

  get difficulty() {
    return difficultyAt(this.altitudeMetres);
  }

  /** Entities visible for debugging / tests. */
  get platformCount() {
    return this.platforms.length;
  }

  /** Force-place the player on the nearest platform below (used by tests). */
  placeOnPlatform(index = 0) {
    const p = this.platforms[index];
    if (!p) return;
    this.player.x = p.x;
    this.player.y = p.y - PLAYER.height / 2;
    this.player.vy = 0;
    this.player.prevBottom = this.player.bottom;
    return p;
  }
}

export { Platform, START_Y };
