import { clamp } from '../rendering/palette.js';

/**
 * Difficulty ramps with altitude (metres). Everything here is pure and
 * testable — no randomness.
 */
export function difficultyAt(metres) {
  const t = clamp(metres / 2600, 0, 1);
  const eased = Math.pow(t, 0.85);
  return {
    t,
    /** Vertical gap between platforms. */
    gapMin: 58 + 14 * eased,
    gapMax: 84 + 18 * eased,
    /** Horizontal drift allowed between consecutive platforms. */
    driftMax: 150 + 40 * eased,
    /** Platform width range. */
    widthMin: 74 - 26 * eased,
    widthMax: 100 - 30 * eased,
    /** Chance a platform is a special type. */
    movingChance: 0.06 + 0.2 * eased,
    breakingChance: 0.04 + 0.18 * eased,
    vanishChance: 0.02 + 0.12 * eased,
    springChance: 0.1 - 0.03 * eased,
    /** Chance a platform hosts a mite. */
    miteChance: 0.05 + 0.24 * eased,
    /** Chance a platform hosts an orb cluster. */
    orbChance: 0.55 - 0.12 * eased,
    powerupChance: 0.055,
    /** Horizontal enemy speed. */
    miteSpeed: 45 + 55 * eased,
  };
}
