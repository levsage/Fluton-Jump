import { STORAGE_KEYS } from '../config/constants.js';
import { Storage } from './Storage.js';

/**
 * Local, offline-first leaderboard (top 20 runs).
 * Kept separate from the cloud so the game always works without a network.
 */
export class LocalLeaderboard {
  constructor() {
    this.rows = Array.isArray(Storage.get(STORAGE_KEYS.scores, null))
      ? Storage.get(STORAGE_KEYS.scores, [])
      : [];
  }

  submit({ name, score, metres, orbs, level, skin }) {
    const row = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: (name || 'Anonymous').slice(0, 14),
      score: Math.round(score),
      metres: Math.round(metres),
      orbs: Math.round(orbs),
      level: level ?? 1,
      skin: skin ?? 'classic',
      date: Date.now(),
    };
    this.rows.push(row);
    this.sort();
    this.rows = this.rows.slice(0, 20);
    Storage.set(STORAGE_KEYS.scores, this.rows);
    return row;
  }

  sort() {
    this.rows.sort((a, b) => b.score - a.score || b.metres - a.metres);
  }

  top(n = 10) {
    return this.rows.slice(0, n);
  }

  /** 1-based rank of a just-submitted row, or null. */
  rankOf(id) {
    const i = this.rows.findIndex((r) => r.id === id);
    return i < 0 ? null : i + 1;
  }

  best() {
    return this.rows[0]?.score ?? 0;
  }

  clear() {
    this.rows = [];
    Storage.set(STORAGE_KEYS.scores, this.rows);
  }
}
