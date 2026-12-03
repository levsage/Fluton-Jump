let miteId = 1;

/** Soot mite: patrols a platform; stomp or shoot it. */
export class Mite {
  constructor(x, y, { speed = 55, range = 60, width = 34 } = {}) {
    this.id = miteId++;
    this.x = x;
    this.baseX = x;
    this.y = y;
    this.width = width;
    this.height = width;
    this.speed = speed;
    this.range = range;
    this.phase = Math.random() * Math.PI * 2;
    this.dead = false;
    this.stomped = false;
    this.deadTime = 0;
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

  update(dt, time) {
    if (this.stomped) {
      this.deadTime += dt;
      if (this.deadTime > 0.35) this.dead = true;
      return;
    }
    this.x = this.baseX + Math.sin(time * (this.speed / Math.max(12, this.range)) + this.phase) * this.range;
  }

  stomp() {
    this.stomped = true;
    this.deadTime = 0;
  }
}

export function resetMiteIds() {
  miteId = 1;
}
