import { roster } from './roster.js';
import { createAI, planPlay, clockScale, positionTeams } from './ai.js';
import { advanceStop, afterPlay } from './competition.js';
import { giveBall } from './actions.js';
import { checkEncounter } from './encounters.js';
import { energyLevel, pitch, random } from './match.js';

export const ticksPerSecond = 60;
const mapSpeed = 9;
const touchTicks = ticksPerSecond / 3;
const openingPlayerId = 9;
// Practice play has no match length, so positioning keeps the balanced tactic throughout.
// Defenders close in at a jog, well below the 9 m/s map speed.
/** @type {import('./ai.js').Positioning} */
const practicePositioning = { difficulty: 'normal', fullTime: Infinity, pressSpeed: 4 };

/** @typedef {{x:number,y:number}} Vector */
/** @typedef {ReturnType<typeof createMatch>} Match */
/** @typedef {{tick:number,type:'started'|'stopped'|'exhausted'|'recovered'|'possession',playerId:number}} MatchEvent */

// Starting 4-3-3 formation in metres on a 105 × 68 pitch.
const formation = [
  [5, 34],
  [21, 9],
  [19, 25],
  [19, 43],
  [21, 59],
  [35, 16],
  [37, 34],
  [35, 52],
  [48, 8],
  [52.5, 34],
  [48, 60],
];
const opposition = formation.map(([x, y]) => [pitch.width - x, y]);
// Leave space around the centre spot for the opening carrier.
opposition[openingPlayerId] = [62, 37];

/** @param {typeof import('./match.js').preview} initial @param {number} [seed] @param {import('./ai.js').Difficulty} [difficulty] @param {boolean} [knockout] */
export function createMatch(initial, seed = 1, difficulty, knockout = false) {
  const controlledId = openingPlayerId;
  const players = [...formation, ...opposition].map(([x, y], id) => {
    const number = (id % formation.length) + 1;
    const role =
      number === 1 ? 'keeper' : number <= 5 ? 'defender' : number <= 8 ? 'midfielder' : 'forward';
    const profile =
      id === controlledId
        ? initial.player
        : {
            number,
            name: role.charAt(0).toUpperCase() + role.slice(1),
            energy: 100,
            capacity: 100,
          };
    const team = id < formation.length ? 'home' : 'away';
    return {
      ...profile,
      name: roster[initial[team].name]?.[profile.number]?.name ?? profile.name,
      role,
      skills: { ...initial.ratings[role] },
      id,
      team,
      x,
      y,
      anchor: { x, y },
      moving: false,
    };
  });
  const { x, y } = players[controlledId];
  /** @type {Vector & {ownerId:number|null}} */
  const ball = { x, y, ownerId: controlledId };
  return {
    players,
    controlledId,
    ball,
    ai: difficulty ? createAI(difficulty, ticksPerSecond, knockout) : null,
    home: { ...initial.home, score: difficulty ? 0 : initial.home.score },
    away: { ...initial.away, score: difficulty ? 0 : initial.away.score },
    half: difficulty ? '1st' : initial.half,
    startSeconds: difficulty ? 0 : initial.seconds,
    tick: 0,
    /** @type {number|null} */
    touchStartTick: null,
    /** @type {import('./encounters.js').Encounter | null} */
    encounter: null,
    /** @type {import('./actions.js').ActionResult | null} */
    lastAction: null,
    /** @type {Set<number>} */
    engaged: new Set(),
    randomState: seed >>> 0,
  };
}

/** Start another preview attack without rewinding energy, time, score or the seed.
 * @param {Match} match */
export function newAttack(match) {
  if (match.encounter) return;
  for (const p of match.players) Object.assign(p, p.anchor, { moving: false });
  match.engaged.clear();
  match.lastAction = null;
  match.touchStartTick = null;
  match.controlledId = openingPlayerId;
  giveBall(match, match.players[match.controlledId]);
}

/** @param {Match} match */
export function snapshot(match) {
  return structuredClone(match);
}

/** @param {Match} match */
export function elapsedSeconds(match) {
  return (
    match.startSeconds + Math.floor((match.tick * (match.ai ? clockScale : 1)) / ticksPerSecond)
  );
}

/** @param {Vector} position @param {Vector} input @param {number} seconds */
export function move(position, input, seconds) {
  const distance = (mapSpeed * seconds) / Math.max(1, Math.hypot(input.x, input.y));
  return {
    x: Math.max(0, Math.min(pitch.width, position.x + input.x * distance)),
    y: Math.max(0, Math.min(pitch.height, position.y + input.y * distance)),
  };
}

/** @param {Match} match @param {MatchEvent[]} events */
function updateBall(match, events) {
  const { ball, players, tick } = match;
  if (ball.ownerId === null) {
    let closest = Infinity;
    let ties = 0;
    for (const player of players) {
      const distance = Math.hypot(player.x - ball.x, player.y - ball.y);
      if (distance > 1 || distance > closest) continue;
      if (distance < closest) ties = 0;
      closest = distance;
      if (++ties === 1 || random(match) < 1 / ties) ball.ownerId = player.id;
    }
    if (ball.ownerId === null) return;
    events.push({ tick, type: 'possession', playerId: ball.ownerId });
  }
  const owner = players[ball.ownerId];
  ball.x = owner.x;
  ball.y = owner.y;
}

/** @param {Match['players'][number]} player @param {number} x @param {number} y @param {number} maxStep */
function approach(player, x, y, maxStep) {
  const dx = x - player.x;
  const dy = y - player.y;
  const distance = Math.hypot(dx, dy);
  player.moving = distance > 0;
  if (distance <= maxStep) {
    player.x = x;
    player.y = y;
  } else {
    player.x += (dx * maxStep) / distance;
    player.y += (dy * maxStep) / distance;
  }
}

/** While the controlled player has the ball, everyone else follows the AI match
 * positioning, so rivals press him and teammates make runs even when he stands still.
 * The controlled player moves only with input.
 * @param {Match} match */
function moveOthers(match) {
  if (match.ball.ownerId !== match.controlledId) {
    shiftFormations(match);
    return;
  }
  const targets = positionTeams(match, practicePositioning);
  for (const player of match.players) {
    if (player.id === match.controlledId) continue;
    const target = targets[player.id];
    approach(player, target.x, target.y, target.speed / ticksPerSecond);
  }
}

/** @param {Match} match */
function shiftFormations({ players, ball, controlledId }) {
  // Shift each line as a unit. Keep the keepers close to the goalmouth.
  const maxStep = 4 / ticksPerSecond;
  for (const player of players) {
    if (player.id === controlledId) continue;
    if (ball.ownerId === null || player.id === ball.ownerId) {
      player.moving = false;
      continue;
    }
    const keeper = player.role === 'keeper';
    const x = player.anchor.x + (ball.x - pitch.width / 2) * (keeper ? 0.06 : 0.3);
    const y = player.anchor.y + (ball.y - pitch.height / 2) * (keeper ? 0.1 : 0.18);
    approach(player, x, y, maxStep);
  }
}

/** @param {Match['players'][number]} player @param {boolean} spending @param {number} tick @param {MatchEvent[]} events */
function updateEnergy(player, spending, tick, events) {
  const previous = player.energy;
  const units = Math.round(previous * ticksPerSecond) + (spending ? -2 : 1);
  player.energy = energyLevel(units / ticksPerSecond, player.capacity);
  if (previous > 0 && player.energy === 0)
    events.push({ tick, type: 'exhausted', playerId: player.id });
  if (previous < player.capacity && player.energy === player.capacity)
    events.push({ tick, type: 'recovered', playerId: player.id });
}

/** @param {Match} match @param {import('./ai.js').AI} ai @param {MatchEvent[]} events */
function aiStep(match, ai, events) {
  if (ai.stop) {
    advanceStop(match, ai, ai.stop);
    return;
  }
  const tick = ++match.tick;
  const carrier = match.ball.ownerId === null ? null : match.players[match.ball.ownerId];
  if (carrier) ai[carrier.team === 'home' ? 'home' : 'away'].possessionTicks++;
  const previous = match.lastAction;
  planPlay(match, ai);
  afterPlay(match, ai, previous !== match.lastAction ? match.lastAction : null);
  if (ai.finished || ai.stop) return;
  for (const p of match.players) {
    const target = ai.targets[p.id];
    approach(p, target.x, target.y, target.speed / ticksPerSecond);
    updateEnergy(p, p.moving && target.speed > 4, tick, events);
  }
  updateBall(match, events);
}

/** @param {Match} match @param {Vector} input @param {MatchEvent[]} events */
function step(match, input, events) {
  const tick = ++match.tick;
  const player = match.players[match.controlledId];
  if (match.touchStartTick !== null) {
    const age = tick - match.touchStartTick;
    if (input.x || input.y || match.ball.ownerId !== player.id || age > touchTicks) {
      match.touchStartTick = null;
    } else {
      // Sample linear braking halfway through each tick. At 9 m/s this covers 1.5 m.
      const pace = 1 - (age - 0.5) / touchTicks;
      input = { x: player.team === 'home' ? pace : -pace, y: 0 };
    }
  }
  const next = move(player, input, 1 / ticksPerSecond);
  const moving = player.x !== next.x || player.y !== next.y;
  if (moving !== player.moving) {
    events.push({ tick, type: moving ? 'started' : 'stopped', playerId: player.id });
    player.moving = moving;
  }
  player.x = next.x;
  player.y = next.y;
  // The pass already paid for the receiving touch.
  if (match.touchStartTick === null) updateEnergy(player, moving, tick, events);
  updateBall(match, events);
  moveOthers(match);
  checkEncounter(match, false);
}

/** @param {Match} match */
export function createRunner(match) {
  let pending = 0;
  /** @param {number} deltaMs @param {(tick:number)=>Vector} [readInput] */
  return (deltaMs, readInput) => {
    if (match.encounter || match.ai?.finished) return [];
    pending += deltaMs * ticksPerSecond;
    const count = Math.floor((pending + 1e-8) / 1000);
    pending -= count * 1000;
    /** @type {MatchEvent[]} */
    const events = [];
    for (let i = 0; i < count; i++) {
      if (match.ai) {
        aiStep(match, match.ai, events);
        if (match.ai.finished) break;
      } else step(match, readInput?.(match.tick) ?? { x: 0, y: 0 }, events);
      if (match.encounter) {
        pending = 0;
        break;
      }
    }
    return events;
  };
}
