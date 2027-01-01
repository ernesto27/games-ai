import { checkEncounter, contactMetres, finishEncounter, commands } from '../src/encounters.js';
import { expect, test } from 'vitest';
import { preview } from './fixture.js';
import { selectKit } from '../src/kits.js';
import {
  canCommand,
  changeHomeFormation,
  createMatch,
  createRunner,
  elapsedSeconds,
  snapshot,
  switchDefender,
} from '../src/simulation.js';

const right = () => ({ x: 1, y: 0 });
const left = () => ({ x: -1, y: 0 });
const idle = () => ({ x: 0, y: 0 });

/** Start open play from the centre spot without the opening kickoff pass.
 * @param {ReturnType<typeof createMatch>} state */
function inPlay(state) {
  state.kickoffPass = false;
  return state;
}

/** Park the rivals by the far touchline so tests about the clock, energy and replays
 * are not interrupted by a defender closing in.
 * @param {ReturnType<typeof createMatch>} state */
function clearRivals(state) {
  inPlay(state);
  for (const p of state.players.filter((p) => p.team === 'away')) {
    p.anchor = { x: 104, y: p.anchor.y };
    Object.assign(p, { x: 104 });
  }
  return state;
}

test('changing formation reassigns home roles and destinations without moving the ball or players', () => {
  const kit = selectKit('?kit=river');
  const home = { ...preview.home, name: kit.team, formation: kit.formation };
  const match = inPlay(createMatch({ ...preview, player: kit.player, home }));
  const before = snapshot(match);

  changeHomeFormation(match, '4-3-3');

  expect(match.home.formation).toBe('4-3-3');
  expect(match.home.score).toBe(before.home.score);
  expect(match.players[6].anchor).toEqual({ x: 48, y: 8 });
  expect(match.players[9].role).toBe('forward');
  for (const { id, number, x, y, energy } of before.players) {
    expect(match.players[id]).toMatchObject({ number, x, y, energy });
  }
  expect(match.players.slice(11)).toEqual(before.players.slice(11));
  expect(match.ball).toEqual(before.ball);
  expect(match.controlledId).toBe(before.controlledId);
  expect(match.tick).toBe(before.tick);
  expect(match.randomState).toBe(before.randomState);
});

test('the clock advances in whole ticks and possession follows actual movement', () => {
  const state = clearRivals(createMatch(preview));
  const run = createRunner(state);
  expect(state.players.filter((p) => p.team === 'home')).toHaveLength(11);
  expect(state.players.filter((p) => p.team === 'away')).toHaveLength(11);
  run(10, right);
  expect(state.tick).toBe(0);
  expect(run(990, right)).toEqual([{ tick: 1, type: 'started', playerId: state.controlledId }]);
  const player = state.players[state.controlledId];
  // A carrier runs at 6 m/s.
  expect(player.x).toBeCloseTo(58.5);
  expect(state.ball).toEqual({ ownerId: player.id, x: player.x, y: player.y });
  // Practice runs the clock 45 times faster: one real second is 45 match seconds.
  expect(elapsedSeconds(state)).toBe(45);
  expect(player.energy).toBe(76);
  // The player the user moves never gets it back, not even standing still.
  run(2000, idle);
  expect(player.energy).toBe(76);
  run(10000, () => ({ x: -1, y: 0 }));
  expect(player.x).toBe(0);
  expect(player.moving).toBe(false);
});

test('a waiting keeper recovers one energy every four seconds, unless the ball is in his area', () => {
  const rest = (/** @type {number} */ x) => {
    const state = createMatch(preview);
    inPlay(state);
    // A teammate who is not under control holds the ball still, so no rival stops play.
    Object.assign(state.players[6], { x, y: 34 });
    state.ball = { ownerId: 6, x, y: 34 };
    state.players[0].energy = state.players[11].energy = 40;
    createRunner(state)(4000);
    return [state.players[0].energy, state.players[11].energy];
  };
  expect(rest(52)).toEqual([41, 41]);
  // The home side attacks the right-hand goal, so only the rival keeper is under threat.
  expect(rest(95)).toEqual([41, 40]);
});

test('everyone but the player on the ball recovers one energy every four seconds, even running', () => {
  const state = clearRivals(createMatch(preview));
  // A forward left behind runs back up the pitch.
  const forward = state.players[10];
  Object.assign(forward, { x: 5, y: 34 });
  for (const player of state.players) player.energy = 40;
  createRunner(state)(4000, idle);
  expect(forward.x).toBeGreaterThan(25);
  for (const player of state.players)
    expect(player.energy).toBe(player.id === state.controlledId ? 40 : 41);
});

test('energy thresholds fire once even when a frame spans several ticks', () => {
  const state = clearRivals(createMatch(preview));
  const player = state.players[state.controlledId];
  player.energy = 1;
  player.capacity = 1;
  const run = createRunner(state);
  expect(run(1000, right).map((e) => [e.type, e.tick])).toEqual([
    ['started', 1],
    ['exhausted', 30],
  ]);
  expect(player.energy).toBe(0);
  // Once a teammate has the ball, he gets his breath back.
  const teammate = state.players[6];
  state.controlledId = teammate.id;
  state.ball = { ownerId: teammate.id, x: teammate.x, y: teammate.y };
  expect(run(5000, idle).filter((e) => e.type === 'recovered')).toMatchObject([
    { playerId: player.id },
  ]);
  expect(player.energy).toBe(1);
});

test('only a player within reach can collect a loose ball', () => {
  const state = createMatch(preview);
  state.ball = { ownerId: null, x: 63.5, y: 37 };
  const run = createRunner(state);
  expect(run(100, idle)).toEqual([]);
  expect(state.ball.ownerId).toBeNull();
  state.ball.x = 62.5;
  expect(run(100, idle)).toEqual([{ type: 'possession', playerId: 20, tick: 7 }]);
  // The rival keeps the ball on his feet as the CPU starts to carry it.
  expect(state.ball.x).toBe(state.players[20].x);
});

test('a seeded tie is reproducible after restoring an independent snapshot', () => {
  const state = createMatch(preview, 123);
  state.ball = { ownerId: null, x: 5, y: 34 };
  Object.assign(state.players[1], { x: 5, y: 34 });
  const saved = snapshot(state);
  const events = createRunner(state)(100, idle);
  expect(saved.ball.ownerId).toBeNull();
  expect(saved.randomState).toBe(123);
  expect(state.randomState).not.toBe(123);
  expect(createRunner(saved)(100, idle)).toEqual(events);
  expect(saved).toEqual(state);
});

test('identical tick inputs produce identical snapshots and events at different render rates', () => {
  function replay(/** @type {number} */ fps) {
    const state = clearRivals(createMatch(preview, 42));
    const run = createRunner(state);
    const events = [];
    for (let frame = 0; frame < fps * 5; frame++) {
      events.push(
        ...run(1000 / fps, (tick) => (tick < 60 ? right() : tick < 181 ? idle() : { x: -1, y: 1 })),
      );
    }
    expect(state.tick).toBe(300);
    return { state: snapshot(state), events };
  }
  expect(replay(30)).toEqual(replay(60));
  expect(replay(144)).toEqual(replay(60));
});

test('rivals close in on a carrier who stands still while his teammates push forward', () => {
  const state = inPlay(createMatch(preview));
  const start = snapshot(state);
  const carrier = state.players[state.controlledId];
  const gap = () =>
    Math.min(
      ...state.players
        .filter((p) => p.team === 'away')
        .map((p) => Math.hypot(p.x - carrier.x, p.y - carrier.y)),
    );
  const before = gap();
  const run = createRunner(state);
  run(500, idle);
  expect(state.encounter).toBeNull();
  expect(gap()).toBeLessThan(before);
  for (const id of [8, 10]) expect(state.players[id].x).toBeGreaterThan(start.players[id].x);
  run(10000, idle);
  expect(state.encounter?.manual).toBe(false);
  expect(state.encounter?.defenderIds.length).toBeGreaterThan(0);
  expect({ x: carrier.x, y: carrier.y }).toEqual({ x: 52.5, y: 34 });
  expect(carrier.moving).toBe(false);
});

test('a stationary River carrier is challenged even from outside pressing range', () => {
  const kit = selectKit('?kit=river');
  const initial = {
    ...preview,
    player: kit.player,
    home: { ...preview.home, name: kit.team, formation: kit.formation },
  };
  const state = createMatch(initial);
  const run = createRunner(state);
  run(1000 / 60, idle);
  run(500, idle);
  const salas = state.players[6];
  // The kickoff pass may already have found Salas; otherwise pass to him.
  if (state.controlledId !== salas.id) {
    checkEncounter(state, true);
    expect(finishEncounter(state, commands[1], salas.id)).toBe(true);
  }
  run(1000, idle);
  const position = { x: salas.x, y: salas.y };
  run(10000, idle);
  expect(salas).toMatchObject({ ...position, number: 7, moving: false });
  expect(state.encounter).toMatchObject({ manual: false, defenderIds: [20] });

  const byGoal = inPlay(createMatch(initial));
  Object.assign(byGoal.players[byGoal.controlledId], { x: 1, y: 34 });
  Object.assign(byGoal.ball, { x: 1, y: 34 });
  createRunner(byGoal)(30000, idle);
  expect(byGoal.encounter).toMatchObject({ manual: false });
});

test('after a cancelled encounter the rival waits beside a stationary carrier, not on him', () => {
  const state = inPlay(createMatch(preview));
  const carrier = state.players[state.controlledId];
  const run = createRunner(state);
  run(10000, idle);
  expect(state.encounter).toMatchObject({ manual: false });
  finishEncounter(state, null);
  run(8000, idle);
  const nearest = Math.min(
    ...state.players
      .filter((p) => p.team === 'away')
      .map((p) => Math.hypot(p.x - carrier.x, p.y - carrier.y)),
  );
  // 3 m apart: both map markers stay readable and the rival is still in contact range.
  expect(nearest).toBeCloseTo(3);
  expect(nearest).toBeLessThanOrEqual(contactMetres);
});

test('a carrier out of energy can still pass his way out of a challenge', () => {
  const state = inPlay(createMatch(preview));
  state.players[state.controlledId].energy = 0;
  createRunner(state)(10000, idle);
  expect(state.encounter?.defenderIds.length).toBeGreaterThan(0);
  expect(finishEncounter(state, commands[1])).toBe(true);
  expect(state.lastAction?.action).toBe('Pass');
});

test('off-ball defenders keep their shape while a rival presses a stationary carrier', () => {
  const kit = selectKit('?kit=river');
  const state = inPlay(
    createMatch({
      ...preview,
      player: kit.player,
      home: { ...preview.home, name: kit.team, formation: kit.formation },
    }),
  );
  const carrier = state.players[state.controlledId];
  const spot = { x: 30, y: 27 };
  Object.assign(carrier, spot);
  Object.assign(state.ball, spot);
  const run = createRunner(state);
  run(7200, idle);
  const francescoli = state.players[8];
  const samuel = state.players[14];
  expect(state.encounter).toBeNull();
  expect(carrier).toMatchObject(spot);
  expect(Math.hypot(francescoli.x - samuel.x, francescoli.y - samuel.y)).toBeGreaterThan(9);
  run(2800, idle);
  expect(state.encounter).toMatchObject({ manual: false });
});

test('off-ball players spread out before the stationary carrier is challenged', () => {
  const kit = selectKit('?kit=river');
  const state = inPlay(
    createMatch({
      ...preview,
      player: kit.player,
      home: { ...preview.home, name: kit.team, formation: kit.formation },
    }),
  );
  const carrier = state.players[state.controlledId];
  const spot = { x: 1, y: 18 };
  Object.assign(carrier, spot);
  Object.assign(state.ball, spot);
  const run = createRunner(state);
  run(12000, idle);
  const francescoli = state.players[8];
  const nearbyRivals = state.players.filter(
    (p) => p.team === 'away' && Math.hypot(p.x - francescoli.x, p.y - francescoli.y) < 11,
  );
  expect(state.encounter).toBeNull();
  expect(carrier).toMatchObject(spot);
  expect(nearbyRivals).toHaveLength(0);
  run(2000, idle);
  expect(state.encounter).toMatchObject({ manual: false });
});

test('only beaten defenders stop for two seconds after a successful dribble', () => {
  const state = inPlay(createMatch(preview, 1));
  const defenders = [state.players[20], state.players[12]];
  Object.assign(defenders[0], { x: 54, y: 34 });
  Object.assign(defenders[1], { x: 56, y: 34 });
  const positions = defenders.map(({ x, y }) => ({ x, y }));
  const other = state.players[14];
  const otherPosition = { x: other.x, y: other.y };
  checkEncounter(state, false);
  expect(finishEncounter(state, commands[0])).toBe(true);
  expect(state.lastAction).toMatchObject({ outcome: 'Beat tackle', faced: [20, 12] });

  checkEncounter(state, true);
  expect(state.encounter?.defenderIds).toEqual([]);
  finishEncounter(state, null);
  const run = createRunner(state);
  run(2000, left);
  expect(state.tick).toBe(120);
  for (const [index, defender] of defenders.entries()) {
    expect(defender).toMatchObject({ ...positions[index], moving: false });
  }
  expect(other).not.toMatchObject(otherPosition);

  run(1000 / 60, left);
  expect(defenders.every((defender) => defender.moving)).toBe(true);
});

test('when a rival wins the ball, the CPU carries it toward the home goal', () => {
  const state = createMatch(preview, 3);
  const riquelme = state.players[20];
  state.ball = { ownerId: 20, x: riquelme.x, y: riquelme.y };
  const start = riquelme.x;
  const run = createRunner(state);
  run(1000, right);
  // The scene and HUD follow the CPU carrier; the user's input does not steer him.
  expect(state.controlledId).toBe(20);
  expect(riquelme.x).toBeLessThan(start - 5);
  expect(canCommand(state)).toBe(false);
  expect(state.encounter).toBeNull();
});

test('control returns to the home player who wins the ball, or the one nearest it', () => {
  // This tackle is clean, not a foul.
  const tackled = createMatch(preview, 5);
  tackled.ball = { ownerId: 20, x: tackled.players[20].x, y: tackled.players[20].y };
  createRunner(tackled)(5000, idle);
  expect(tackled.lastAction).toMatchObject({ action: 'Dribble', outcome: 'Tackled' });
  expect(tackled.players[tackled.controlledId].team).toBe('home');
  expect(tackled.ball.ownerId).toBe(tackled.controlledId);
  expect(canCommand(tackled)).toBe(true);
  expect(tackled.defenderOrder).toHaveLength(0);
  // The tackled rival must step away before he can challenge the new carrier.
  expect(tackled.encounter).toBeNull();

  const loose = createMatch(preview, 32);
  loose.ball = { ownerId: 20, x: loose.players[20].x, y: loose.players[20].y };
  const run = createRunner(loose);
  for (let i = 0; i < 300 && loose.lastAction?.outcome !== 'Loose ball'; i++) run(17, idle);
  expect(loose.lastAction?.outcome).toBe('Loose ball');
  // The nearest player collects the rebound at once. A River player takes the controls.
  expect(loose.ball.ownerId).not.toBeNull();
  const owner = loose.players[loose.ball.ownerId ?? 0];
  expect(loose.controlledId).toBe(owner.id);
  if (owner.team === 'home') expect(loose.defenderOrder).toHaveLength(0);
});

test('a loose ball beside a rival is chased down and starts CPU possession', () => {
  // The state after a dribble spills the ball: it rests 1.5 m from Riquelme, out of reach.
  const state = createMatch(preview);
  Object.assign(state.players[20], { x: 54, y: 34 });
  state.ball = { ownerId: null, x: 54, y: 32.5 };
  const run = createRunner(state);
  run(1000, idle);
  expect(state.ball.ownerId).not.toBeNull();
  expect(state.players[state.ball.ownerId ?? 0].team).toBe('away');
  expect(state.controlledId).toBe(state.ball.ownerId);
  expect(canCommand(state)).toBe(false);
});

test('a teammate who collects a loose ball takes over control', () => {
  const state = createMatch(preview);
  state.ball = { ownerId: null, x: 35, y: 50 };
  const run = createRunner(state);
  run(1000, idle);
  expect(state.ball.ownerId).toBe(7);
  expect(state.controlledId).toBe(7);
  expect(canCommand(state)).toBe(true);
});

test('when a teammate holds the ball, both formations shift toward it and settle', () => {
  const state = createMatch(preview);
  Object.assign(state.players[5], { x: 80, y: 12 });
  state.ball = { ownerId: 5, x: 80, y: 12 };
  const start = snapshot(state);
  const run = createRunner(state);
  run(5000, idle);
  for (const id of [1, 13]) {
    expect(state.players[id].x).toBeGreaterThan(start.players[id].x);
    expect(state.players[id].y).toBeLessThan(start.players[id].y);
  }
  const settled = snapshot(state);
  run(1000, idle);
  expect(state.ball.ownerId).toBe(5);
  for (const p of state.players) {
    if (p.id === state.controlledId) continue;
    expect(p.moving).toBe(false);
    expect(p.x).toBe(settled.players[p.id].x);
    expect(p.y).toBe(settled.players[p.id].y);
  }
});

test('a long frame stops on first contact and discards paused time', () => {
  const state = inPlay(createMatch(preview));
  const run = createRunner(state);
  run(5000, right);
  expect(state.encounter?.defenderIds).toEqual([20]);
  const frozen = snapshot(state);
  expect(run(60000, right)).toEqual([]);
  expect(state).toEqual(frozen);
  for (const fps of [30, 60, 144]) {
    const replay = inPlay(createMatch(preview));
    const advance = createRunner(replay);
    for (let frame = 0; frame < fps * 2; frame++) advance(1000 / fps, right);
    expect(replay).toEqual(frozen);
  }
  finishEncounter(state, null);
  run(17, idle);
  expect(state.tick).toBe(frozen.tick + 1);
});

test('cancel suppresses repeat encounters until separation and allows new defenders', () => {
  const state = inPlay(createMatch(preview));
  const run = createRunner(state);
  for (const id of [12, 13]) Object.assign(state.players[id], { x: 51, y: 34 });
  run(17, idle);
  expect(state.encounter).toEqual({ manual: false, defenderIds: [12, 13] });
  expect(finishEncounter(state, null)).toBe(true);
  expect(finishEncounter(state, null)).toBe(false);
  run(17, idle);
  expect(state.tick).toBe(2);
  expect(state.encounter).toBeNull();
  expect(state.engaged).toEqual(new Set([12, 13]));
  // Surround the carrier so markers 6 m apart are not pushed out of contact by spacing.
  const carrier = state.players[state.controlledId];
  for (const [id, angle] of /** @type {const} */ ([
    [12, Math.PI],
    [13, Math.PI / 3],
    [14, -Math.PI / 3],
  ]))
    Object.assign(state.players[id], {
      x: carrier.x + 3.6 * Math.cos(angle),
      y: carrier.y + 3.6 * Math.sin(angle),
    });
  run(17, idle);
  expect(state.encounter?.defenderIds).toEqual([12, 13, 14]);
  finishEncounter(state, null);
  // The nearest defender keeps pressing at 4 m/s, so the 6 m/s carrier must run clear.
  run(4000, left);
  expect(state.encounter).toBeNull();
  expect(state.engaged.size).toBe(0);
  Object.assign(state.players[12], { x: carrier.x - 1.5, y: carrier.y });
  run(17, idle);
  expect(state.encounter?.defenderIds).toEqual([12]);
});

test('manual commands require possession and spend energy only once', () => {
  const state = createMatch(preview);
  state.ball.ownerId = 20;
  checkEncounter(state, true);
  expect(state.encounter).toBeNull();
  state.ball.ownerId = state.controlledId;
  const player = state.players[state.controlledId];
  player.energy = commands[1].cost;
  checkEncounter(state, true);
  expect(state.encounter).toEqual({ manual: true, defenderIds: [] });
  expect(finishEncounter(state, commands[2])).toBe(false);
  expect(finishEncounter(state, commands[1])).toBe(true);
  expect(player.energy).toBe(0);
  expect(finishEncounter(state, commands[1])).toBe(false);
  expect(state.encounter).toBeNull();
});

test('defending selects the nearest outfielder and steers him independently of the CPU', () => {
  const state = createMatch(preview);
  state.ball = { ownerId: 20, x: 62, y: 37 };
  const run = createRunner(state);
  run(500, right);
  expect(state.players[9].x).toBeCloseTo(57);
  expect(state.players[9].energy).toBe(77);
  expect(state.players[20].x).toBeLessThan(62);
  expect(state.ball.ownerId).toBe(20);
  expect(state.controlledId).toBe(20);
  expect(canCommand(state)).toBe(false);
  run(100, idle);
  expect(state.players[9].x).toBeCloseTo(57);
});

test('switching cycles all home outfielders and redirects held input without moving the ball', () => {
  const state = createMatch(preview);
  switchDefender(state);
  expect(state.defenderOrder).toEqual([]);
  state.ball = { ownerId: 20, x: 62, y: 37 };
  const run = createRunner(state);
  run(17, idle);
  const before = snapshot(state);
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    seen.add(state.defenderOrder[0]);
    switchDefender(state);
  }
  expect(seen).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
  expect(state).toEqual(before);
  switchDefender(state);
  const selected = state.players[state.defenderOrder[0]];
  const x = selected.x;
  run(100, left);
  expect(selected.x).toBeCloseTo(x - 0.9);
  expect(state.ball.ownerId).toBe(20);
});

test('each new rival carrier selects the closest home outfielder, and X holds until then', () => {
  const state = inPlay(createMatch(preview));
  const run = createRunner(state);
  /** @param {number} ownerId */
  const closestTo = (ownerId) => {
    const { x, y } = state.players[ownerId];
    const gap = (/** @type {{x:number, y:number}} */ p) => Math.hypot(p.x - x, p.y - y);
    return state.players
      .filter((p) => p.team === 'home' && p.role !== 'keeper')
      .reduce((a, b) => (gap(b) < gap(a) ? b : a)).id;
  };
  /** @param {number} ownerId */
  const give = (ownerId) => {
    const { x, y } = state.players[ownerId];
    state.ball = { ownerId, x, y };
    const closest = closestTo(ownerId);
    run(17, idle);
    expect(state.defenderOrder[0]).toBe(closest);
    return closest;
  };
  const first = give(20);
  switchDefender(state);
  const chosen = state.defenderOrder[0];
  expect(chosen).not.toBe(first);
  run(200, idle);
  expect(state.defenderOrder[0]).toBe(chosen);
  // A pass across the pitch.
  expect(give(12)).not.toBe(chosen);
});

test('practice plays 90 minutes in two real minutes when nothing stops play', () => {
  const first = clearRivals(createMatch(preview));
  const run = createRunner(first);
  expect(first.half).toBe('1st');
  first.tick = 3599; // one tick before 45′
  run(1000 / 60, idle);
  expect(first).toMatchObject({ tick: 3600, half: '2nd', controlledId: 20 });
  expect(first.ball).toEqual({ ownerId: 20, x: 52.5, y: 34 });
  expect(elapsedSeconds(first)).toBe(45 * 60);

  const second = clearRivals(createMatch(preview));
  const finish = createRunner(second);
  second.half = '2nd';
  second.halfStartTick = 3600;
  second.tick = 7199; // one tick before 90′
  finish(1000 / 60, right);
  expect(second.half).toBe('FT');
  expect(elapsedSeconds(second)).toBe(90 * 60);
  expect(canCommand(second)).toBe(false);
  const final = snapshot(second);
  // Nothing moves after the final whistle, and there is no extra time.
  expect(finish(60000, right)).toEqual([]);
  expect(second).toEqual(final);
});

test('teammates outrun a carrier with the ball to offer a pass', () => {
  const state = clearRivals(createMatch(preview));
  const carrier = state.players[state.controlledId];
  const mates = state.players.filter(
    (p) => p.team === 'home' && p !== carrier && p.role !== 'keeper',
  );
  const before = new Map(mates.map((p) => [p.id, p.x]));
  const start = carrier.x;
  createRunner(state)(2000, right);
  // The carrier covers 12 m in 2 s at 6 m/s; supporting runners move at 7.5 m/s.
  const carried = carrier.x - start;
  expect(carried).toBeCloseTo(12);
  const fastest = Math.max(...mates.map((p) => p.x - (before.get(p.id) ?? p.x)));
  expect(fastest).toBeGreaterThan(carried);
  expect(fastest).toBeLessThanOrEqual(15.01);
});

test('forwards and midfielders run ahead of the carrier and defenders stay to cover', () => {
  const state = clearRivals(createMatch(preview));
  const carrier = state.players.find((p) => p.team === 'home' && p.role === 'defender');
  if (!carrier) throw new Error('Missing defender');
  state.controlledId = carrier.id;
  state.ball = { ownerId: carrier.id, x: carrier.x, y: carrier.y };
  createRunner(state)(6000, right);
  const lead = (/** @type {string} */ role) =>
    state.players
      .filter((p) => p.team === 'home' && p.role === role && p !== carrier)
      .map((p) => p.x - carrier.x);
  for (const metres of [...lead('forward'), ...lead('midfielder')])
    expect(metres).toBeGreaterThan(5);
  for (const metres of lead('defender')) expect(metres).toBeLessThan(0);
});

test('a marker gives way to a teammate running past him, without stacking on him', () => {
  const state = clearRivals(createMatch(preview));
  const carrier = state.players[state.controlledId];
  const runner = state.players.find(
    (p) => p.team === 'home' && p.role === 'forward' && p !== carrier,
  );
  const marker = state.players.find((p) => p.team === 'away' && p.role === 'defender');
  if (!runner || !marker) throw new Error('Missing runner or marker');
  Object.assign(runner, { x: carrier.x - 4 });
  Object.assign(marker, { x: runner.x + 7, y: runner.y + 0.5 });
  const run = createRunner(state);
  let closest = Infinity;
  for (let i = 0; i < 40; i++) {
    run(100, right);
    closest = Math.min(closest, Math.hypot(runner.x - marker.x, runner.y - marker.y));
  }
  expect(runner.x).toBeGreaterThan(marker.x);
  expect(closest).toBeGreaterThan(5);
});
