import { VIEW } from '../config/constants.js';
import { clamp, lerp } from '../rendering/palette.js';

/** Vertical-only camera that ratchets upward as the player climbs. */
export class Camera {
  constructor({ startY = 0, followOffset = VIEW.height * 0.58 } = {}) {
    this.y = startY;
    this.followOffset = followOffset;
    this.startY = startY;
    this.shake = 0;
  }

  reset(startY = this.startY) {
    this.y = startY;
    this.startY = startY;
    this.shake = 0;
  }

  update(dt, playerY, { smooth = true } = {}) {
    const target = playerY - this.followOffset;
    // Camera only moves up (decreasing y).
    if (target < this.y) {
      this.y = smooth ? lerp(this.y, target, clamp(dt * 14, 0, 1)) : target;
    }
    // Never show above the start line.
    this.y = Math.min(this.y, this.startY);
  }

  /** Player's screen position for a given world y. */
  screenY(worldY) {
    return worldY - this.y;
  }

  /** Metres climbed since the start. */
  altitude(playerY) {
    return Math.max(0, (this.startY - Math.min(this.y, playerY)) / 10);
  }
}
