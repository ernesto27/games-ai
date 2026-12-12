/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {Match['players'][number]} Player */

export const specials = /** @type {const} */ ([
  { name: 'Dribble', title: 'Ghost Step', cost: 16, bonus: 22 },
  { name: 'Pass', title: 'Laser Thread', cost: 12, bonus: 16 },
  { name: 'Shoot', title: 'Comet Drive', cost: 24, bonus: 23 },
  { name: 'Shoot', title: 'Twin Arc', cost: 30, bonus: 36, partnerCost: 10, rangeMetres: 25 },
]);
export const slide = /** @type {const} */ ({ title: 'Iron Slide', cost: 10, bonus: 11 });
export const wall = /** @type {const} */ ({ title: 'Sky Wall', cost: 14, bonus: 12 });
/** @typedef {typeof specials[number]} Special */
/** @typedef {{title:typeof slide.title|typeof wall.title, playerId:number}} Counter */

/** @param {Player} player @param {Special} move @param {Player|undefined} target */
export function techniqueIssue(player, move, target) {
  if (player.role === 'keeper') return 'Outfield only';
  if (move.name === 'Shoot' && player.role !== 'forward') return 'Requires a forward';
  if (player.energy < move.cost) return 'Low energy';
  if ('partnerCost' in move) {
    if (
      !target ||
      target.team !== player.team ||
      target.id === player.id ||
      target.role !== 'midfielder'
    )
      return 'Choose a midfielder';
    if (Math.hypot(player.x - target.x, player.y - target.y) > move.rangeMetres)
      return 'Partner beyond ' + move.rangeMetres + ' m';
    if (target.energy < move.partnerCost) return 'Partner needs ' + move.partnerCost + ' energy';
  }
  return null;
}
