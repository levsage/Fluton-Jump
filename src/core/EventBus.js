export const EVENTS = Object.freeze({
  BOUNCE: 'bounce',
  SPRING: 'spring',
  ORB: 'orb',
  MITE_STOMP: 'mite:stomp',
  POWERUP: 'powerup',
  HURT: 'hurt',
  GAME_OVER: 'gameover',
  ALTITUDE: 'altitude',
  LEVEL_UP: 'levelup',
});

/** Tiny synchronous event bus. */
export class EventBus {
  constructor() {
    this.handlers = new Map();
  }

  on(type, fn) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type).add(fn);
    return () => this.off(type, fn);
  }

  off(type, fn) {
    this.handlers.get(type)?.delete(fn);
  }

  emit(type, payload) {
    const set = this.handlers.get(type);
    if (!set) return;
    for (const fn of set) fn(payload);
  }

  clear() {
    this.handlers.clear();
  }
}
