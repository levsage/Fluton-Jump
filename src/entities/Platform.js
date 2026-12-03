import { PLATFORM } from '../config/constants.js';

let nextId = 1;

export class Platform {
  /**
   * @param {object} o
   * @param {'normal'|'moving'|'breaking'|'vanish'} [o.type]
   */
  constructor({
    x,
    y,
    width = PLATFORM.startWidth,
    type = 'normal',
    range = 60,
    speed = 60,
    spring = false,
  }) {
    this.id = nextId++;
    this.baseX = x;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = PLATFORM.height;
    this.type = type;
    this.range = range;
    this.speed = speed;
    this.phase = Math.random() * Math.PI * 2;
    this.spring = spring;
    this.springX = x;
    this.springT = 0;
    this.breaking = false;
    this.broken = false;
    this.used = false;
    this.dead = false;
    this.breakTimer = 0;
    this.touched = false;
    this.hitCooldown = 0;
  }

  get left() {
    return this.x - this.width / 2;
  }
  get right() {
    return this.x + this.width / 2;
  }

  update(dt, time) {
    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    this.springT = Math.max(0, this.springT - dt * 3);

    if (this.type === 'moving' && !this.dead) {
      const t = time * (this.speed / this.range) + this.phase;
      this.x = this.baseX + Math.sin(t) * this.range;
      this.x = Math.max(this.width / 2 + 14, Math.min(406 - this.width / 2, this.x));
      this.springX = this.x;
    }

    if (this.breaking && !this.dead) {
      this.breakTimer -= dt;
      if (this.breakTimer <= 0) {
        this.broken = true;
        this.dead = true;
      }
    }
  }

  /** Called when the player lands on it. Returns true if it should be removed. */
  onLand(_player) {
    if (this.type === 'breaking' && !this.breaking) {
      this.breaking = true;
      this.breakTimer = 0.45;
    }
    if (this.type === 'vanish') {
      this.used = true;
      this.touched = true;
      this.dead = true;
      return true;
    }
    return false;
  }
}

export function resetPlatformIds() {
  nextId = 1;
}
