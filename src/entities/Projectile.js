export class Projectile {
  constructor(x, y, vy = -900) {
    this.x = x;
    this.y = y;
    this.vy = vy;
    this.width = 10;
    this.height = 20;
    this.dead = false;
  }

  update(dt) {
    this.y += this.vy * dt;
  }
}
