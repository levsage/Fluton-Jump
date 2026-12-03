import { World } from './World.js';
import { GameLoop } from './GameLoop.js';
import { EventBus, EVENTS } from './EventBus.js';
import { Input } from './Input.js';
import { Renderer } from '../rendering/Renderer.js';
import { AudioManager } from '../systems/AudioManager.js';
import { UIManager } from '../ui/UIManager.js';
import { HUD } from '../ui/HUD.js';
import { ProfileService, levelFromXp } from '../services/ProfileService.js';
import { WalletService } from '../services/WalletService.js';
import { SkinService } from '../services/SkinService.js';
import { SettingsService } from '../services/SettingsService.js';
import { LocalLeaderboard } from '../services/Leaderboard.js';

import { STATE } from './states.js';

export { STATE };

export class Game {
  constructor(root) {
    this.root = root;
    this.bus = new EventBus();
    this.settings = new SettingsService();
    this.profile = new ProfileService();
    this.wallet = new WalletService();
    this.skins = new SkinService(this.wallet);
    this.leaderboard = new LocalLeaderboard();
    this.audio = new AudioManager();
    this.input = new Input(window);

    const canvas = root.querySelector('#stage');
    this.renderer = new Renderer(canvas);
    this.world = new World({
      bus: this.bus,
      audio: this.audio,
      skin: this.skins.activeId,
    });

    this.state = STATE.BOOT;
    this.lastRun = null;
    this.listeners = [];

    this.ui = new UIManager(this);
    this.hud = new HUD(this);

    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: (alpha) => this.render(alpha),
    });

    this.applySettings();
    this.bindEvents();
    this.attachPointerControls();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === STATE.PLAYING) this.pause();
    });

    this.setState(STATE.MENU);
    this.loop.start();
  }

  bindEvents() {
    this.bus.on(EVENTS.ORB, () => {
      this.wallet.add(1);
      this.ui.pulseWallet();
      this.hud.setOrbs(this.world.orbsCollected);
    });
    this.bus.on(EVENTS.ALTITUDE, ({ metres }) => {
      this.audio.setIntensity(Math.min(1, metres / 900));
      this.hud.setAltitude(metres);
    });
    this.bus.on(EVENTS.POWERUP, ({ type }) => this.hud.showPowerup(type));
    this.bus.on(EVENTS.GAME_OVER, (payload) => this.onGameOver(payload));
    this.bus.on(EVENTS.SPRING, () => this.hud.flash('BOING'));
    this.bus.on(EVENTS.HURT, ({ shielded }) => {
      if (!shielded) this.hud.hurt();
    });
  }

  applySettings() {
    this.audio.setMusic(this.settings.get('music'));
    this.audio.setSfx(this.settings.get('sfx'));
    this.root.classList.toggle('reduced-motion', !!this.settings.get('reducedMotion'));
  }

  handleResize() {
    const app = this.root;
    this.renderer.resize(app.clientWidth, app.clientHeight);
    this.world.viewHeight = this.renderer.viewHeight;
    this.world.camera.followOffset = this.renderer.viewHeight * 0.6;

    // Publish the play column so the HUD / panels can align to it on wide screens.
    const { offsetX, scale, viewWidth } = this.renderer;
    app.style.setProperty('--play-left', `${Math.round(offsetX)}px`);
    app.style.setProperty('--play-width', `${Math.round(viewWidth * scale)}px`);
  }

  /** Pointer: hold left/right halves, tap ⚡ to shoot. */
  attachPointerControls() {
    const canvasLayer = this.root;
    const isUiTarget = (el) => el.closest('button, a, input, .panel, .screen--overlay, .hud');

    const setDir = (clientX) => {
      const { x } = this.renderer.toLogical(clientX, 0);
      if (x < 70) this.input.setPointerDir(-1);
      else if (x > 350) this.input.setPointerDir(1);
      else this.input.setPointerDir(0);
    };

    let activePointer = null;

    canvasLayer.addEventListener('pointerdown', (e) => {
      if (isUiTarget(e.target)) return;
      this.audio.unlock();
      if (this.state !== STATE.PLAYING) return;
      activePointer = e.pointerId;
      setDir(e.clientX);
    });

    canvasLayer.addEventListener('pointermove', (e) => {
      if (activePointer !== e.pointerId || this.state !== STATE.PLAYING) return;
      if (e.pointerType === 'touch') setDir(e.clientX);
    });

    const release = (e) => {
      if (activePointer !== e.pointerId) return;
      activePointer = null;
      this.input.setPointerDir(0);
    };
    canvasLayer.addEventListener('pointerup', release);
    canvasLayer.addEventListener('pointercancel', release);
    canvasLayer.addEventListener('pointerleave', release);
  }

  update(dt) {
    this.input.update();
    if (this.state === STATE.PLAYING) {
      this.world.update(dt, this.input);
      this.hud.tick(dt, this.world);
      this.ui.syncLive(this.world);
    } else if (this.state === STATE.OVER) {
      this.world.update(dt, null);
    } else if (this.state === STATE.MENU || this.state === STATE.DRESSING) {
      this.world.time += dt;
    }
  }

  render(alpha) {
    // Paused freezes the loop, so drive the renderer with a tiny fixed step to
    // keep the scene visible (just not moving).
    const dt = this.state === STATE.PAUSED ? 1 / 120 : Math.max(1 / 240, Math.min(1 / 30, alpha || 1 / 60));
    this.renderer.render(this.world, alpha, dt);
  }

  setState(next) {
    if (this.state === next) return;
    const prev = this.state;
    this.state = next;
    this.input.enabled = next === STATE.PLAYING;
    this.loop.setPaused(next === STATE.PAUSED);
    this.root.dataset.state = next;
    this.ui.render(next, { prev });
    this.hud.setVisible(next === STATE.PLAYING || next === STATE.PAUSED);
  }

  startRun() {
    this.audio.unlock();
    this.world.skin = this.skins.activeId;
    this.world.reset();
    this.world.player.hidden = false;
    this.hud.reset();
    this.setState(STATE.PLAYING);
    this.audio.startMusic();
    this.audio.play('ui');
  }

  pause() {
    if (this.state !== STATE.PLAYING) return;
    this.setState(STATE.PAUSED);
    this.audio.stopMusic();
  }

  resume() {
    if (this.state !== STATE.PAUSED) return;
    this.setState(STATE.PLAYING);
    this.audio.startMusic();
  }

  quitToMenu() {
    this.audio.stopMusic();
    this.setState(STATE.MENU);
  }

  onGameOver(payload) {
    this.audio.stopMusic();
    this.audio.play('gameover');

    // Record the run first so the summary shows the *new* level, not the old one.
    const result = this.profile.recordRun({
      score: payload.score,
      metres: payload.metres,
      orbs: payload.orbs,
    });
    const row = this.leaderboard.submit({
      name: this.profile.name,
      score: payload.score,
      metres: payload.metres,
      orbs: payload.orbs,
      level: result.level,
      skin: this.skins.activeId,
    });

    this.world.player.hidden = false;
    this.lastRun = {
      ...payload,
      ...result,
      rank: this.leaderboard.rankOf(row.id),
      xp: levelFromXp(this.profile.profile.xp),
      best: this.profile.best,
    };
    if (result.levelsGained > 0) this.audio.play('levelup');
    setTimeout(() => this.setState(STATE.OVER), 620);
  }

  // --- UI intents ---------------------------------------------------------
  openDressingRoom() {
    this.audio.play('ui');
    this.setState(STATE.DRESSING);
  }

  openLeaderboard() {
    this.audio.play('ui');
    this.setState(STATE.LEADERBOARD);
  }

  openHowTo() {
    this.audio.play('ui');
    this.setState(STATE.HOW_TO);
  }

  backToMenu() {
    this.audio.play('ui');
    this.setState(STATE.MENU);
  }

  buyOrEquipSkin(id) {
    const item = this.skins.list().find((s) => s.id === id);
    if (!item) return { ok: false };
    if (item.owned) {
      this.skins.equip(id);
      this.world.skin = id;
      this.profile.setSkin(id);
      this.audio.play('ui');
      return { ok: true, equipped: true };
    }
    const res = this.skins.buy(id);
    if (res.ok) {
      this.skins.equip(id);
      this.world.skin = id;
      this.profile.setSkin(id);
      this.audio.play('powerup');
    } else {
      this.audio.play('hurt');
    }
    return res;
  }

  setName(name) {
    this.profile.setName(name);
    this.audio.play('ui');
  }
}
