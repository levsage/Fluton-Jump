/** A floating power-up capsule. */
export class Powerup {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.width = 34;
    this.height = 30;
    this.dead = false;
  }
}
