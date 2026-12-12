import { giveBall } from './actions.js';
import { checkEncounter } from './encounters.js';
import { energyLevel, pitch, random } from './match.js';

export const ticksPerSecond = 60;
const mapSpeed = 9;
const controlledId = 9;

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
opposition[9] = [62, 37];

/** @param {typeof import('./match.js').preview} initial @param {number} [seed] */
export function createMatch(initial, seed = 1) {
  const players = [...formation, ...opposition].map(([x, y], id) => {
    const number = (id % formation.length) + 1;
    const profile =
      id === controlledId
        ? initial.player
        : {
            number,
            name: String(number),
            energy: 100,
            capacity: 100,
          };
    const role =
      number === 1 ? 'keeper' : number <= 5 ? 'defender' : number <= 8 ? 'midfielder' : 'forward';
    return {
      ...profile,
      role,
      skills: { ...initial.ratings[role] },
      id,
      team: id < formation.length ? 'home' : 'away',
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
    home: { ...initial.home },
    away: { ...initial.away },
    half: initial.half,
    startSeconds: initial.seconds,
    tick: 0,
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
  giveBall(match, match.players[match.controlledId]);
}

/** @param {Match} match */
export function snapshot(match) {
  return structuredClone(match);
}

/** @param {Match} match */
export function elapsedSeconds(match) {
  return match.startSeconds + Math.floor(match.tick / ticksPerSecond);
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
}

/** @param {Match} match @param {Vector} input @param {MatchEvent[]} events */
function step(match, input, events) {
  const tick = ++match.tick;
  const player = match.players[match.controlledId];
  const next = move(player, input, 1 / ticksPerSecond);
  const moving = player.x !== next.x || player.y !== next.y;
  if (moving !== player.moving) {
    events.push({ tick, type: moving ? 'started' : 'stopped', playerId: player.id });
    player.moving = moving;
  }
  player.x = next.x;
  player.y = next.y;
  const previous = player.energy;
  const units = Math.round(previous * ticksPerSecond) + (moving ? -2 : 1);
  player.energy = energyLevel(units / ticksPerSecond, player.capacity);
  if (previous > 0 && player.energy === 0)
    events.push({ tick, type: 'exhausted', playerId: player.id });
  if (previous < player.capacity && player.energy === player.capacity)
    events.push({ tick, type: 'recovered', playerId: player.id });
  updateBall(match, events);
  shiftFormations(match);
  checkEncounter(match, false);
}

/** @param {Match} match */
export function createRunner(match) {
  let pending = 0;
  /** @param {number} deltaMs @param {(tick:number)=>Vector} readInput */
  return (deltaMs, readInput) => {
    if (match.encounter) return [];
    pending += deltaMs * ticksPerSecond;
    const count = Math.floor((pending + 1e-8) / 1000);
    pending -= count * 1000;
    /** @type {MatchEvent[]} */
    const events = [];
    for (let i = 0; i < count; i++) {
      step(match, readInput(match.tick), events);
      if (match.encounter) {
        pending = 0;
        break;
      }
    }
    return events;
  };
}
