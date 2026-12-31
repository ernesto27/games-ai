import { distance, giveBall } from './actions.js';
import { countStoppage } from './addedTime.js';
import { placeKickoff } from './competition.js';
import { inPenaltyArea, pitch, random } from './match.js';

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** Where a penalty goes, and where the keeper dives, as the kicker sees the goal.
 * @typedef {'Left'|'Center'|'Right'} Aim */

/** @type {ReadonlyArray<Aim>} */
export const aims = ['Left', 'Center', 'Right'];
const spotMetres = 11;
// Everyone else waits this far from the goal line, outside the area and its arc.
const waitingMetres = 21;
// A keeper who picks the kicker's side stops it this often when both are equally good. With a
// one in three guess, about four penalties in five go in, as in AI matches.
const saveChance = 0.65;
const shotCost = 12;
const saveCost = 6;

/** Put the ball on the spot with only the kicker and the keeper near it.
 * @param {Match} match @param {Match['players'][number]} taker */
export function startPenalty(match, taker) {
  countStoppage(match, 'Penalty');
  const side = taker.team === 'home' ? 'home' : 'away';
  const goalX = side === 'home' ? pitch.width : 0;
  const inward = side === 'home' ? -1 : 1;
  const spot = { x: goalX + inward * spotMetres, y: pitch.height / 2 };
  for (const p of match.players) {
    p.moving = false;
    if (p === taker || p.role === 'keeper') continue;
    if (inPenaltyArea(p, side) || distance(p, spot) < waitingMetres - spotMetres)
      p.x = goalX + inward * waitingMetres;
  }
  Object.assign(taker, spot);
  Object.assign(keeperAgainst(match, side), { x: goalX + inward, y: pitch.height / 2 });
  match.controlledId = taker.id;
  giveBall(match, taker);
  match.engaged.clear();
  match.defenderOrder.length = 0;
  match.touchStartTick = null;
  match.penalty = side;
  // Both the user's kick and his keeper's dive wait for a choice.
  match.encounter = { defenderIds: [], manual: true };
}

/** @param {Match} match @param {'home'|'away'} side */
export function keeperAgainst(match, side) {
  const keeper = match.players.find((p) => p.team !== side && p.role === 'keeper');
  if (!keeper) throw new Error('Missing goalkeeper');
  return keeper;
}

/** Take the pending penalty. The user picks where to shoot, or where his keeper dives, and the
 * CPU guesses the other. A keeper who goes the wrong way never stops it.
 * @param {Match} match @param {Aim} choice @returns {boolean} Whether there was one to take. */
export function takePenalty(match, choice) {
  const side = match.penalty;
  if (!side) return false;
  const taker = match.players[match.controlledId];
  const keeper = keeperAgainst(match, side);
  const guess = aims[Math.floor(random(match) * aims.length)];
  const [aim, dive] = side === 'home' ? [choice, guess] : [guess, choice];
  const chance = saveChance + (keeper.skills.save - taker.skills.shoot) / 200;
  const saved = random(match) < chance && aim === dive;
  taker.energy = Math.max(0, taker.energy - shotCost);
  keeper.energy = Math.max(0, keeper.energy - saveCost);
  match.lastAction = {
    action: 'Shoot',
    outcome: saved ? 'Saved' : 'Goal',
    actorId: taker.id,
    playerId: saved ? keeper.id : taker.id,
    faced: [keeper.id],
    critical: false,
    penalty: { aim, dive },
  };
  match.penalty = null;
  match.encounter = null;
  if (!saved) {
    match[side].score++;
    countStoppage(match, 'Goal');
    placeKickoff(match, side === 'home' ? 'away' : 'home');
    return true;
  }
  giveBall(match, keeper);
  match.controlledId = keeper.id;
  // The user's keeper plays the ball out; the CPU's does so by himself.
  if (side === 'away') match.encounter = { defenderIds: [], manual: true };
  return true;
}
