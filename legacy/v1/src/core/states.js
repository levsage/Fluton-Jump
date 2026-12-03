/** App-level screen states (kept in its own module to avoid import cycles). */
export const STATE = Object.freeze({
  BOOT: 'boot',
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  OVER: 'over',
  DRESSING: 'dressing',
  LEADERBOARD: 'leaderboard',
  HOW_TO: 'howto',
});
