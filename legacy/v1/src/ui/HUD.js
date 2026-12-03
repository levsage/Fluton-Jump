import { el, fmt, clear } from './dom.js';
import { POWERUPS } from '../config/constants.js';

/** In-run HUD: altitude, score, orbs, power-up timers, touch controls. */
export class HUD {
  constructor(game) {
    this.game = game;
    this.root = el('div', { class: 'hud', 'aria-live': 'off' });
    this.build();
    game.root.querySelector('#ui').append(this.root);
    this.visible = false;
    this.setVisible(false);
  }

  build() {
    clear(this.root);
    this.altValue = el('span', { class: 'hud__alt-value' }, '0');
    this.scoreValue = el('span', { class: 'hud__score-value' }, '0');
    this.orbValue = el('span', { class: 'hud__orb-value' }, '0');
    this.bestValue = el('span', { class: 'hud__best-value' }, fmt.int(this.game.profile.best));
    this.powerStrip = el('div', { class: 'hud__powers' });

    const stat = (label, valueNode, cls = '') =>
      el('div', { class: `hud__stat ${cls}` }, [el('span', { class: 'hud__label' }, label), valueNode]);

    this.root.append(
      el('div', { class: 'hud__top' }, [
        el('div', { class: 'hud__row' }, [
          stat('ALTITUDE', el('span', { class: 'hud__alt' }, [this.altValue, el('i', {}, 'm')])),
          stat('SCORE', this.scoreValue, 'hud__stat--right'),
        ]),
        el('div', { class: 'hud__row hud__row--sub' }, [
          el('div', { class: 'hud__chips' }, [
            el('span', { class: 'chip chip--orb' }, [el('i', { class: 'dot dot--orb' }), this.orbValue]),
            el('span', { class: 'chip chip--best' }, [el('i', { class: 'dot dot--best' }), this.bestValue]),
          ]),
          el('button', {
            class: 'icon-btn icon-btn--tiny',
            'aria-label': 'Pause game',
            onClick: () => this.game.pause(),
            html: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.4" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.4" fill="currentColor"/></svg>',
          }),
        ]),
        this.powerStrip,
      ]),
      this.buildControls(),
    );
  }

  buildControls() {
    this.leftBtn = el('button', {
      class: 'pad pad--left',
      'aria-label': 'Move left',
      html: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    });
    this.rightBtn = el('button', {
      class: 'pad pad--right',
      'aria-label': 'Move right',
      html: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    });
    this.boostBtn = el('button', {
      class: 'pad pad--boost',
      'aria-label': 'Shoot energy bolt',
      html: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="currentColor"/></svg>',
    });

    const hold = (btn, dir) => {
      const down = (e) => {
        e.preventDefault();
        this.game.audio.unlock();
        btn.classList.add('is-down');
        this.game.input.setPointerDir(dir);
      };
      const up = (e) => {
        e.preventDefault();
        btn.classList.remove('is-down');
        this.game.input.setPointerDir(0);
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    };
    hold(this.leftBtn, -1);
    hold(this.rightBtn, 1);
    this.boostBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.game.audio.unlock();
      this.game.input.queueAction();
      this.boostBtn.classList.add('is-down');
      setTimeout(() => this.boostBtn.classList.remove('is-down'), 120);
    });

    return el('div', { class: 'hud__controls' }, [this.leftBtn, this.boostBtn, this.rightBtn]);
  }

  setVisible(v) {
    this.visible = v;
    this.root.classList.toggle('hud--visible', v);
  }

  reset() {
    this.setAltitude(0);
    this.setScore(0);
    this.setOrbs(0);
    this.bestValue.textContent = fmt.int(this.game.profile.best);
    clear(this.powerStrip);
    this.powerTimers = new Map();
  }

  setAltitude(metres) {
    this.altValue.textContent = fmt.int(metres);
    this.altValue.parentElement.classList.remove('pop');
    void this.altValue.offsetWidth;
    this.altValue.parentElement.classList.add('pop');
  }

  setScore(score) {
    this.scoreValue.textContent = fmt.int(score);
  }

  setOrbs(n) {
    this.orbValue.textContent = fmt.int(n);
  }

  showPowerup(type) {
    const cfg = POWERUPS[type];
    if (!cfg) return;
    const existing = this.powerStrip.querySelector(`[data-power="${type}"]`);
    if (existing) return;
    const node = el('div', { class: 'power', dataset: { power: type } }, [
      el('span', { class: 'power__name' }, cfg.label),
      el('span', { class: 'power__bar' }, [el('i')]),
    ]);
    this.powerStrip.append(node);
    this.powerTimers ??= new Map();
    this.powerTimers.set(type, node);
  }

  tick(dt, world) {
    this.setScore(world.score);
    this.setAltitude(world.altitudeMetres);
    if (!this.powerTimers) return;
    const player = world.player;
    const map = {
      jetpack: player.jetTime,
      magnet: player.magnetTime,
      shield: player.shieldTime,
      slow: player.slowTime,
    };
    for (const [type, node] of this.powerTimers) {
      const time = map[type] ?? 0;
      const cfg = POWERUPS[type];
      if (time <= 0) {
        node.remove();
        this.powerTimers.delete(type);
        continue;
      }
      const frac = Math.max(0, Math.min(1, time / cfg.duration));
      node.querySelector('.power__bar i').style.transform = `scaleX(${frac})`;
    }
  }

  flash(text) {
    const node = el('div', { class: 'hud__flash' }, text);
    this.root.append(node);
    setTimeout(() => node.remove(), 700);
  }

  hurt() {
    this.root.classList.add('hud--hurt');
    setTimeout(() => this.root.classList.remove('hud--hurt'), 320);
  }
}
