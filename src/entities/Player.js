import { PHYSICS, PLAYER, VIEW, POWERUPS } from '../config/constants.js';
import { clamp } from '../rendering/palette.js';

export class Player {
  constructor(x, y) {
    this.width = PLAYER.width;
    this.height = PLAYER.height;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.prevBottom = y + this.height / 2;
    this.jetTime = 0;
    this.magnetTime = 0;
    this.shieldTime = 0;
    this.slowTime = 0;
    this.blink = 0;
    this.blinkTimer = 2.4;
    this.invuln = 0;
    this.hidden = false;
    this.hurtFlash = 0;
  }

  get left() {
    return this.x - this.width / 2;
  }
  get right() {
    return this.x + this.width / 2;
  }
  get top() {
    return this.y - this.height / 2;
  }
  get bottom() {
    return this.y + this.height / 2;
  }

  respawn(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.prevBottom = y + this.height / 2;
    this.jetTime = 0;
    this.magnetTime = 0;
    this.shieldTime = 0;
    this.slowTime = 0;
    this.invuln = 1.2;
    this.hurtFlash = 0;
  }

  update(dt, axis, world, { allowControl = true } = {}) {
    // Timers
    this.jetTime = Math.max(0, this.jetTime - dt);
    this.magnetTime = Math.max(0, this.magnetTime - dt);
    this.shieldTime = Math.max(0, this.shieldTime - dt);
    this.slowTime = Math.max(0, this.slowTime - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 3);

    // Blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blink = Math.min(1, this.blink + dt * 9);
      if (this.blink >= 1) {
        this.blink = 0;
        this.blinkTimer = 2 + Math.random() * 3;
      }
    }

    // Horizontal movement
    const dir = allowControl ? axis : 0;
    if (dir !== 0) {
      const accel = PHYSICS.moveAccel * (this.onGroundLike ? 1 : PHYSICS.airControl);
      this.vx += dir * accel * dt;
      this.facing = dir;
    } else {
      const drag = PHYSICS.drag * dt;
      if (Math.abs(this.vx) <= drag) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * drag;
    }
    this.vx = clamp(this.vx, -PHYSICS.maxSpeed, PHYSICS.maxSpeed);

    // Gravity, reduced while floating
    const gravity = PHYSICS.gravity * (this.slowTime > 0 ? 0.55 : 1);
    this.vy += gravity * dt;
    if (this.vy > PHYSICS.maxFall) this.vy = PHYSICS.maxFall;

    // Jetpack: sustained lift
    if (this.jetTime > 0) {
      this.vy = Math.min(this.vy, -520);
    }

    this.prevBottom = this.bottom;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Side walls bounce
    const minX = PLAYER.wallPad + this.width / 2;
    const maxX = VIEW.width - PLAYER.wallPad - this.width / 2;
    if (this.x < minX) {
      this.x = minX;
      this.vx = Math.abs(this.vx) * 0.45;
      world?.onWallHit?.(this.x, this.y);
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = -Math.abs(this.vx) * 0.45;
      world?.onWallHit?.(this.x, this.y);
    }
  }

  get onGroundLike() {
    return Math.abs(this.vy) < 1;
  }

  bounce(strength = PHYSICS.jump) {
    this.vy = strength;
    this.prevBottom = this.bottom;
  }

  hurt(world) {
    if (this.invuln > 0) return 'ignored';
    if (this.shieldTime > 0) {
      this.shieldTime = 0;
      this.invuln = 1.1;
      this.hurtFlash = 1;
      world?.emitEvent?.('shield-break');
      return 'shield';
    }
    return 'dead';
  }

  applyPowerup(type) {
    const cfg = POWERUPS[type];
    if (!cfg) return;
    if (type === 'jetpack') {
      this.jetTime = cfg.duration;
      this.vy = Math.min(this.vy, PHYSICS.jetpackJump);
    } else if (type === 'magnet') this.magnetTime = cfg.duration;
    else if (type === 'shield') this.shieldTime = cfg.duration;
    else if (type === 'slow') this.slowTime = cfg.duration;
  }

  /** Restitution used when landing on a mite. */
  stompBounce() {
    this.vy = PHYSICS.jump * 0.92;
  }
}
