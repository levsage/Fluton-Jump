let orbId = 1;

/** A fluton orb — collectible currency + score. */
export class Orb {
  constructor(x, y, value = 1) {
    this.id = orbId++;
    this.x = x;
    this.y = y;
    this.value = value;
    this.phase = Math.random() * Math.PI * 2;
    this.dead = false;
    this.collected = false;
  }
}

export function resetOrbIds() {
  orbId = 1;
}
