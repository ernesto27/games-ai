import { specials, canUseTechnique } from './techniques.js';
import { pitch, random } from './match.js';
import { checkEncounter, contactMetres, commands, finishEncounter } from './encounters.js';
import { distance, inLane, passTargets } from './actions.js';

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {Match['players'][number]} Player */
/** @typedef {ReturnType<typeof createAI>} AI */
/** @typedef {keyof typeof levels} Difficulty */

const levels = {
  easy: { reactionSeconds: 1.45, press: 24, risk: 0.8, range: 18 },
  normal: { reactionSeconds: 1.05, press: 18, risk: 0.32, range: 22 },
  hard: { reactionSeconds: 0.75, press: 22, risk: 0.12, range: 28 },
};
export const clockScale = 30;

/** @typedef {'home'|'away'} Side */
/** @typedef {'Kickoff'|'Throw-in'|'Corner'|'Goal kick'|'Free kick'|'Penalty'|'Interval'|'Shootout'} Stoppage */
/** @param {Difficulty} difficulty @param {number} hz @param {boolean} knockout */
export function createAI(difficulty, hz, knockout) {
  const stats = () => ({
    passes: 0,
    shots: 0,
    dribbles: 0,
    corners: 0,
    throws: 0,
    goalKicks: 0,
    freeKicks: 0,
    penalties: 0,
    possessionTicks: 0,
    /** @type {string[]} */
    substitutions: [],
    /** @type {boolean[]} */
    kicks: [],
  });
  return {
    difficulty,
    hz,
    fullTime: (90 * 60 * hz) / clockScale,
    knockout,
    techniques: false,
    finished: false,
    /** @type {Side|null} */
    winner: null,
    /** @type {Stoppage|null} */
    stop: 'Kickoff',
    /** @type {Side} */
    side: 'home',
    remainingTicks: hz,
    /** @type {string[]} */
    log: [],
    lastOwner: -1,
    nextDecision: 0,
    home: stats(),
    away: stats(),
    /** @type {{x:number,y:number,speed:number}[]} */
    targets: [],
  };
}

/** @param {Player} player */
function direction(player) {
  return player.team === 'home' ? 1 : -1;
}

/** Settings positioning needs. Practice play passes its own: no match length and a
 * slower press, so the player can still run away from a closing defender.
 * @typedef {Pick<AI,'difficulty'|'fullTime'> & {pressSpeed?:number}} Positioning */

/** @param {Match} match @param {Positioning} ai @param {Player} player */
function tactics(match, ai, player) {
  const margin = (match.home.score - match.away.score) * direction(player);
  if (match.tick < (ai.fullTime * 2) / 3 || margin === 0) return 'balanced';
  return margin < 0 ? 'attack' : 'protect';
}

/** @param {Player[]} players @param {{x:number,y:number}} point */
function nearest(players, point) {
  return players.reduce((best, p) => (distance(p, point) < distance(best, point) ? p : best));
}

/** Recompute assignments together so teammates do not all chase the ball.
 * Returns a movement target and speed in m/s for every player, indexed by id.
 * @param {Match} match @param {Positioning} ai */
export function positionTeams(match, ai) {
  /** @type {{x:number,y:number,speed:number}[]} */
  const targets = [];
  const { players, ball } = match;
  const owner = ball.ownerId === null ? null : players[ball.ownerId];
  for (const team of ['home', 'away']) {
    const squad = players.filter((p) => p.team === team);
    const rivals = players.filter((p) => p.team !== team);
    const sign = direction(squad[0]);
    const attacking = owner?.team === team;
    const plan = tactics(match, ai, squad[0]);
    const push = plan === 'attack' ? 6 : plan === 'protect' ? -5 : 0;
    const pressure = levels[team === 'home' ? 'normal' : ai.difficulty].press + push;
    const field = squad.filter((p) => p.role !== 'keeper');
    const fresh = field.filter((p) => p.energy >= 16);
    const press = nearest(fresh.length ? fresh : field, ball);
    const support =
      team === 'away' && ai.difficulty === 'hard' && fresh.length > 1
        ? nearest(
            fresh.filter((p) => p !== press),
            ball,
          )
        : null;
    const ownGoal = sign === 1 ? 0 : pitch.width;
    const unmarked = rivals.filter((p) => p.role !== 'keeper' && p !== owner);
    for (const p of squad) {
      const keeper = p.role === 'keeper';
      const tired = p.energy < 16;
      const advance = p.role === 'forward' ? 24 : p.role === 'midfielder' ? 15 : 8;
      let x =
        p.anchor.x +
        (ball.x - pitch.width / 2) * 0.42 +
        sign * (attacking ? advance + push : push - 4);
      let y = p.anchor.y + (ball.y - pitch.height / 2) * 0.19;
      let speed = 4;
      if (keeper) {
        x = ownGoal + sign * (attacking ? 7 : 3);
        y = pitch.height / 2 + (ball.y - pitch.height / 2) * 0.12;
        if (!owner && distance(p, ball) < 10) {
          x = ball.x;
          y = ball.y;
          speed = 7;
        }
      } else if (p === owner) {
        x = pitch.width - ownGoal;
        y = pitch.height / 2;
        speed = 7;
      } else if (
        !attacking &&
        (p === press || p === support) &&
        (!owner || distance(p, ball) < pressure)
      ) {
        x = ball.x;
        y = ball.y;
        speed = ai.pressSpeed ?? 8;
      } else if (!attacking && p.role === 'defender') {
        const mark = nearest(unmarked, { x, y });
        if (distance(mark, { x, y }) < 17) {
          unmarked.splice(unmarked.indexOf(mark), 1);
          x = mark.x - sign * 3;
          y = mark.y;
        }
      }
      // Tired players walk back into shape and recover instead of sprinting.
      targets[p.id] = {
        x: Math.max(1, Math.min(pitch.width - 1, x)),
        y: Math.max(2, Math.min(pitch.height - 2, y)),
        speed: tired ? 2 : speed,
      };
    }
  }
  return targets;
}

/** @param {Match} match @param {AI} ai @param {Player} carrier */
function decide(match, ai, carrier) {
  const home = carrier.team === 'home';
  const level = levels[home ? 'normal' : ai.difficulty];
  const plan = tactics(match, ai, carrier);
  const goal = { x: home ? pitch.width : 0, y: pitch.height / 2 };
  const range = distance(carrier, goal);
  const rivals = match.players.filter((p) => p.team !== carrier.team);
  const pressured = distance(nearest(rivals, carrier), carrier) <= contactMetres;
  const keeper = carrier.role === 'keeper';
  const [dribble, pass, shoot] = commands;
  const receivers = passTargets(match);
  const risk = random(match) < level.risk;
  let receiver = receivers[0];
  let best = -Infinity;
  for (const p of receivers) {
    const length = distance(carrier, p);
    const gain = range - distance(p, goal);
    const space = Math.min(12, distance(nearest(rivals, p), p));
    const blocked = inLane(carrier, p, rivals).length > 0;
    const score =
      gain +
      space -
      length * 0.38 -
      (blocked && !risk ? 35 : 0) -
      (p.energy < 16 ? 22 : 0) -
      (length > 40 ? 28 : 0);
    if (score > best) {
      best = score;
      receiver = p;
    }
  }
  const shootRange = level.range + (plan === 'attack' ? 6 : plan === 'protect' ? -5 : 0);
  const shootNow = !keeper && range < shootRange && carrier.energy >= shoot.cost;
  const forward = distance(receiver, goal) < range - 5;
  const passNow =
    keeper ||
    carrier.energy < 18 ||
    (forward && best > 6) ||
    (pressured && (risk || carrier.role !== 'forward'));
  const choice = shootNow ? shoot : passNow ? pass : pressured ? dribble : null;
  if (!choice || carrier.energy < choice.cost) return;
  checkEncounter(match, true);
  // In practice the user's keeper answers every rival shot, so leave it pending.
  if (choice === shoot && !match.ai && carrier.team === 'away' && match.encounter) {
    match.encounter = { defenderIds: match.encounter.defenderIds, manual: false, shot: true };
    return;
  }
  let selected = choice;
  if (ai.techniques && carrier.energy >= 40 && pressured) {
    const move = specials.find((move) => move.name === choice.name);
    if (move && canUseTechnique(carrier, move)) selected = move;
  }
  if (finishEncounter(match, selected, receiver.id)) {
    const stats = home ? ai.home : ai.away;
    if (choice === shoot) stats.shots++;
    else if (choice === pass) stats.passes++;
    else stats.dribbles++;
  }
}

/** @param {Match} match @param {AI} ai */
export function planPlay(match, ai) {
  const ownerId = match.ball.ownerId;
  const changed = !ai.targets.length || ai.lastOwner !== (ownerId ?? -1);
  ai.lastOwner = ownerId ?? -1;
  if (ownerId !== null) {
    match.controlledId = ownerId;
    const carrier = match.players[ownerId];
    const level = levels[carrier.team === 'home' ? 'normal' : ai.difficulty];
    const delay = Math.round(level.reactionSeconds * ai.hz);
    if (changed) ai.nextDecision = match.tick + delay;
    if (match.tick >= ai.nextDecision) {
      decide(match, ai, carrier);
      ai.nextDecision = match.tick + Math.max(ai.hz, delay);
    }
  }
  if (changed || match.tick % 12 === 0 || ownerId !== match.ball.ownerId)
    ai.targets = positionTeams(match, ai);
}
