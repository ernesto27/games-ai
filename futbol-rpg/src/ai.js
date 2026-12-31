import { specials, canUseTechnique, driveShot } from './techniques.js';
import { pitch, random, recoveringFromDribble } from './match.js';
import {
  affordable,
  checkEncounter,
  contactMetres,
  commands,
  finishEncounter,
} from './encounters.js';
import { distance, inLane, passTargets } from './actions.js';

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {Match['players'][number]} Player */
/** @typedef {ReturnType<typeof createAI>} AI */
/** @typedef {keyof typeof levels} Difficulty */
/** @typedef {{x:number,y:number,speed:number,pressing:boolean,overtaking:boolean}} MovementTarget */

const levels = {
  easy: { reactionSeconds: 1.45, press: 24, risk: 0.8, range: 18 },
  normal: { reactionSeconds: 1.05, press: 18, risk: 0.32, range: 22 },
  hard: { reactionSeconds: 0.75, press: 22, risk: 0.12, range: 28 },
};
export const clockScale = 30;
const markingGapMetres = 6;
const markingShiftMetres = 6;
const offBallGapMetres = 12;
// Defenders hold a line no deeper than the edge of their penalty area. When the ball
// is nearer goal than that, they stay this far goal-side of it.
const defensiveLineMetres = 16;
const lineGapMetres = 4;
// Inside this distance of its own goal, a team sends its nearest defender to mark the
// rival carrier from the goal side, close enough to challenge.
const markCarrierMetres = 35;
const carrierGapMetres = 3;
// A teammate the carrier has already passed counts as this much further away when the user's
// team picks who closes him down: he is barely faster, so he would only trail behind.
const passedMetres = 8;

/** Where a presser stops: carrierGapMetres short of the carrier, on the side he comes
 * from. That is already inside contact range, so he can still challenge, but he no longer
 * stands on the carrier's spot, where the two map markers would stack. A presser already
 * on that spot steps out goal-side.
 * @param {Player} presser @param {Player} carrier @param {number} ownGoal */
function pressPoint(presser, carrier, ownGoal) {
  let dx = presser.x - carrier.x;
  let dy = presser.y - carrier.y;
  if (!dx && !dy) {
    dx = ownGoal - carrier.x;
    dy = pitch.height / 2 - carrier.y;
  }
  const length = Math.hypot(dx, dy) || 1;
  return {
    x: carrier.x + (dx / length) * carrierGapMetres,
    y: carrier.y + (dy / length) * carrierGapMetres,
  };
}

/** Between the carrier and the centre of the goal he attacks, close enough to challenge.
 * @param {Player} carrier @param {number} ownGoal */
function goalSidePoint(carrier, ownGoal) {
  const gx = ownGoal - carrier.x;
  const gy = pitch.height / 2 - carrier.y;
  const length = Math.hypot(gx, gy) || 1;
  return {
    x: carrier.x + (gx / length) * carrierGapMetres,
    y: carrier.y + (gy / length) * carrierGapMetres,
  };
}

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
    /** @type {MovementTarget[]} */
    targets: [],
  };
}

/** @param {Player} player */
function direction(player) {
  return player.team === 'home' ? 1 : -1;
}

/** Settings positioning needs. Practice play passes its own: no match length and a
 * slower press, so the player can still run away from a closing defender.
 * @typedef {Pick<AI,'difficulty'|'fullTime'> & {pressSpeed?:number,supportSpeed?:number,leadCarrier?:boolean,pressStationaryCarrier?:boolean}} Positioning */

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

/** Separate destinations before players move, so nearby players can settle.
 * The pressing player still pursues the carrier and keepers hold their goals.
 * @param {Player[]} players @param {MovementTarget[]} targets @param {number} ownerId */
function spaceOffBallTargets(players, targets, ownerId) {
  const offBall = players.filter((p) => p.id !== ownerId && !targets[p.id].pressing);
  // Resolving one pair can crowd a third destination. Give those pairs another pass.
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < offBall.length; i++) {
      const a = offBall[i];
      for (let j = i + 1; j < offBall.length; j++) {
        const b = offBall[j];
        if (a.role === 'keeper' && b.role === 'keeper') continue;
        const first = targets[a.id];
        const second = targets[b.id];
        const dx = second.x - first.x;
        const dy = second.y - first.y;
        const gap = Math.hypot(dx, dy);
        if (gap >= offBallGapMetres) continue;
        const share = a.role === 'keeper' || b.role === 'keeper' ? 1 : 0.5;
        const shift = (offBallGapMetres - gap) * share;
        const offsetX = gap ? (dx / gap) * shift : 0;
        const offsetY = gap ? (dy / gap) * shift : shift;
        if (a.role !== 'keeper') {
          first.x = Math.max(1, Math.min(pitch.width - 1, first.x - offsetX));
          first.y = Math.max(2, Math.min(pitch.height - 2, first.y - offsetY));
        }
        if (b.role !== 'keeper') {
          second.x = Math.max(1, Math.min(pitch.width - 1, second.x + offsetX));
          second.y = Math.max(2, Math.min(pitch.height - 2, second.y + offsetY));
        }
      }
    }
  }
}

// How far ahead of the carrier his teammates run with `leadCarrier`. Defenders stay behind to
// cover, and nobody runs closer than this to the rival's goal line.
/** @type {Partial<Record<Player['role'],number>>} */
const leadMetres = { forward: 20, midfielder: 10 };
const leadLineMetres = 6;
// Markers cannot overlap, so a runner with a teammate this close in front goes round him.
// Rivals step aside instead (see `separate` in simulation.js).
const runnerSightMetres = 9;
const runnerWidthMetres = 6;

/** Where a runner heads to get past whoever stands in his way, or null with a clear run.
 * @param {Player} runner @param {Player[]} squad @param {number} sign */
function wayRound(runner, squad, sign) {
  const ahead = (/** @type {Player} */ p) => (p.x - runner.x) * sign;
  const blockers = squad.filter(
    (p) =>
      p !== runner &&
      ahead(p) > 0 &&
      ahead(p) < runnerSightMetres &&
      Math.abs(p.y - runner.y) < runnerWidthMetres,
  );
  if (!blockers.length) return null;
  const blocker = nearest(blockers, runner);
  let side = runner.y >= blocker.y ? 1 : -1;
  // Never into the touchline.
  const y = blocker.y + side * runnerWidthMetres;
  if (y < 2 || y > pitch.height - 2) side = -side;
  return { x: runner.x + sign * 3, y: runner.y + side * runnerWidthMetres };
}

/** Recompute assignments together so teammates do not all chase the ball.
 * Returns a movement target and speed in m/s for every player, indexed by id.
 * @param {Match} match @param {Positioning} ai */
export function positionTeams(match, ai) {
  /** @type {MovementTarget[]} */
  const targets = [];
  const { players, ball } = match;
  const owner = ball.ownerId === null ? null : players[ball.ownerId];
  const pressFromDistance = ai.pressStationaryCarrier && owner && !owner.moving;
  for (const team of ['home', 'away']) {
    const squad = players.filter((p) => p.team === team);
    const rivals = players.filter((p) => p.team !== team);
    const sign = direction(squad[0]);
    const attacking = owner?.team === team;
    const plan = tactics(match, ai, squad[0]);
    const push = plan === 'attack' ? 6 : plan === 'protect' ? -5 : 0;
    const pressure = levels[team === 'home' ? 'normal' : ai.difficulty].press + push;
    // During rival possession in practice the user steers one home defender, and that
    // player ignores his target. Leave him out so a teammate presses or marks instead.
    const steered = match.defenderOrder[0];
    const field = squad.filter(
      (p) => p.role !== 'keeper' && p.id !== steered && !recoveringFromDribble(p, match.tick),
    );
    const fresh = field.filter((p) => p.energy >= 16);
    const able = fresh.length ? fresh : field;
    // The user's own team blocks the way to goal instead of chasing from behind.
    const blocking = steered !== undefined && owner !== null && !attacking;
    /** @param {Player} p */
    const reach = (p) =>
      distance(p, ball) + (blocking && (p.x - ball.x) * sign > 0 ? passedMetres : 0);
    const press = able.length ? able.reduce((a, b) => (reach(b) < reach(a) ? b : a)) : null;
    const support =
      team === 'away' && ai.difficulty === 'hard' && fresh.length > 1
        ? nearest(
            fresh.filter((p) => p !== press),
            ball,
          )
        : null;
    const ownGoal = sign === 1 ? 0 : pitch.width;
    const unmarked = rivals.filter((p) => p.role !== 'keeper' && p !== owner);
    const threat =
      owner && !attacking && Math.abs(owner.x - ownGoal) < markCarrierMetres ? owner : null;
    const markers = field.filter((p) => p.role === 'defender' && p !== press);
    // Whoever blocks already stands goal-side; a second player there would only crowd him.
    const marker = threat && !blocking && markers.length ? nearest(markers, threat) : null;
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
      // Supporting runs: off-ball attackers can outpace a carrier with the ball.
      if (attacking && !keeper && p !== owner && ai.supportSpeed) speed = ai.supportSpeed;
      const lead = ai.leadCarrier && attacking && p !== owner ? leadMetres[p.role] : undefined;
      let overtaking = false;
      if (owner && lead !== undefined) {
        // Metres toward the rival's goal, so both teams compare the same way.
        const furthest = sign * (pitch.width - ownGoal) - leadLineMetres;
        x = sign * Math.max(sign * x, Math.min(furthest, sign * owner.x + lead));
        overtaking = !tired && sign * (x - p.x) > 3;
        const round = overtaking ? wayRound(p, squad, sign) : null;
        if (round) ({ x, y } = round);
      }
      let pressing = false;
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
        (!owner ||
          (p === press && (pressFromDistance || (blocking && threat))) ||
          distance(p, ball) < pressure)
      ) {
        // A loose ball is collected by touching it; a carrier is challenged from close by.
        if (!owner) ({ x, y } = ball);
        else ({ x, y } = blocking ? goalSidePoint(owner, ownGoal) : pressPoint(p, owner, ownGoal));
        speed = ai.pressSpeed ?? 8;
        pressing = true;
      } else if (threat && p === marker) {
        ({ x, y } = goalSidePoint(threat, ownGoal));
        speed = ai.pressSpeed ?? 8;
        pressing = true;
      } else if (!attacking && p.role === 'defender') {
        // Hold the line instead of following the ball onto the goal line.
        const lineDepth = Math.min(defensiveLineMetres, Math.abs(ball.x - ownGoal) - lineGapMetres);
        if (Math.abs(x - ownGoal) < lineDepth) x = ownGoal + sign * lineDepth;
        const mark = nearest(unmarked, { x, y });
        if (distance(mark, { x, y }) < 17) {
          unmarked.splice(unmarked.indexOf(mark), 1);
          const dx = mark.x - sign * markingGapMetres - x;
          const dy = mark.y - y;
          const fraction = Math.min(1, markingShiftMetres / Math.hypot(dx, dy));
          x += dx * fraction;
          y += dy * fraction;
        }
      }
      // Tired players walk back into shape and recover instead of sprinting.
      targets[p.id] = {
        x: Math.max(1, Math.min(pitch.width - 1, x)),
        y: Math.max(2, Math.min(pitch.height - 2, y)),
        speed: tired ? 2 : speed,
        pressing,
        overtaking,
      };
    }
  }
  if (pressFromDistance) spaceOffBallTargets(players, targets, owner.id);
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
  const pressured = rivals.some(
    (p) => !recoveringFromDribble(p, match.tick) && distance(p, carrier) <= contactMetres,
  );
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
  if (!choice || !affordable(carrier, choice)) return;
  const drive =
    choice === shoot &&
    !home &&
    pressured &&
    risk &&
    (!match.ai || ai.techniques) &&
    canUseTechnique(carrier, driveShot);
  checkEncounter(match, true);
  // In practice the user's keeper answers every rival shot, so leave it pending.
  if (choice === shoot && !match.ai && carrier.team === 'away' && match.encounter) {
    match.encounter = {
      defenderIds: match.encounter.defenderIds,
      manual: false,
      shot: drive ? driveShot.title : true,
    };
    return;
  }
  let selected = drive ? driveShot : choice;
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
    // The mode the user chose sets the pace of the rival in his match.
    const { reactionSeconds } = match.mode ?? level;
    const delay = Math.round(reactionSeconds * ai.hz);
    if (changed) ai.nextDecision = match.tick + delay;
    if (match.tick >= ai.nextDecision) {
      decide(match, ai, carrier);
      ai.nextDecision = match.tick + Math.max(ai.hz, delay);
    }
  }
  if (changed || match.tick % 12 === 0 || ownerId !== match.ball.ownerId)
    ai.targets = positionTeams(match, ai);
}
