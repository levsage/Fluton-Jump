import { STORAGE_KEYS } from '../config/constants.js';
import { Storage } from './Storage.js';

/** Persistent fluton (orb) wallet. */
export class WalletService {
  constructor() {
    this.coins = Number(Storage.get(STORAGE_KEYS.wallet, 0)) || 0;
  }

  get balance() {
    return this.coins;
  }

  add(n) {
    this.coins = Math.max(0, this.coins + Math.floor(n));
    Storage.set(STORAGE_KEYS.wallet, this.coins);
    return this.coins;
  }

  spend(n) {
    if (this.coins < n) return false;
    this.coins -= Math.floor(n);
    Storage.set(STORAGE_KEYS.wallet, this.coins);
    return true;
  }
}
