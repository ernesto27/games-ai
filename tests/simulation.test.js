import { checkEncounter, finishEncounter, commands } from '../src/encounters.js';
import { expect, test } from 'vitest';
import { preview } from '../src/match.js';
import { createMatch, createRunner, elapsedSeconds, snapshot } from '../src/simulation.js';

const right = () => ({ x: 1, y: 0 });
const left = () => ({ x: -1, y: 0 });
const idle = () => ({ x: 0, y: 0 });

/** Park the rivals by the far touchline so tests about the clock, energy and replays
 * are not interrupted by a defender closing in.
 * @param {ReturnType<typeof createMatch>} state */
function clearRivals(state) {
  for (const p of state.players.filter((p) => p.team === 'away')) {
    p.anchor = { x: 104, y: p.anchor.y };
    Object.assign(p, { x: 104 });
  }
  return state;
}

test('the clock advances in whole ticks and possession follows actual movement', () => {
  const state = clearRivals(createMatch(preview));
  const run = createRunner(state);
  expect(state.players.filter((p) => p.team === 'home')).toHaveLength(11);
  expect(state.players.filter((p) => p.team === 'away')).toHaveLength(11);
  run(10, right);
  expect(state.tick).toBe(0);
  expect(run(990, right)).toEqual([{ tick: 1, type: 'started', playerId: state.controlledId }]);
  const player = state.players[state.controlledId];
  expect(player.x).toBeCloseTo(61.5);
  expect(state.ball).toEqual({ ownerId: player.id, x: player.x, y: player.y });
  expect(elapsedSeconds(state)).toBe(preview.seconds + 1);
  expect(player.energy).toBe(76);
  run(2000, idle);
  expect(player.energy).toBe(78);
  run(10000, () => ({ x: -1, y: 0 }));
  expect(player.x).toBe(0);
  expect(player.moving).toBe(false);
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
  expect(run(2000, idle).map((e) => [e.type, e.tick])).toEqual([
    ['stopped', 61],
    ['recovered', 120],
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
  expect(state.ball.x).toBe(62);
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
  const state = createMatch(preview);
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

test('when a rival holds the ball, both formations shift toward it and settle', () => {
  const state = createMatch(preview);
  Object.assign(state.players[20], { x: 80, y: 12 });
  state.ball = { ownerId: 20, x: 80, y: 12 };
  const start = snapshot(state);
  const run = createRunner(state);
  run(5000, idle);
  for (const id of [1, 13]) {
    expect(state.players[id].x).toBeGreaterThan(start.players[id].x);
    expect(state.players[id].y).toBeLessThan(start.players[id].y);
  }
  const settled = snapshot(state);
  run(1000, idle);
  expect(state.ball.ownerId).toBe(20);
  for (const p of state.players) {
    if (p.id === state.controlledId) continue;
    expect(p.moving).toBe(false);
    expect(p.x).toBe(settled.players[p.id].x);
    expect(p.y).toBe(settled.players[p.id].y);
  }
});

test('a long frame stops on first contact and discards paused time', () => {
  const state = createMatch(preview);
  const run = createRunner(state);
  run(5000, right);
  expect(state.encounter?.defenderIds).toEqual([20]);
  const frozen = snapshot(state);
  expect(run(60000, right)).toEqual([]);
  expect(state).toEqual(frozen);
  for (const fps of [30, 60, 144]) {
    const replay = createMatch(preview);
    const advance = createRunner(replay);
    for (let frame = 0; frame < fps * 2; frame++) advance(1000 / fps, right);
    expect(replay).toEqual(frozen);
  }
  finishEncounter(state, null);
  run(17, idle);
  expect(state.tick).toBe(frozen.tick + 1);
});

test('cancel suppresses repeat encounters until separation and allows new defenders', () => {
  const state = createMatch(preview);
  const run = createRunner(state);
  for (const id of [12, 13]) Object.assign(state.players[id], { x: 51, y: 34 });
  run(17, idle);
  expect(state.encounter).toEqual({ manual: false, defenderIds: [12, 13] });
  expect(finishEncounter(state, null)).toBe(true);
  expect(finishEncounter(state, null)).toBe(false);
  run(17, idle);
  expect(state.tick).toBe(2);
  expect(state.encounter).toBeNull();
  Object.assign(state.players[14], { x: 54, y: 34 });
  run(17, idle);
  expect(state.encounter?.defenderIds).toEqual([12, 13, 14]);
  finishEncounter(state, null);
  // The nearest defender keeps pressing, so the carrier must run clear to separate.
  run(2000, left);
  expect(state.encounter).toBeNull();
  expect(state.engaged.size).toBe(0);
  const carrier = state.players[state.controlledId];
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
