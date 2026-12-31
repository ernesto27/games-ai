import { distance, giveBall } from './actions.js';
import { countStoppage } from './addedTime.js';
import { kickoffNumber } from './formations.js';
import { pitch, ticksPerSecond } from './match.js';

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** Practice corners. `kick`: the taker picks a receiver. `control`: a teammate met the ball in
 * the area and heads it or brings it down.
 * @typedef {'kick'|'control'} CornerStage */

// How often a blocked shot runs out for a corner, as in AI matches (see competition.js).
export const cornerChance = 0.55;
// A keeper's fists send the ball behind his own goal more often than a block does.
export const punchCornerChance = 0.7;
// The rival walks over to the flag before he kicks.
const rivalWaitTicks = 1.5 * ticksPerSecond;

// Spots in metres from the goal line and from goal centre, positive toward the kicker. The
// best finisher waits in the middle, then near post, far post and the edge of the area.
const headerSpots = [
  { out: 10, along: 0 },
  { out: 6, along: 6 },
  { out: 7, along: -7 },
  { out: 16, along: 4 },
];
const shortSpot = { out: 5, along: 25 };
const spareDefenderSpots = [
  { out: 3, along: 13 },
  { out: 18, along: -6 },
];
const markingMetres = 3;

/** Set both teams for a corner on the `y` side of the goal `side` attacks. Everyone without a
 * job there goes back to his own position.
 * @param {Match} match @param {'home'|'away'} side @param {number} y Where the ball went out. */
export function startCorner(match, side, y) {
  countStoppage(match, 'Corner');
  const goalX = side === 'home' ? pitch.width : 0;
  const inward = side === 'home' ? -1 : 1;
  const flagY = y < pitch.height / 2 ? 0 : pitch.height;
  const towardFlag = flagY === 0 ? -1 : 1;
  const at = (/** @type {{out:number, along:number}} */ spot) => ({
    x: goalX + inward * spot.out,
    y: pitch.height / 2 + towardFlag * spot.along,
  });
  for (const p of match.players)
    Object.assign(p, p.anchor, { moving: false, dribbleRecoveryUntilTick: -1 });

  const outfield = match.players.filter((p) => p.role !== 'keeper');
  // The starting #10, who also takes every kickoff. Player IDs follow the starting numbers.
  const taker = match.players[kickoffNumber - 1 + (side === 'home' ? 0 : match.players.length / 2)];
  Object.assign(taker, { x: goalX, y: flagY });
  const attackers = outfield
    .filter((p) => p.team === side && p !== taker)
    .sort((a, b) => b.skills.shoot - a.skills.shoot);
  const defenders = outfield
    .filter((p) => p.team !== side)
    .sort((a, b) => b.skills.block - a.skills.block);
  headerSpots.forEach((spot, i) => {
    Object.assign(attackers[i], at(spot));
    // His marker stands between him and the goal.
    const reach = 1 - markingMetres / Math.hypot(spot.out, spot.along);
    Object.assign(defenders[i], at({ out: spot.out * reach, along: spot.along * reach }));
  });
  Object.assign(attackers[headerSpots.length], at(shortSpot));
  spareDefenderSpots.forEach((spot, i) =>
    Object.assign(defenders[headerSpots.length + i], at(spot)),
  );
  const keeper = match.players.find((p) => p.team !== side && p.role === 'keeper');
  if (keeper) Object.assign(keeper, at({ out: 1, along: 0 }));

  match.controlledId = taker.id;
  giveBall(match, taker);
  match.engaged.clear();
  match.defenderOrder.length = 0;
  match.touchStartTick = null;
  match.corner = 'kick';
  match.freeKick = false;
  if (match.cpu && side === 'away') match.cpu.remainingTicks = rivalWaitTicks;
}

/** The cross flies over everyone else, so only the receiver's own marker can cut it out.
 * @param {Match['players'][number]} receiver @param {Match['players']} opponents */
export function cornerMarker(receiver, opponents) {
  return opponents.filter(
    (p) => p.role !== 'keeper' && distance(p, receiver) <= markingMetres + 0.1,
  );
}
