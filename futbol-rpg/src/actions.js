import { cornerMarker } from './corners.js';
import { slide } from './techniques.js';
import { inPenaltyArea, pitch, random, ticksPerSecond } from './match.js';

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {Match['players'][number]} Player */
/** @typedef {'Dribble'|'Pass'|'Shoot'} Action */
/** @typedef {'Beat tackle'|'Kept possession'|'Tackled'|'Pass complete'|'Intercepted'|'Blocked'|'Saved'|'Punched'|'Wide'|'Goal'|'Loose ball'} Outcome */
/** How the user's keeper meets a rival shot. Catch holds the ball; Punch is safer but
 * clears it loose. @typedef {'Catch'|'Punch'} Save */
/** @typedef {{action:Action, actorId:number, outcome:Outcome, playerId:number, faced:number[], critical:boolean, delivery?:'Kick', technique?:import('./techniques.js').Special['title'], counter?:import('./techniques.js').Counter, save?:Save, corner?:boolean, cornerWon?:boolean, header?:boolean, foul?:boolean, oneTwo?:{first:ActionResult, metres:number}, penaltyKeeperId?:number, penalty?:{aim:import('./penalties.js').Aim, dive:import('./penalties.js').Aim}}} ActionResult */

/** @param {Match} match */
export function passTargets({ players, controlledId }) {
  const carrier = players[controlledId];
  return players
    .filter((p) => p.id !== controlledId && p.team === carrier.team && p.role !== 'keeper')
    .sort((a, b) => distance(carrier, a) - distance(carrier, b));
}

/** @param {{x:number,y:number}} a @param {{x:number,y:number}} b */
export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

const dribbleRecoverySeconds = 2;
const oneTwoRunMetres = 12;
// Fists reach a shot that hands cannot hold, in rating points added to the keeper's save.
const punchBonus = 15;
const punchClearanceMetres = 13;
// A shot from inside the penalty area gains these rating points. Beyond shotFalloffMetres
// from goal centre every metre costs shotFalloffPerMetre, so long shots go in less often.
const areaShotBonus = 15;
const shotFalloffMetres = 12;
const shotFalloffPerMetre = 2;
// Every dive tires the keeper a little, whether he stops the shot or not.
const saveCost = 6;
// Below half his energy a keeper saves worse, down to this many rating points when exhausted.
const tiredSavePenalty = 15;

/** Rating points a tired keeper loses on a save. @param {{energy:number,capacity:number}} keeper */
export function saveFatigue({ energy, capacity }) {
  return tiredSavePenalty * Math.max(0, 1 - energy / (capacity / 2));
}

/** A keeper always kicks the ball back into play. @param {Player} carrier */
export function passDelivery(carrier) {
  return carrier.role === 'keeper' ? 'Kick' : 'Pass';
}

// How far from the ball's path an opponent can still challenge it. The further the ball has
// travelled, the longer he has to react, up to laneReachFarMetres after laneReactionMetres.
const laneReachMetres = 2;
const laneReachFarMetres = 4;
const laneReactionMetres = 25;

/** Opponents close enough to the ball's path to challenge it, in travel order.
 * @param {Player} from @param {{x:number,y:number}} to @param {Player[]} opponents */
export function inLane(from, to, opponents) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = distance(from, to);
  if (!length) return [];
  const lane = [];
  for (const player of opponents) {
    const x = player.x - from.x;
    const y = player.y - from.y;
    const along = (x * dx + y * dy) / length;
    const across = Math.abs(x * dy - y * dx) / length;
    const reaction = Math.min(1, along / laneReactionMetres);
    const reach = laneReachMetres + (laneReachFarMetres - laneReachMetres) * reaction;
    if (along >= 0 && along <= length && across <= reach) lane.push({ player, along });
  }
  return lane.sort((a, b) => a.along - b.along).map((entry) => entry.player);
}

// A pass that gains this much ground, or travels this far, gives the receiver's marker time to
// fight for it. Beyond longPassMetres every metre also costs the passer rating points.
const forwardPassMetres = 5;
const longPassMetres = 20;
const longPassPerMetre = 0.5;

/** Opponents a pass has to beat, in travel order. With a difficulty mode, a risky pass also meets
 * the outfielder closest to the receiver.
 * @param {Player} from @param {Player} to @param {Player[]} opponents
 * @param {import('./difficulty.js').Mode | null} mode */
export function passRivals(from, to, opponents, mode) {
  const lane = inLane(from, to, opponents);
  const gain = (to.x - from.x) * (from.team === 'home' ? 1 : -1);
  if (!mode || (gain < forwardPassMetres && distance(from, to) < longPassMetres)) return lane;
  const markers = opponents
    .filter((p) => p.role !== 'keeper' && distance(p, to) <= mode.markMetres)
    .sort((a, b) => distance(a, to) - distance(b, to));
  return markers.length && !lane.includes(markers[0]) ? [...lane, markers[0]] : lane;
}

/** @param {Match} match @param {Player} player */
export function giveBall(match, player) {
  match.ball = { ownerId: player.id, x: player.x, y: player.y };
  if (player.id !== match.controlledId) match.engaged.clear();
}

/** Hand a rebound to the nearest player, so the ball is never left without an owner.
 * The player who lost it is left out. Ties use the seeded generator.
 * @param {Match} match @param {{x:number,y:number}} spot @param {Player} fumbler */
function recover(match, spot, fumbler) {
  let best = Infinity;
  let ties = 0;
  let taker = fumbler;
  for (const p of match.players) {
    if (p === fumbler) continue;
    const gap = distance(p, spot);
    if (gap > best) continue;
    if (gap < best) ties = 0;
    best = gap;
    if (++ties === 1 || random(match) < 1 / ties) taker = p;
  }
  giveBall(match, taker);
  match.engaged.clear();
}

/** A single seeded roll per opponent. A near tie spills the ball.
 * @param {Match} match @param {number} attack @param {number} defence */
function contest(match, attack, defence) {
  const chance = 0.5 + (attack - defence) / 100;
  const roll = random(match);
  if (roll < 0.05 || roll >= 0.95) return { won: roll < 0.05, loose: false, critical: true };
  return { won: roll < chance, loose: Math.abs(roll - chance) < 0.04, critical: false };
}

/** Resolve both passes. The starter's run happens only after the first reaches his partner.
 * @param {Match} match @param {Player} starter @param {Player} partner @returns {ActionResult} */
export function resolveOneTwo(match, starter, partner) {
  const metres = distance(starter, partner);
  const first = resolveAction(match, 'Pass', [], partner, { carrier: starter });
  const oneTwo = { first, metres };
  if (first.outcome !== 'Pass complete') return { ...first, oneTwo };
  const heading = starter.team === 'home' ? 1 : -1;
  starter.x = Math.max(0, Math.min(pitch.width, starter.x + heading * oneTwoRunMetres));
  starter.moving = false;
  const reply = resolveAction(match, 'Pass', [], starter, { carrier: partner });
  return { ...reply, oneTwo };
}

/** Resolve one validated command, stopping at the first lost challenge.
 * @param {Match} match @param {Action} action @param {number[]} defenderIds @param {Player} target
 * @param {{carrier?:Player, special?:import('./techniques.js').Special, save?:Save, penalty?:number}} [options]
 * @returns {ActionResult} */
export function resolveAction(
  match,
  action,
  defenderIds,
  target,
  { carrier = match.players[match.controlledId], special, save, penalty = 0 } = {},
) {
  const { players, mode } = match;
  const opponents = players.filter((p) => p.team !== carrier.team);
  const goal = { x: carrier.team === 'home' ? pitch.width : 0, y: pitch.height / 2 };
  /** @type {number[]} */
  const faced = [];
  let critical = false;
  // The rival's points count for him when he attacks and against the user when he defends.
  const edge = (mode?.rivalRating ?? 0) * (carrier.team === 'away' ? 1 : -1);
  const bonus = (special?.bonus ?? 0) - penalty + edge;
  /** @type {Pick<ActionResult,'technique'|'counter'|'delivery'|'save'>} */
  const moves = {};
  if (save) moves.save = save;
  if (action === 'Pass') {
    const delivery = passDelivery(carrier);
    if (delivery !== 'Pass') moves.delivery = delivery;
  }
  if (special) moves.technique = special.title;
  /** @param {Outcome} outcome @param {Player} player @returns {ActionResult} */
  function result(outcome, player) {
    if (outcome === 'Loose ball') {
      // The ball spills 2 m away and the nearest other player collects it at once.
      recover(match, { x: player.x, y: player.y + (player.y < pitch.height / 2 ? 2 : -2) }, player);
    } else giveBall(match, player);
    return { action, actorId: carrier.id, outcome, playerId: player.id, faced, critical, ...moves };
  }

  if (action === 'Dribble') {
    const defenders = defenderIds
      .map((id) => players[id])
      .sort((a, b) => distance(carrier, a) - distance(carrier, b));
    for (const defender of defenders) {
      faced.push(defender.id);
      let tackle = defender.skills.tackle;
      if (
        special &&
        !moves.counter &&
        defender.role !== 'keeper' &&
        defender.energy >= slide.cost
      ) {
        defender.energy -= slide.cost;
        moves.counter = { title: slide.title, playerId: defender.id };
        tackle += slide.bonus;
      }
      const duel = contest(match, carrier.skills.dribble + bonus, tackle);
      critical ||= duel.critical;
      if (duel.loose) return result('Loose ball', defender);
      if (!duel.won) return result('Tackled', defender);
    }
    for (const defender of defenders) {
      defender.dribbleRecoveryUntilTick = match.tick + dribbleRecoverySeconds * ticksPerSecond;
      defender.moving = false;
    }
    return result(faced.length ? 'Beat tackle' : 'Kept possession', carrier);
  }

  const pass = action === 'Pass';
  const path =
    pass && match.corner === 'kick'
      ? cornerMarker(target, opponents)
      : pass
        ? passRivals(carrier, target, opponents, mode)
        : inLane(carrier, goal, opponents);
  const longPass =
    mode && match.corner !== 'kick'
      ? Math.max(0, distance(carrier, target) - longPassMetres) * longPassPerMetre
      : 0;
  for (const opponent of path) {
    if (!pass && opponent.role === 'keeper') continue;
    faced.push(opponent.id);
    const duel = pass
      ? contest(match, carrier.skills.pass + bonus - longPass, opponent.skills.intercept)
      : contest(match, carrier.skills.shoot + bonus, opponent.skills.block);
    critical ||= duel.critical;
    if (duel.loose) return result('Loose ball', opponent);
    if (!duel.won) return result(pass ? 'Intercepted' : 'Blocked', opponent);
  }
  if (pass) return result('Pass complete', target);

  const keeper = opponents.find((p) => p.role === 'keeper');
  if (!keeper) throw new Error('Missing opposing goalkeeper');
  faced.push(keeper.id);
  // A special shot keeps its force from anywhere on the pitch.
  const distancePenalty = special
    ? 0
    : Math.max(0, distance(carrier, goal) - shotFalloffMetres) * shotFalloffPerMetre;
  const areaBonus = inPenaltyArea(carrier, carrier.team) ? areaShotBonus : 0;
  const punch = save === 'Punch';
  const attempt = contest(
    match,
    carrier.skills.shoot + bonus - distancePenalty + areaBonus,
    keeper.skills.save + (punch ? punchBonus : 0) - saveFatigue(keeper),
  );
  critical ||= attempt.critical;
  const dive = () => {
    keeper.energy = Math.max(0, keeper.energy - saveCost);
  };
  if (attempt.loose) {
    dive();
    return result('Loose ball', keeper);
  }
  if (!attempt.won && punch) {
    dive();
    // The fists clear the ball to the edge of the area, away from the shooter's side.
    const out = keeper.team === 'home' ? 1 : -1;
    const side = carrier.y < keeper.y ? 1 : -1;
    const landing = {
      x: keeper.x + punchClearanceMetres * out,
      y: Math.max(2, Math.min(pitch.height - 2, keeper.y + 10 * side)),
    };
    recover(match, landing, keeper);
    return {
      action,
      actorId: carrier.id,
      outcome: 'Punched',
      playerId: keeper.id,
      faced,
      critical,
      ...moves,
    };
  }
  if (!attempt.won) {
    const outcome = match.ai && random(match) < 0.3 ? 'Wide' : 'Saved';
    // A shot that goes wide needs no dive.
    if (outcome === 'Saved') dive();
    return result(outcome, keeper);
  }
  dive();
  const team = carrier.team === 'home' ? match.home : match.away;
  team.score++;
  return {
    action,
    actorId: carrier.id,
    outcome: 'Goal',
    playerId: carrier.id,
    faced,
    critical,
    ...moves,
  };
}
