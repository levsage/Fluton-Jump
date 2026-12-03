import { STORAGE_KEYS } from '../config/constants.js';
import { Storage } from './Storage.js';

const NAME_POOL = ['Skydrift', 'Nimbus', 'Puff', 'Zephyr', 'Cirrus', 'Breeze', 'Aether', 'Wisp'];

/** XP curve: level n needs 60 * n^1.35 cumulative points. */
export function xpForLevel(level) {
  return Math.round(60 * Math.pow(level, 1.35));
}

export function levelFromXp(xp) {
  let level = 1;
  let spent = 0;
  while (spent + xpForLevel(level) <= xp && level < 999) {
    spent += xpForLevel(level);
    level += 1;
  }
  return { level, into: xp - spent, need: xpForLevel(level), progress: (xp - spent) / xpForLevel(level) };
}

const randomName = () => {
  const pool = NAME_POOL[Math.floor(Math.random() * NAME_POOL.length)];
  return `${pool}${Math.floor(10 + Math.random() * 89)}`;
};

const randomId = () => `fl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export class ProfileService {
  constructor() {
    this.profile = this.load();
  }

  load() {
    const saved = Storage.get(STORAGE_KEYS.profile, null);
    if (saved && typeof saved === 'object') {
      return {
        id: saved.id || randomId(),
        name: saved.name || randomName(),
        xp: Number(saved.xp) || 0,
        best: Number(saved.best) || 0,
        bestMetres: Number(saved.bestMetres) || 0,
        runs: Number(saved.runs) || 0,
        orbsTotal: Number(saved.orbsTotal) || 0,
        skin: saved.skin || 'classic',
        createdAt: saved.createdAt || Date.now(),
      };
    }
    const fresh = {
      id: randomId(),
      name: randomName(),
      xp: 0,
      best: 0,
      bestMetres: 0,
      runs: 0,
      orbsTotal: 0,
      skin: 'classic',
      createdAt: Date.now(),
    };
    Storage.set(STORAGE_KEYS.profile, fresh);
    return fresh;
  }

  save() {
    Storage.set(STORAGE_KEYS.profile, this.profile);
    return this.profile;
  }

  get name() {
    return this.profile.name;
  }

  get level() {
    return levelFromXp(this.profile.xp);
  }

  get best() {
    return this.profile.best;
  }

  setName(name) {
    const clean = String(name || '')
      .trim()
      .slice(0, 14);
    if (clean.length >= 2) this.profile.name = clean;
    return this.save();
  }

  setSkin(skin) {
    this.profile.skin = skin;
    return this.save();
  }

  /** Record a finished run. Returns { newBest, levelsGained, level }. */
  recordRun({ score, metres, orbs }) {
    const before = levelFromXp(this.profile.xp).level;
    this.profile.runs += 1;
    this.profile.orbsTotal += orbs;
    this.profile.xp += Math.max(0, Math.round(score * 0.8 + orbs * 2));
    const newBest = score > this.profile.best;
    if (newBest) {
      this.profile.best = score;
      this.profile.bestMetres = Math.max(this.profile.bestMetres, Math.round(metres));
    }
    const after = levelFromXp(this.profile.xp).level;
    this.save();
    return { newBest, levelsGained: Math.max(0, after - before), level: after };
  }
}
