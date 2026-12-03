export class Particle {
  constructor(
    x,
    y,
    { vx = 0, vy = 0, life = 0.6, size = 4, color = '#fff', kind = 'dot', gravity = 900 } = {},
  ) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
    this.kind = kind;
    this.gravity = gravity;
    this.dead = false;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) {
      this.dead = true;
      return;
    }
    this.vy += this.gravity * dt;
    this.vx *= 0.99;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }
}

export class Floater {
  constructor(x, y, text, { color = '#fff', size = 16, life = 0.9 } = {}) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
    this.dead = false;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
}
