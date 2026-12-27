import { distance, giveBall } from './actions.js';
import { inPenaltyArea, pitch } from './match.js';

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */

// How often a lost dribble was a foul, as in AI matches (see `afterPlay` in competition.js).
export const foulChance = 0.28;
// Rivals retreat this far from the ball.
const retreatMetres = 9.15;

/** Whether a play can be given as a foul: an outfielder tackled the dribbler. One in the area he
 * attacks would be a penalty, which practice play does not have yet.
 * @param {import('./actions.js').ActionResult} action @param {Match['players']} players */
export function canBeFoul({ action, outcome, actorId, playerId }, players) {
  const fouled = players[actorId];
  return (
    action === 'Dribble' &&
    outcome === 'Tackled' &&
    players[playerId].role !== 'keeper' &&
    !inPenaltyArea(fouled, fouled.team)
  );
}

/** Give the ball back to the fouled player where he fell, with the rivals sent back. The user
 * must then pass or shoot; the CPU waits a second and plays on.
 * @param {Match} match @param {Match['players'][number]} taker */
export function startFreeKick(match, taker) {
  for (const p of match.players) {
    p.moving = false;
    if (p.team === taker.team || p.role === 'keeper') continue;
    const gap = distance(p, taker);
    if (gap >= retreatMetres) continue;
    // A rival on the very same spot backs off toward his own goal.
    const ux = gap ? (p.x - taker.x) / gap : taker.team === 'home' ? 1 : -1;
    const uy = gap ? (p.y - taker.y) / gap : 0;
    p.x = Math.max(1, Math.min(pitch.width - 1, taker.x + ux * retreatMetres));
    p.y = Math.max(2, Math.min(pitch.height - 2, taker.y + uy * retreatMetres));
  }
  match.controlledId = taker.id;
  giveBall(match, taker);
  match.engaged.clear();
  match.defenderOrder.length = 0;
  match.touchStartTick = null;
  match.freeKick = taker.team === 'home';
  if (match.cpu && taker.team === 'away') {
    match.cpu.remainingTicks = match.cpu.hz;
    match.cpu.lastOwner = -1;
  }
}
