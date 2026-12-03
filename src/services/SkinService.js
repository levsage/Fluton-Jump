import { STORAGE_KEYS } from '../config/constants.js';
import { Storage } from './Storage.js';
import { SKINS, skinById } from '../config/skins.js';

/** Owned skins + active selection. */
export class SkinService {
  constructor(wallet) {
    this.wallet = wallet;
    const saved = Storage.get(STORAGE_KEYS.skins, null);
    this.owned = new Set(Array.isArray(saved) ? saved : ['classic']);
    this.owned.add('classic');
    this.active = Storage.get(`${STORAGE_KEYS.skins}.active`, 'classic');
    if (!this.owned.has(this.active)) this.active = 'classic';
  }

  list() {
    return SKINS.map((s) => ({
      ...s,
      owned: this.owned.has(s.id),
      active: this.active === s.id,
    }));
  }

  get activeSkin() {
    return skinById(this.active);
  }

  get activeId() {
    return this.active;
  }

  buy(id) {
    const skin = skinById(id);
    if (!skin || this.owned.has(id)) return { ok: false, reason: 'owned' };
    if (this.wallet.balance < skin.price) return { ok: false, reason: 'funds' };
    if (!this.wallet.spend(skin.price)) return { ok: false, reason: 'funds' };
    this.owned.add(id);
    this.persist();
    return { ok: true, skin };
  }

  equip(id) {
    if (!this.owned.has(id)) return false;
    this.active = id;
    Storage.set(`${STORAGE_KEYS.skins}.active`, id);
    return true;
  }

  persist() {
    Storage.set(STORAGE_KEYS.skins, [...this.owned]);
  }
}
