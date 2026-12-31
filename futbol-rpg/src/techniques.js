/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {Match['players'][number]} Player */

export const specials = /** @type {const} */ ([
  { name: 'Dribble', title: 'Ghost Step', cost: 16, bonus: 22 },
  { name: 'Pass', title: 'Laser Thread', cost: 12, bonus: 16 },
]);
export const slide = /** @type {const} */ ({ title: 'Iron Slide', cost: 10, bonus: 11 });
/** Francescoli's and Riquelme's special shot. */
export const driveShot = /** @type {const} */ ({
  name: 'Shoot',
  title: 'Drive Shot',
  cost: 40,
  bonus: 50,
});
/** @typedef {typeof specials[number] | typeof driveShot} Special */
/** @typedef {{title:typeof slide.title, playerId:number}} Counter */

/** @param {string} team @param {number} number */
export function hasDriveShot(team, number) {
  return (team === 'RIV' && number === 9) || (team === 'BOC' && number === 10);
}

/** @param {Player} player @param {Special} move */
export function canUseTechnique(player, move) {
  if (move === driveShot && !player.hasDriveShot) return false;
  return player.role !== 'keeper' && player.energy >= move.cost;
}
