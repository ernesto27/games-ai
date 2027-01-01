import { distance, passTargets } from './actions.js';
import { playerName, skillsFor } from './players.js';
import { hasDriveShot } from './techniques.js';
import { createAI, planPlay, clockScale, positionTeams } from './ai.js';
import { halfOver, halfTicks, matchSeconds } from './addedTime.js';
import { advanceStop, afterPlay, placeKickoff } from './competition.js';
import {
  checkEncounter,
  commands,
  contactMetres,
  finishEncounter,
  pendingShot,
  affordable,
} from './encounters.js';
import {
  energyLevel,
  inPenaltyArea,
  pitch,
  random,
  recoveringFromDribble,
  ticksPerSecond,
} from './match.js';
import { kickoffNumber, lineUp } from './formations.js';

export { ticksPerSecond };
// Map speeds in m/s. Carrying the ball slows a player, so supporting teammates
// (practice supportSpeed) can run ahead of him and offer a pass.
const runSpeed = 9;
const carrySpeed = 6;
const touchTicks = ticksPerSecond / 3;
// Players off the ball get one energy point back every four seconds.
const slowRestTicks = 4;
const openingPlayerId = kickoffNumber - 1;
// Map markers are 6 m across, so players moved automatically keep that far apart.
const spacingMetres = 6;
// Practice play has no match length, so positioning keeps the balanced tactic throughout.
// Defenders close in at a jog, well below the 9 m/s map speed.
/** @type {import('./ai.js').Positioning} */
const practicePositioning = {
  difficulty: 'normal',
  fullTime: Infinity,
  pressSpeed: 4,
  supportSpeed: 7,
};
// While the user has the ball his forwards and midfielders run to stay ahead of him, so he
// always has a pass forward.
const playerPossessionPositioning = {
  ...practicePositioning,
  pressStationaryCarrier: true,
  supportSpeed: 7.5,
  leadCarrier: true,
};

/** @typedef {{x:number,y:number}} Vector */
/** @typedef {ReturnType<typeof createMatch>} Match */
/** @typedef {{tick:number,type:'started'|'stopped'|'exhausted'|'recovered'|'possession',playerId:number}} MatchEvent */

/** @param {typeof import('./match.js').preview} initial @param {number} [seed] @param {import('./ai.js').Difficulty} [difficulty] @param {boolean} [knockout] */
export function createMatch(initial, seed = 1, difficulty, knockout = false) {
  const controlledId = openingPlayerId;
  const home = lineUp(initial.home.name, initial.home.formation).map((p) => ({
    ...p,
    team: /** @type {const} */ ('home'),
  }));
  const away = lineUp(initial.away.name, initial.away.formation).map((p) => ({
    ...p,
    team: /** @type {const} */ ('away'),
    // Mirror the away side. Leave space around the centre spot for the opening carrier.
    ...(p.number === kickoffNumber ? { x: 62, y: 37 } : { x: pitch.width - p.x }),
  }));
  const players = [...home, ...away].map(({ number, role, team, x, y }, id) => {
    const profile =
      id === controlledId
        ? initial.player
        : {
            number,
            name: role.charAt(0).toUpperCase() + role.slice(1),
            energy: 100,
            capacity: 100,
          };
    // The kickoff taker starts on the centre spot, then plays from his own position.
    const start = id === controlledId ? { x: pitch.width / 2, y: pitch.height / 2 } : { x, y };
    return {
      ...profile,
      name: playerName(initial[team].name, profile.number) ?? profile.name,
      role,
      skills: skillsFor(initial.ratings, role, initial[team].name, profile.number),
      id,
      team,
      ...start,
      anchor: { x, y },
      moving: false,
      dribbleRecoveryUntilTick: -1,
      hasDriveShot: hasDriveShot(initial[team].name, profile.number),
    };
  });
  const { x, y } = players[controlledId];
  /** @type {Vector & {ownerId:number|null}} */
  const ball = { x, y, ownerId: controlledId };
  return {
    players,
    // Role defaults, kept so a substitute can be rated when he comes on.
    ratings: initial.ratings,
    controlledId,
    /** @type {number[]} Home outfield IDs in selection order, selected player first. */
    defenderOrder: [],
    /** The rival carrier that order was made for.
     * @type {number|null} */
    defenderOrderOwnerId: null,
    ball,
    ai: difficulty ? createAI(difficulty, ticksPerSecond, knockout) : null,
    // Practice play: the CPU's planner for the rival team while it has the ball.
    cpu: difficulty
      ? null
      : { ...createAI('normal', ticksPerSecond, false), ...practicePositioning, remainingTicks: 0 },
    /** The user's difficulty, chosen on the start menu. Without one the plain ratings decide.
     * @type {import('./difficulty.js').Mode | null} */
    mode: null,
    home: { ...initial.home },
    away: { ...initial.away },
    // Practice play opens with a kickoff, and `placeKickoff` sets this again after each goal.
    kickoffPass: !difficulty,
    half: '1st',
    tick: 0,
    /** The tick at which this half kicked off. */
    halfStartTick: 0,
    /** Added time in the user's match: minutes owed by this half's stoppages, and the whole ones the
     * referee gave once its 45 ran out.
     * @type {{owed:number, minutes:number|null}} */
    addedTime: { owed: 0, minutes: null },
    /** @type {number|null} */
    touchStartTick: null,
    /** @type {import('./encounters.js').Encounter | null} */
    encounter: null,
    /** @type {import('./corners.js').CornerStage | null} Practice play only. */
    corner: null,
    /** The user must pass or shoot from a foul. Practice play only. */
    freeKick: false,
    /** The side about to take a penalty. Practice play only.
     * @type {'home'|'away'|null} */
    penalty: null,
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
  match.lastAction = null;
  placeKickoff(match, 'home');
}

/** The user's keeper meets the pending rival shot with Catch or Punch. It resolves as the
 * CPU's chosen shot, then control returns as after any rival action: to
 * the keeper, who then distributes, or to the home player nearest a loose ball.
 * @param {Match} match @param {import('./actions.js').Save} save
 * @returns {boolean} Whether a shot was pending and resolved. */
export function answerShot(match, save) {
  const { cpu } = match;
  if (!cpu || !match.encounter?.shot) return false;
  if (!finishEncounter(match, pendingShot(match), undefined, save)) return false;
  // A goal has already placed the home kickoff.
  if (match.lastAction?.outcome === 'Goal') return true;
  settlePossession(match, cpu);
  return true;
}

// The kickoff goes back at least this far behind the centre spot, past the rivals who line
// up near the halfway line, so play does not open on a duel.
const kickoffBackMetres = 10;

/** The closest outfield teammate well behind the spot, or simply the closest if none is.
 * @param {Match} match */
function kickoffReceiver(match) {
  const taker = match.players[match.controlledId];
  // Home defends the goal at x = 0, away the one at the far end.
  const back = taker.team === 'home' ? -1 : 1;
  const targets = passTargets(match);
  return targets.find((p) => (p.x - match.ball.x) * back >= kickoffBackMetres) ?? targets[0];
}

/** Practice kickoffs open with a pass from the centre spot back to the closest outfield
 * teammate at least 10 m behind it. It resolves like a chosen Pass, so it plays the pass
 * cinematic and hands control to the receiver. If the ball has left the spot, for example
 * through the debug tools, play simply continues.
 * @param {Match} match @returns {boolean} Whether the kickoff pass was played. */
function takeKickoff(match) {
  match.kickoffPass = false;
  const { ball } = match;
  if (
    ball.ownerId !== match.controlledId ||
    ball.x !== pitch.width / 2 ||
    ball.y !== pitch.height / 2
  )
    return false;
  checkEncounter(match, true);
  const pass = commands.find((command) => command.name === 'Pass');
  const receiver = kickoffReceiver(match);
  if (match.encounter && finishEncounter(match, pass ?? null, receiver?.id)) return true;
  match.encounter = null;
  return false;
}

/** Set new positions for the user's team to move toward when play resumes.
 * @param {Match} match @param {import('./formations.js').Formation} formation */
export function changeHomeFormation(match, formation) {
  const { cpu, home, players, ratings } = match;
  if (!cpu || match.encounter || match.half === 'FT' || home.formation === formation) return;

  home.formation = formation;
  for (const { number, role, x, y } of lineUp(home.name, formation)) {
    // IDs keep the starting shirt slots, including Rivera's #17 in the #10 slot.
    const player = players[number - 1];
    player.anchor = { x, y };
    if (player.role !== role) {
      player.role = role;
      player.skills = skillsFor(ratings, role, home.name, player.number);
    }
  }
  if (cpu.targets.length) cpu.targets = positionTeams(match, cpu);
}

/** @param {Match} match */
export function snapshot(match) {
  return structuredClone(match);
}

/** @param {Match} match */
export function elapsedSeconds(match) {
  if (!match.ai) return matchSeconds(match);
  return Math.floor((match.tick * clockScale) / ticksPerSecond);
}

/** @param {Vector} position @param {Vector} input @param {number} seconds
 * @param {number} [speed] Metres per second; a player with the ball passes carrySpeed. */
export function move(position, input, seconds, speed = runSpeed) {
  const distance = (speed * seconds) / Math.max(1, Math.hypot(input.x, input.y));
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

/** @param {Match['players'][number]} player @param {number} x @param {number} y @param {number} maxStep @param {number} tick */
function approach(player, x, y, maxStep, tick) {
  if (recoveringFromDribble(player, tick)) {
    player.moving = false;
    return;
  }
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

/** While the controlled player has the ball, or it is loose, everyone else follows the
 * AI match positioning: rivals press him, teammates make runs and the nearest player on
 * each team chases a loose ball. The controlled player moves only with input.
 * @param {Match} match */
function moveOthers(match) {
  const { ball, players, controlledId } = match;
  const owner = ball.ownerId === null ? null : players[ball.ownerId];
  // A teammate holding the ball without control (Give ball to) keeps the simple shift.
  if (owner && owner.id !== controlledId && owner.team === players[controlledId].team) {
    shiftFormations(match);
    return {};
  }
  const targets = positionTeams(match, {
    ...playerPossessionPositioning,
    pressSpeed: match.mode?.pressSpeed ?? practicePositioning.pressSpeed,
  });
  let pressingId;
  /** @type {Set<number>} */
  const runners = new Set();
  for (const player of match.players) {
    if (player.id === match.controlledId) continue;
    const target = targets[player.id];
    if (owner && !owner.moving && target.pressing) pressingId = player.id;
    if (target.overtaking) runners.add(player.id);
    approach(player, target.x, target.y, target.speed / ticksPerSecond, match.tick);
  }
  return { pressingId, runners };
}

/** Push automatically moving players apart so no two map markers stack. The ball carrier
 * and the controlled player are never pushed, and rivals may still close in on them to
 * challenge. Players standing still are only pushed by being moved around, not moved.
 * A teammate sprinting ahead of the carrier is not held up by the rival marking him, who steps
 * aside instead.
 * @param {Match} match @param {{pressingId?:number, runners?:Set<number>}} [movement] */
function separate({ players, ball, controlledId, defenderOrder }, { pressingId, runners } = {}) {
  const fixed = (/** @type {Match['players'][number]} */ p) =>
    p.id === controlledId || p.id === ball.ownerId || p.id === defenderOrder[0];
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const pushA = a.moving && !fixed(a);
      const pushB = b.moving && !fixed(b);
      if (!pushA && !pushB) continue;
      // Map marker spacing must not stop the rival from reaching the carrier.
      if (a.id === pressingId || b.id === pressingId) continue;
      if (a.team !== b.team && (fixed(a) || fixed(b))) continue;
      const gap = Math.hypot(b.x - a.x, b.y - a.y);
      if (gap >= spacingMetres) continue;
      const runner = runners?.has(a.id) ? a : runners?.has(b.id) ? b : null;
      if (runner && a.team !== b.team) {
        const marker = runner === a ? b : a;
        const along = marker.x - runner.x;
        const side = marker.y >= runner.y ? 1 : -1;
        const y = runner.y + side * Math.sqrt(spacingMetres ** 2 - along ** 2);
        marker.y = Math.max(0, Math.min(pitch.height, y));
        continue;
      }
      // Players on the same spot separate vertically, keeping replays deterministic.
      const ux = gap > 0 ? (b.x - a.x) / gap : 0;
      const uy = gap > 0 ? (b.y - a.y) / gap : 1;
      const push = (spacingMetres - gap) / (pushA && pushB ? 2 : 1);
      for (const [p, sign] of /** @type {const} */ ([
        [a, -1],
        [b, 1],
      ])) {
        if (p === a ? !pushA : !pushB) continue;
        p.x = Math.max(0, Math.min(pitch.width, p.x + sign * ux * push));
        p.y = Math.max(0, Math.min(pitch.height, p.y + sign * uy * push));
      }
    }
  }
}

/** @param {Match} match */
function shiftFormations({ players, ball, controlledId, tick }) {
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
    approach(player, x, y, maxStep, tick);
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

/** Everyone gets their breath back slowly, even while running, except the player on the ball and
 * the one the user moves. A keeper only rests while the ball is away from his own area.
 * @param {Match} match @param {MatchEvent[]} events */
function restPlayers({ players, ball, controlledId, defenderOrder, tick, ai }, events) {
  if (tick % slowRestTicks) return;
  for (const player of players) {
    if (player.id === controlledId || player.id === defenderOrder[0]) continue;
    if (player.role === 'keeper') {
      if (inPenaltyArea(ball, player.team === 'home' ? 'away' : 'home')) continue;
      // AI matches charge and rest every outfielder themselves.
    } else if (ai) continue;
    updateEnergy(player, false, tick, events);
  }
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
    approach(p, target.x, target.y, target.speed / ticksPerSecond, tick);
    if (p.role !== 'keeper') updateEnergy(p, p.moving && target.speed > 4, tick, events);
  }
  restPlayers(match, events);
  separate(match);
  updateBall(match, events);
}

/** Whether the user may open the command menu: only for his own team's carrier.
 * @param {Match} match */
export function canCommand(match) {
  const { ball, players, controlledId } = match;
  return (
    match.half !== 'FT' && ball.ownerId === controlledId && players[controlledId].team === 'home'
  );
}

/** Hand control back to the home team: the new carrier, or the teammate nearest a loose
 * ball. Rivals already in contact must separate before they can challenge him.
 * @param {Match} match @param {NonNullable<Match['cpu']>} cpu */
function returnControl(match, cpu) {
  const { ball, players } = match;
  const gap = (/** @type {Vector} */ a, /** @type {Vector} */ b) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  const next =
    ball.ownerId !== null
      ? players[ball.ownerId]
      : players
          .filter((p) => p.team === 'home')
          .reduce((a, b) => (gap(a, ball) <= gap(b, ball) ? a : b));
  match.defenderOrder.length = 0;
  match.controlledId = next.id;
  match.touchStartTick = null;
  for (const p of players)
    if (p.team !== next.team && gap(p, next) <= contactMetres) match.engaged.add(p.id);
  // The next rival carrier waits for a fresh reaction time.
  cpu.lastOwner = -1;
}

/** @param {Match} match */
export function switchDefender(match) {
  const { defenderOrder, ball } = match;
  if (match.encounter || ball.ownerId === null || match.players[ball.ownerId].team !== 'away')
    return;
  const current = defenderOrder.shift();
  if (current !== undefined) defenderOrder.push(current);
}

/** @param {Match['players'][number]} player @param {Vector} input @param {number} tick
 *  @param {MatchEvent[]} events @param {boolean} chargeEnergy @param {number} [speed] */
function steer(player, input, tick, events, chargeEnergy, speed = runSpeed) {
  const next = recoveringFromDribble(player, tick)
    ? player
    : move(player, input, 1 / ticksPerSecond, speed);
  const moving = player.x !== next.x || player.y !== next.y;
  if (moving !== player.moving) {
    events.push({ tick, type: moving ? 'started' : 'stopped', playerId: player.id });
    player.moving = moving;
  }
  player.x = next.x;
  player.y = next.y;
  // Running tires him, and standing still does not bring it back: only a spell off the ball does.
  if (chargeEnergy && moving) updateEnergy(player, true, tick, events);
}

/** Rival possession in practice play. The CPU drives the carrier with the AI match rules
 * (planPlay points controlledId at him, so the scene and HUD follow him) while both teams
 * take their AI positions, except for the home player selected on the map.
 * @param {Match} match @param {NonNullable<Match['cpu']>} cpu @param {Vector} input @param {MatchEvent[]} events */
function cpuStep(match, cpu, input, events) {
  // Select the home player closest to each new rival carrier. The order then stays frozen until
  // the ball changes feet, so moving players cannot skip a turn.
  if (!match.defenderOrder.length || match.defenderOrderOwnerId !== match.ball.ownerId) {
    match.defenderOrderOwnerId = match.ball.ownerId;
    match.defenderOrder = match.players
      .filter((p) => p.team === 'home' && p.role !== 'keeper')
      .sort((a, b) => distance(a, match.ball) - distance(b, match.ball))
      .map((p) => p.id);
  }
  if (cpu.remainingTicks > 0) {
    cpu.remainingTicks--;
    return;
  }
  // Stop the frame on the kickoff pass so its cinematic plays before anyone moves.
  if (match.kickoffPass && takeKickoff(match)) return 'kickoff';
  if (match.corner) {
    cpuCorner(match);
    settlePossession(match, cpu);
    // Stop the frame so each step of the corner plays its cinematic.
    return 'kickoff';
  }
  ++match.tick;
  match.touchStartTick = null;
  const previous = match.lastAction;
  planPlay(match, cpu);
  // A goal has already positioned the home team for kickoff.
  if (match.lastAction !== previous && match.lastAction?.outcome === 'Goal') return 'kickoff';
  for (const player of match.players) {
    if (player.id === match.defenderOrder[0]) {
      steer(player, input, match.tick, events, true);
      continue;
    }
    const target = cpu.targets[player.id];
    approach(player, target.x, target.y, target.speed / ticksPerSecond, match.tick);
  }
  restPlayers(match, events);
  separate(match);
  updateBall(match, events);
  settlePossession(match, cpu);
}

/** After a rival action: control returns if he lost the ball, and the user's keeper stops play
 * to distribute it.
 * @param {Match} match @param {NonNullable<Match['cpu']>} cpu */
function settlePossession(match, cpu) {
  // A corner or a kickoff for either team is already set up.
  if (match.encounter || match.kickoffPass) return;
  const owner = match.ball.ownerId === null ? null : match.players[match.ball.ownerId];
  if (owner?.team !== 'away') returnControl(match, cpu);
  if (owner?.team === 'home' && owner.role === 'keeper') checkEncounter(match, true);
}

/** The rival's corner: a cross to any teammate in the area, who always heads it if he can. The
 * header then waits for the user's keeper, like any other rival shot.
 * @param {Match} match */
function cpuCorner(match) {
  const pass = commands.find((command) => command.name === 'Pass');
  const header = commands.find((command) => command.name === 'Header');
  if (!pass || !header) throw new Error('Missing corner commands');
  checkEncounter(match, true);
  if (match.corner === 'kick') {
    const targets = passTargets(match).filter((p) => inPenaltyArea(p, 'away'));
    finishEncounter(match, pass, targets[Math.floor(random(match) * targets.length)].id);
  } else if (match.encounter && affordable(match.players[match.controlledId], header))
    match.encounter = { ...match.encounter, manual: false, shot: true };
  else finishEncounter(match, null);
}

/** @param {Match} match @param {Vector} input @param {MatchEvent[]} events */
function step(match, input, events) {
  const { cpu } = match;
  if (cpu) {
    const owner = match.ball.ownerId === null ? null : match.players[match.ball.ownerId];
    if (owner?.team === 'away') return cpuStep(match, cpu, input, events);
    if (match.players[match.controlledId].team === 'away') returnControl(match, cpu);
  }
  // Stop the frame on the kickoff pass so its cinematic plays before anyone moves.
  if (match.kickoffPass && takeKickoff(match)) return 'kickoff';
  const tick = ++match.tick;
  const player = match.players[match.controlledId];
  if (match.touchStartTick !== null) {
    const age = tick - match.touchStartTick;
    if (input.x || input.y || match.ball.ownerId !== player.id || age > touchTicks) {
      match.touchStartTick = null;
    } else {
      // Sample linear braking halfway through each tick. At carrying pace this covers 1 m.
      const pace = 1 - (age - 0.5) / touchTicks;
      input = { x: player.team === 'home' ? pace : -pace, y: 0 };
    }
  }
  // The pass already paid for the receiving touch.
  const speed = match.ball.ownerId === player.id ? carrySpeed : runSpeed;
  steer(player, input, tick, events, match.touchStartTick === null, speed);
  restPlayers(match, events);
  const loose = match.ball.ownerId === null;
  updateBall(match, events);
  // A teammate who collects a loose ball takes over, as in Captain Tsubasa.
  const collector = match.ball.ownerId === null ? null : match.players[match.ball.ownerId];
  if (loose && collector?.team === player.team) match.controlledId = collector.id;
  separate(match, moveOthers(match));
  checkEncounter(match, loose && collector?.role === 'keeper');
}

/** Practice whistles. Returns whether play stopped on this tick.
 * @param {Match} match */
function whistle(match) {
  if (match.half === 'FT' || !halfOver(match)) return false;
  if (match.half === '2nd') {
    match.half = 'FT';
    match.encounter = null;
    match.freeKick = false;
    match.penalty = null;
    for (const p of match.players) p.moving = false;
    return true;
  }
  match.half = '2nd';
  match.halfStartTick = match.tick;
  match.addedTime = { owed: 0, minutes: null };
  // An unconfirmed command is dropped; nothing has been spent yet.
  match.encounter = null;
  // The visitors kick off the second half. The CPU waits one second first.
  placeKickoff(match, 'away');
  return true;
}

/** Debug tool: jump to the last seconds of this half's 45 minutes. @param {Match} match */
export function skipToHalfEnd(match) {
  const lastSeconds = 5;
  const tick = match.halfStartTick + halfTicks - lastSeconds * ticksPerSecond;
  if (match.half !== 'FT' && !match.encounter) match.tick = Math.max(match.tick, tick);
}

/** @param {Match} match */
export function createRunner(match) {
  let pending = 0;
  /** @param {number} deltaMs @param {(tick:number)=>Vector} [readInput] */
  return (deltaMs, readInput) => {
    if (match.encounter || match.ai?.finished || match.half === 'FT') return [];
    pending += deltaMs * ticksPerSecond;
    const count = Math.floor((pending + 1e-8) / 1000);
    pending -= count * 1000;
    /** @type {MatchEvent[]} */
    const events = [];
    for (let i = 0; i < count; i++) {
      if (match.ai) {
        aiStep(match, match.ai, events);
        if (match.ai.finished) break;
        continue;
      }
      // The last play may have ended while the match stood still, as a goal does. Whistle before the
      // kickoff that would follow.
      if (whistle(match)) {
        pending = 0;
        break;
      }
      const restart = step(match, readInput?.(match.tick) ?? { x: 0, y: 0 }, events);
      if (whistle(match)) {
        pending = 0;
        break;
      }
      if (match.encounter || restart === 'kickoff') {
        pending = 0;
        break;
      }
    }
    return events;
  };
}
