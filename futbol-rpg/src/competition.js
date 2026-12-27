import { playerName, skillsFor } from './players.js';
import { distance, giveBall } from './actions.js';
import { inPenaltyArea, pitch, random } from './match.js';
import { kickoffNumber } from './formations.js';

/** @typedef {import('./ai.js').AI} AI */
/** @typedef {import('./ai.js').Side} Side */
/** @typedef {import('./ai.js').Stoppage} Stoppage */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
const restartStats = /** @type {const} */ ({
  'Throw-in': 'throws',
  Corner: 'corners',
  'Goal kick': 'goalKicks',
  'Free kick': 'freeKicks',
});
const centre = { x: pitch.width / 2, y: pitch.height / 2 };

/** @param {Side} side @returns {Side} */
function other(side) {
  return side === 'home' ? 'away' : 'home';
}

/** @param {Match} match @param {AI} ai @param {string} text */
function record(match, ai, text) {
  ai.log.push(Math.ceil((match.tick * 90) / ai.fullTime) + '′ ' + text);
}

/** @param {Match} match @param {AI} ai @param {Stoppage} kind @param {Side} side */
function stop(match, ai, kind, side) {
  ai.stop = kind;
  ai.side = side;
  ai.remainingTicks = ai.hz * (kind === 'Interval' ? 2 : 1);
  ai.targets = [];
  match.engaged.clear();
  for (const p of match.players) p.moving = false;
}

/** @param {Match} match @param {Side} side */
export function placeKickoff(match, side) {
  if (match.ai) stop(match, match.ai, 'Kickoff', side);
  match.defenderOrder.length = 0;
  match.touchStartTick = null;
  match.corner = null;
  match.freeKick = false;
  match.penalty = null;
  for (const p of match.players)
    Object.assign(p, p.anchor, { moving: false, dribbleRecoveryUntilTick: -1 });
  if (match.cpu) {
    match.engaged.clear();
    // The user's kickoff pass plays at once. The CPU waits one second on the spot.
    match.cpu.remainingTicks = side === 'away' ? match.cpu.hz : 0;
    match.cpu.lastOwner = -1;
    match.kickoffPass = true;
  }
  // IDs follow the starting shirt numbers, so the starting #10s take every kickoff,
  // even after a substitute has taken over the shirt.
  const home = match.players[kickoffNumber - 1];
  const away = match.players[kickoffNumber - 1 + match.players.length / 2];
  const taker = side === 'home' ? home : away;
  if (side === 'away') Object.assign(home, { x: pitch.width - away.x, y: away.y });
  Object.assign(taker, centre);
  giveBall(match, taker);
  match.controlledId = taker.id;
}

/** @param {Match} match @param {AI} ai @param {Side} side @param {keyof typeof restartStats} kind @param {number} x @param {number} y */
function restart(match, ai, side, kind, x, y) {
  stop(match, ai, kind, side);
  ai[side][restartStats[kind]]++;
  record(match, ai, match[side].name + ' · ' + kind);
  const team = match.players.filter(
    (p) => p.team === side && (p.role === 'keeper') === (kind === 'Goal kick'),
  );
  const spot = { x, y };
  const taker = team.reduce((a, b) => (distance(a, spot) <= distance(b, spot) ? a : b));
  Object.assign(taker, spot);
  giveBall(match, taker);
  match.controlledId = taker.id;
}

/** The last touch determines who restarts. Coordinates are the crossing point in metres.
 * @param {Match} match @param {AI} ai @param {Side} last @param {number} x @param {number} y */
export function ballOut(match, ai, last, x, y) {
  const side = other(last);
  if (y <= 0 || y >= pitch.height) return restart(match, ai, side, 'Throw-in', x, y);
  const defending = x === 0 ? 'home' : 'away';
  if (last === defending) restart(match, ai, side, 'Corner', x, y < centre.y ? 0 : pitch.height);
  else restart(match, ai, side, 'Goal kick', x === 0 ? 5.5 : pitch.width - 5.5, centre.y);
}

/** @param {Match} match @param {AI} ai @param {Side} side @param {number} x @param {number} y */
export function foul(match, ai, side, x, y) {
  if (inPenaltyArea({ x, y }, side)) {
    stop(match, ai, 'Penalty', side);
    ai[side].penalties++;
    record(match, ai, match[side].name + ' · Penalty');
    preparePenalty(match, side, 0);
  } else restart(match, ai, side, 'Free kick', x, y);
}

/** @param {Match} match @param {AI} ai */
function finish(match, ai) {
  const margin =
    match.home.score - match.away.score ||
    ai.home.kicks.filter(Boolean).length - ai.away.kicks.filter(Boolean).length;
  ai.winner = margin === 0 ? null : margin > 0 ? 'home' : 'away';
  ai.finished = true;
  ai.stop = null;
  match.half = 'FT';
  for (const p of match.players) p.moving = false;
}

/** @param {Match} match @param {AI} ai @param {Side} side */
function substitute(match, ai, side) {
  // A replacement inherits the tactical slot, keeping map and target IDs stable.
  const p = match.players
    .filter((p) => p.team === side && p.role !== 'keeper')
    .reduce((a, b) => (a.energy <= b.energy ? a : b));
  const number = 12 + ai[side].substitutions.length;
  const change = '#' + p.number + ' → #' + number;
  ai[side].substitutions.push(change);
  record(match, ai, match[side].name + ' · ' + change);
  p.number = number;
  p.name = playerName(match[side].name, number) ?? String(number);
  // The substitute brings his own ratings, never the outgoing player's overrides.
  p.skills = skillsFor(match.ratings, p.role, match[side].name, number);
  p.energy = p.capacity;
}

/** @param {Match} match @param {AI} ai @param {import('./actions.js').ActionResult|null} result */
export function afterPlay(match, ai, result) {
  const side = match.players[match.controlledId].team === 'home' ? 'home' : 'away';
  const minute = (match.tick * 90) / ai.fullTime;
  const tied = match.home.score === match.away.score;
  if (result?.technique) {
    const counter = result.counter ? ' vs ' + result.counter.title : '';
    record(
      match,
      ai,
      match[side].name + ' · ' + result.technique + counter + ' · ' + result.outcome,
    );
  }
  if (result?.outcome === 'Goal')
    record(match, ai, match[side].name + ' goal · ' + match.home.score + ' – ' + match.away.score);
  if ((minute === 90 && (!ai.knockout || !tied)) || (minute === 120 && !tied))
    return finish(match, ai);
  if (minute === 120) {
    match.half = 'PEN';
    stop(match, ai, 'Shootout', 'home');
    preparePenalty(match, 'home', 0);
    return;
  }
  if (minute === 45 || minute === 90 || minute === 105) {
    match.half = minute === 45 ? 'HT' : 'ET';
    stop(match, ai, 'Interval', minute === 90 ? 'home' : 'away');
    if (minute !== 105)
      for (const team of /** @type {const} */ (['home', 'away'])) substitute(match, ai, team);
    return;
  }
  if (!result) return;
  if (result.outcome === 'Goal') return placeKickoff(match, other(side));
  // Actions resolve instantly. Model the final deflection or foul with a seeded draw.
  const { x, y } = match.players[match.controlledId];
  const end = side === 'home' ? pitch.width : 0;
  if (result.outcome === 'Wide') return ballOut(match, ai, side, end, centre.y + 5);
  if (result.outcome === 'Saved') return;
  // Reserve one restart draw per non-goal action so replays keep a stable draw order.
  const roll = random(match);
  if (result.outcome === 'Tackled' && roll < 0.28) foul(match, ai, side, x, y);
  else if (result.outcome === 'Intercepted' && roll < 0.25)
    ballOut(match, ai, other(side), match.ball.x, match.ball.y < centre.y ? 0 : pitch.height);
  else if (result.outcome === 'Blocked' && roll < 0.55)
    ballOut(match, ai, other(side), end, centre.y + (y < centre.y ? -5 : 5));
}

/** @param {Match} match @param {Side} side @param {number} index */
function preparePenalty(match, side, index) {
  const takers = match.players
    .filter((p) => p.team === side)
    .sort((a, b) => b.skills.shoot - a.skills.shoot);
  const taker = takers[index % takers.length];
  const keeper = opposingKeeper(match, side);
  const goalX = side === 'home' ? pitch.width : 0;
  // Keep the penalty area clear and reset the previous pair between shootout kicks.
  for (const p of match.players) Object.assign(p, p.anchor);
  Object.assign(keeper, { x: goalX, y: centre.y });
  Object.assign(taker, { x: side === 'home' ? goalX - 11 : 11, y: centre.y });
  giveBall(match, taker);
  match.controlledId = taker.id;
}

/** @param {Match} match @param {Side} side */
function opposingKeeper(match, side) {
  const keeper = match.players.find((p) => p.team !== side && p.role === 'keeper');
  if (!keeper) throw new Error('Missing goalkeeper');
  return keeper;
}

/** @param {Match} match @param {Side} side */
function penalty(match, side) {
  const taker = match.players[match.controlledId];
  const keeper = opposingKeeper(match, side);
  return random(match) < 0.75 + (taker.skills.shoot - keeper.skills.save) / 200;
}

/** @param {Match} match @param {AI} ai @param {Stoppage} kind */
export function advanceStop(match, ai, kind) {
  if (--ai.remainingTicks > 0) return;
  const side = ai.side;
  ai.stop = null;
  match.lastAction = null;
  if (kind === 'Interval') {
    match.half = match.half === 'HT' ? '2nd' : side === 'home' ? 'ET1' : 'ET2';
    return placeKickoff(match, side);
  }
  if (kind === 'Shootout') {
    const kicks = ai[side].kicks;
    const scored = penalty(match, side);
    kicks.push(scored);
    const number = match.players[match.controlledId].number;
    ai.log.push(`PEN · ${match[side].name} #${number} ${scored ? 'scored' : 'missed'}`);
    const { home, away } = ai;
    const lead = home.kicks.filter(Boolean).length - away.kicks.filter(Boolean).length;
    // After five kicks each, both teams must complete the sudden-death pair.
    const decided =
      home.kicks.length <= 5
        ? lead > 5 - away.kicks.length || -lead > 5 - home.kicks.length
        : home.kicks.length === away.kicks.length && lead !== 0;
    if (decided) return finish(match, ai);
    const next = other(side);
    stop(match, ai, 'Shootout', next);
    return preparePenalty(match, next, ai[next].kicks.length);
  }
  if (kind === 'Penalty') {
    ai[side].shots++;
    if (penalty(match, side)) {
      match[side].score++;
      record(
        match,
        ai,
        match[side].name + ' penalty goal · ' + match.home.score + ' – ' + match.away.score,
      );
      return placeKickoff(match, other(side));
    }
    record(match, ai, match[side].name + ' missed penalty');
    giveBall(match, opposingKeeper(match, side));
    return;
  }
  const teammates = match.players.filter(
    (p) => p.team === side && p.id !== match.ball.ownerId && p.role !== 'keeper',
  );
  const receiver = teammates.reduce((a, b) =>
    distance(a, match.ball) <= distance(b, match.ball) ? a : b,
  );
  giveBall(match, receiver);
  ai[side].passes++;
}
