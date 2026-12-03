import { Platform } from '../entities/Platform.js';
import { Mite } from '../entities/Mite.js';
import { Orb } from '../entities/Orb.js';
import { Powerup } from '../entities/Powerup.js';
import { VIEW } from '../config/constants.js';
import { difficultyAt } from './Difficulty.js';

const POWERUP_TYPES = ['jetpack', 'magnet', 'shield', 'slow'];

/**
 * Procedural, always-beatable platform generator.
 * Platforms are produced in world space (y grows downward), scrolling upward
 * into negative y as the player climbs.
 */
export class LevelGenerator {
  constructor(rng = Math.random) {
    this.rng = rng;
    this.highestY = 0;
    this.lastX = VIEW.width / 2;
    this.platforms = [];
    this.mites = [];
    this.orbs = [];
    this.powerups = [];
    this.rowsSincePowerup = 0;
  }

  reset({ startY = 560 } = {}) {
    this.highestY = startY;
    this.lastX = VIEW.width / 2;
    this.platforms = [];
    this.mites = [];
    this.orbs = [];
    this.powerups = [];
    this.rowsSincePowerup = 0;

    // Ground platform: wide, guaranteed safe.
    const ground = new Platform({ x: VIEW.width / 2, y: startY, width: 150, type: 'normal' });
    ground.isGround = true;
    this.platforms.push(ground);
    this.lastX = VIEW.width / 2;

    // A few starter platforms, easy spacing.
    for (let i = 1; i <= 4; i += 1) {
      const y = startY - i * 74;
      const x = this.clampX(VIEW.width / 2 + this.range(-90, 90));
      this.platforms.push(new Platform({ x, y, width: 92, type: 'normal' }));
      this.highestY = y;
      this.lastX = x;
    }
  }

  range(min, max) {
    return min + this.rng() * (max - min);
  }

  clampX(x, width = 0) {
    const pad = 14;
    const half = Math.max(0, width) / 2;
    const lo = pad + half;
    const hi = VIEW.width - pad - half;
    if (lo >= hi) return VIEW.width / 2;
    return Math.max(lo, Math.min(hi, x));
  }

  /**
   * Ensure enough platforms exist above `topY` (the top of the visible world).
   * Returns the entities created so the world can add them.
   */
  fill(topY, metres) {
    const created = { platforms: [], mites: [], orbs: [], powerups: [] };
    const d = difficultyAt(metres);
    let guard = 0;

    while (this.highestY > topY - 260 && guard < 40) {
      guard += 1;
      const gap = this.range(d.gapMin, d.gapMax);
      const y = this.highestY - gap;

      // Pick type.
      const width = this.range(d.widthMin, d.widthMax);
      let type = 'normal';
      const roll = this.rng();
      const movingC = d.movingChance;
      const breakC = movingC + d.breakingChance;
      const vanishC = breakC + d.vanishChance;
      if (roll < movingC) type = 'moving';
      else if (roll < breakC) type = 'breaking';
      else if (roll < vanishC) type = 'vanish';

      // Horizontal placement: keep inside the walls, within jump reach.
      let drift = this.range(-d.driftMax, d.driftMax);
      // Avoid stacking exactly on the previous platform's column for variety.
      if (Math.abs(drift) < 24) drift += Math.sign(drift || 1) * 34;
      const x = this.clampX(this.lastX + drift, width);

      const platform = new Platform({
        x,
        y,
        width,
        type,
        range: type === 'moving' ? this.range(30, Math.min(90, width > 70 ? 70 : 50)) : 60,
        speed: type === 'moving' ? this.range(45, 95) : 60,
        spring: this.rng() < d.springChance,
      });

      // Never let a spring sit on a breaking/vanish platform (unfair).
      if (platform.spring && type !== 'normal' && type !== 'moving') platform.spring = false;

      this.platforms.push(platform);
      created.platforms.push(platform);

      // Enemies
      if (type !== 'vanish' && this.rng() < d.miteChance) {
        const mite = new Mite(x, y - 26, {
          speed: d.miteSpeed,
          range: Math.min(60, width * 0.34),
        });
        this.mites.push(mite);
        created.mites.push(mite);
      }

      // Orbs, arc'd above the platform
      if (this.rng() < d.orbChance) {
        const count = 1 + Math.floor(this.rng() * 3);
        for (let i = 0; i < count; i += 1) {
          const ox = x + (i - (count - 1) / 2) * 26;
          const oy = y - 46 - Math.abs(i - (count - 1) / 2) * 8;
          const orb = new Orb(this.clampX(ox, 24), oy);
          this.orbs.push(orb);
          created.orbs.push(orb);
        }
      }

      // Power-ups, guaranteed but sparse.
      this.rowsSincePowerup += 1;
      if (this.rowsSincePowerup > 14 && this.rng() < d.powerupChance + 0.02) {
        const pwType = POWERUP_TYPES[Math.floor(this.rng() * POWERUP_TYPES.length)];
        const pw = new Powerup(x, y - 64, pwType);
        this.powerups.push(pw);
        created.powerups.push(pw);
        this.rowsSincePowerup = 0;
      }

      this.highestY = y;
      this.lastX = x;
    }

    return created;
  }

  /** Drop entities well below the camera to keep memory flat. */
  prune(cameraY) {
    const cutoff = cameraY + VIEW.height + 400;
    this.platforms = this.platforms.filter((p) => p.y < cutoff);
    this.mites = this.mites.filter((m) => m.y < cutoff && !m.dead);
    this.orbs = this.orbs.filter((o) => o.y < cutoff && !o.dead);
    this.powerups = this.powerups.filter((p) => p.y < cutoff && !p.dead);
  }
}
