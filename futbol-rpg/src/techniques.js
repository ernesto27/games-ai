/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {Match['players'][number]} Player */

export const specials = /** @type {const} */ ([
  { name: 'Dribble', title: 'Ghost Step', cost: 16, bonus: 22 },
  { name: 'Pass', title: 'Laser Thread', cost: 12, bonus: 16 },
]);
export const slide = /** @type {const} */ ({ title: 'Iron Slide', cost: 10, bonus: 11 });
/** @typedef {typeof specials[number]} Special */
/** @typedef {{title:typeof slide.title, playerId:number}} Counter */

/** @param {Player} player @param {Special} move */
export function canUseTechnique(player, move) {
  return player.role !== 'keeper' && player.energy >= move.cost;
}
