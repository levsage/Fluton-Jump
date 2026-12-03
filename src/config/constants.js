/**
 * Fluton Jump — global tuning constants.
 * All gameplay values are in logical (canvas) pixels and seconds.
 */

export const VIEW = Object.freeze({
  width: 420,
  height: 700,
});

export const PHYSICS = Object.freeze({
  gravity: 2050,
  /** Base bounce when landing on a normal platform. */
  jump: -760,
  /** Bouncy "boing" spring pads. */
  springJump: -1180,
  /** Jetpack burst launch. */
  jetpackJump: -1500,
  moveAccel: 2800,
  airControl: 0.82,
  maxSpeed: 400,
  /** Horizontal drag per second when no input is held. */
  drag: 1500,
  /** Terminal fall speed. */
  maxFall: 1500,
  coyoteTime: 0.09,
});

export const PLAYER = Object.freeze({
  width: 44,
  height: 44,
  /** Keeps Fluton fully inside the side walls. */
  wallPad: 8,
});

/** Derived reach maths, shared with the level generator and tests. */
export const LEVEL_REACH = Object.freeze({
  /** Peak rise of a normal bounce, in px: v² / 2g. */
  maxJumpHeight: Math.round((PHYSICS.jump * PHYSICS.jump) / (2 * PHYSICS.gravity)),
  /** Horizontal distance coverable during one full bounce. */
  maxDrift: Math.round((PHYSICS.maxSpeed * 2 * Math.abs(PHYSICS.jump)) / PHYSICS.gravity),
});

export const PLATFORM = Object.freeze({
  height: 18,
  minWidth: 52,
  maxWidth: 96,
  startWidth: 88,
  scrollSpeed: 0, // world scrolls via camera only
});

export const SCORING = Object.freeze({
  /** Logical pixels climbed per "metre" shown in the HUD. */
  pxPerMetre: 10,
  orb: 10,
  mite: 25,
});

export const TIMING = Object.freeze({
  fixedStep: 1 / 120,
  maxFrame: 0.25,
});

export const POWERUPS = Object.freeze({
  jetpack: { duration: 2.6, label: 'JETPACK' },
  magnet: { duration: 8, label: 'MAGNET' },
  shield: { duration: 10, label: 'SHIELD' },
  slow: { duration: 5, label: 'FLOAT' },
});

export const STORAGE_KEYS = Object.freeze({
  profile: 'fluton.profile.v1',
  settings: 'fluton.settings.v1',
  wallet: 'fluton.wallet.v1',
  skins: 'fluton.skins.v1',
  scores: 'fluton.scores.v1',
});

/** Altitude bands used for sky palettes and difficulty flavour. */
export const BANDS = Object.freeze([
  { at: 0, name: 'Dawn Deck', top: '#8fd3ff', bottom: '#dff3ff' },
  { at: 250, name: 'Cloud Line', top: '#6fc0ff', bottom: '#c9ecff' },
  { at: 700, name: 'Golden Hour', top: '#ffb37b', bottom: '#ffe2b8' },
  { at: 1300, name: 'Violet Drift', top: '#8b6bff', bottom: '#e2c4ff' },
  { at: 2200, name: 'Midnight Sky', top: '#141a4d', bottom: '#3b2a7a' },
  { at: 3400, name: 'Aurora Reach', top: '#05263b', bottom: '#0f6b6b' },
  { at: 5000, name: 'Starfall', top: '#05070f', bottom: '#1b1140' },
]);
