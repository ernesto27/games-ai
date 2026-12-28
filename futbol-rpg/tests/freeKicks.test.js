import { expect, test } from 'vitest';
import { sequence } from '../src/director.js';
import { commands, finishEncounter, forceFoul } from '../src/encounters.js';
import { preview } from '../src/match.js';
import { createMatch, createRunner } from '../src/simulation.js';

const command = (/** @type {string} */ name) => {
  const found = commands.find((c) => c.name === name);
  if (!found) throw new Error('Missing ' + name);
  return found;
};

/** One dribble at a rival two metres away, with everyone else out of the way.
 * @param {{seed:number, carrierId:number, tacklerId:number, x:number}} duel */
function dribble({ seed, carrierId, tacklerId, x }) {
  // Neighbouring seeds open on nearly the same draw, so spread them out.
  const match = createMatch(preview, seed * 7919);
  match.kickoffPass = false;
  const carrier = match.players[carrierId];
  const tackler = match.players[tacklerId];
  for (const p of match.players) if (p.role !== 'keeper') p.x = 30;
  Object.assign(carrier, { x, y: 34 });
  Object.assign(tackler, { x: x + 2, y: 34 });
  match.controlledId = carrierId;
  match.ball = { ownerId: carrierId, x, y: 34 };
  match.encounter = { defenderIds: [tacklerId], manual: false };
  expect(finishEncounter(match, command('Dribble'))).toBe(true);
  return { match, carrier, tackler };
}

test.each([
  { team: 'home', carrierId: 9, tacklerId: 14 },
  { team: 'away', carrierId: 20, tacklerId: 4 },
])('about a quarter of the lost $team dribbles are fouls that return the ball', (duel) => {
  let tackled = 0;
  let fouls = 0;
  for (let seed = 1; seed <= 600; seed++) {
    const { match, carrier, tackler } = dribble({ ...duel, seed, x: 60 });
    const action = match.lastAction;
    if (action?.outcome !== 'Tackled') {
      expect(action?.foul).toBeUndefined();
      continue;
    }
    tackled++;
    if (!action.foul) {
      expect(match.ball.ownerId).toBe(tackler.id);
      continue;
    }
    fouls++;
    expect(match.ball).toEqual({ ownerId: carrier.id, x: 60, y: 34 });
    expect(match.controlledId).toBe(carrier.id);
    expect(Math.hypot(tackler.x - carrier.x, tackler.y - carrier.y)).toBeCloseTo(9.15);
    // Only the user has a choice to make.
    expect(match.freeKick).toBe(duel.team === 'home');
    expect(match.encounter !== null).toBe(duel.team === 'home');
  }
  expect(tackled).toBeGreaterThan(100);
  expect(fouls / tackled).toBeGreaterThan(0.18);
  expect(fouls / tackled).toBeLessThan(0.38);
});

test('a lost dribble in the area is never a foul, as penalties do not exist yet', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const { match } = dribble({ seed, carrierId: 9, tacklerId: 14, x: 95 });
    expect(match.lastAction?.foul).toBeUndefined();
    expect(match.freeKick).toBe(false);
  }
});

test('the user must pass or shoot from a free kick, and then plays on', () => {
  for (const name of ['Pass', 'Shoot']) {
    const match = createMatch(preview);
    forceFoul(match, 'home');
    expect(match.lastAction).toMatchObject({ outcome: 'Tackled', foul: true });
    expect(finishEncounter(match, null)).toBe(false);
    expect(finishEncounter(match, command('Dribble'))).toBe(false);
    expect(match.freeKick).toBe(true);
    expect(finishEncounter(match, command(name))).toBe(true);
    expect(match.freeKick).toBe(false);
  }
});

test('a fouled rival waits a second and plays on by himself', () => {
  const match = createMatch(preview);
  forceFoul(match, 'away');
  expect(match.encounter).toBeNull();
  const taker = match.players[match.controlledId];
  expect(taker.team).toBe('away');
  const { x } = taker;
  const run = createRunner(match);
  run(900);
  expect(taker.x).toBe(x);
  run(600);
  expect(taker.x).not.toBe(x);
});

test('the referee whistles after the tackle, where there are drawings of him', () => {
  const match = createMatch(preview);
  forceFoul(match, 'home');
  const { lastAction } = match;
  if (!lastAction) throw new Error('Missing foul');
  const scenes = (/** @type {boolean} */ referee) =>
    sequence(lastAction, match.players, { slide: () => true, referee }).clips;
  expect(scenes(true).map((c) => c.scene)).toEqual(['slide', 'whistle']);
  expect(scenes(true).at(-1)?.durationMs).toBeCloseTo(1500);
  expect(scenes(false).map((c) => c.scene)).toEqual(['slide']);
  expect(sequence(lastAction, match.players).call).toBe('Free kick');
  const inArea = createMatch(preview);
  forceFoul(inArea, 'home', true);
  if (!inArea.lastAction) throw new Error('Missing penalty');
  expect(sequence(inArea.lastAction, inArea.players).call).toBe('Penalty');
});
