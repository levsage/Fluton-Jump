import { STORAGE_KEYS } from '../config/constants.js';
import { Storage } from './Storage.js';

const DEFAULTS = { music: true, sfx: true, reducedMotion: false };

export class SettingsService {
  constructor() {
    this.settings = { ...DEFAULTS, ...(Storage.get(STORAGE_KEYS.settings, {}) ?? {}) };
  }

  get(key) {
    return this.settings[key];
  }

  set(key, value) {
    this.settings[key] = value;
    Storage.set(STORAGE_KEYS.settings, this.settings);
    return value;
  }

  toggle(key) {
    return this.set(key, !this.settings[key]);
  }
}
