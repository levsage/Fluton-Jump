import { TIMING } from '../config/constants.js';

/**
 * Fixed-timestep loop with interpolation-friendly alpha.
 * update(dt) is called with a constant dt; render(alpha, dt) once per frame.
 */
export class GameLoop {
  constructor({ update, render }) {
    this.update = update;
    this.render = render;
    this.running = false;
    this.accumulator = 0;
    this.lastTime = 0;
    this.rafId = null;
    this.frame = this.frame.bind(this);
    this.paused = false;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    if (this.rafId != null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  setPaused(paused) {
    this.paused = paused;
    if (!paused) this.lastTime = performance.now();
  }

  frame(now) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.frame);

    let delta = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!Number.isFinite(delta) || delta < 0) delta = 0;
    delta = Math.min(delta, TIMING.maxFrame);

    if (this.paused) {
      this.render(1, 0);
      return;
    }

    this.accumulator += delta;
    const step = TIMING.fixedStep;
    let guard = 0;
    while (this.accumulator >= step && guard < 8) {
      this.update(step);
      this.accumulator -= step;
      guard += 1;
    }
    this.render(this.accumulator / step, delta);
  }
}
