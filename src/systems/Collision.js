/** Axis-aligned overlap test for circle-ish entities with a small forgiveness margin. */
export function overlaps(a, b, pad = 0) {
  return a.left - pad < b.right && a.right + pad > b.left && a.top - pad < b.bottom && a.bottom + pad > b.top;
}

export function circleHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy <= (ar + br) * (ar + br);
}

/**
 * One-way platform landing test.
 * Returns true when the player's feet crossed the platform top this step
 * while moving down.
 */
export function landsOn(player, platform) {
  if (platform.dead) return false;
  const feet = player.bottom;
  const prevFeet = player.prevBottom;
  const top = platform.y;
  const withinX = player.right > platform.left + 2 && player.left < platform.right - 2;
  return withinX && player.vy >= 0 && prevFeet <= top + 4 && feet >= top;
}

/** Whether the player is far enough below to be considered falling out. */
export function isBelowView(player, cameraY, viewHeight) {
  return player.y - cameraY > viewHeight + 80;
}
