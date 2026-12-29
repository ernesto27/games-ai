import { expect, test } from 'vitest';
import { positionTeams } from '../src/ai.js';
import { preview } from './fixture.js';
import { createMatch, createRunner, elapsedSeconds, snapshot } from '../src/simulation.js';

test('two teams finish without input and do not run past full time', () => {
  const match = createMatch(preview, 42, 'normal');
  const run = createRunner(match);
  run(300000, () => {
    throw new Error('AI requested keyboard input');
  });
  expect(elapsedSeconds(match)).toBe(90 * 60);
  expect(match.ai?.finished).toBe(true);
  expect(match.encounter).toBeNull();
  const final = snapshot(match);
  run(2000);
  expect(match).toEqual(final);
});

for (const level of /** @type {const} */ (['easy', 'normal', 'hard'])) {
  test(`both teams play and replay deterministically on ${level}`, () => {
    const match = createMatch(preview, 1, level);
    const replay = snapshot(match);
    createRunner(match)(300000);
    const run = createRunner(replay);
    for (let i = 0; i < 1500; i++) run(200);
    expect(match.ai?.finished).toBe(true);
    expect(replay).toEqual(match);
    for (const side of /** @type {const} */ (['home', 'away'])) {
      expect(match.ai?.[side].passes).toBeGreaterThan(0);
      expect(match.ai?.[side].shots).toBeGreaterThan(0);
    }
    for (const p of match.players) {
      expect(p.energy).toBeGreaterThanOrEqual(0);
      expect(p.energy).toBeLessThanOrEqual(p.capacity);
      expect(p.moving).toBe(false);
    }
  });
}

/** Start tactical scenarios in open play, outside the kickoff pause.
 * @param {number} seed */
function openPlay(seed) {
  const match = createMatch(preview, seed, 'normal');
  if (match.ai) match.ai.stop = null;
  return match;
}

test('a keeper collects a nearby loose ball and distributes it', () => {
  const match = openPlay(9);
  match.ball = { x: 8, y: 34, ownerId: null };
  const run = createRunner(match);
  run(500);
  expect(match.ball.ownerId).toBe(0);
  run(1100);
  expect(match.lastAction?.action).toBe('Pass');
  expect(match.ai?.home.passes).toBe(1);
});

test('tired players recover while a fresh teammate presses', () => {
  const match = openPlay(7);
  const tired = match.players[20];
  tired.energy = 10;
  match.players[17].x = 60;
  createRunner(match)(100);
  expect(tired.energy).toBeGreaterThan(10);
  expect(match.ai?.targets[tired.id].speed).toBe(2);
  expect(match.ai?.targets[17].speed).toBe(8);
});

test('teams chase a deficit and protect a lead in the final third', () => {
  const match = openPlay(9);
  match.tick = 60 * 60 * 2;
  const behind = snapshot(match);
  const ahead = snapshot(match);
  behind.away.score++;
  ahead.home.score++;
  for (const m of [behind, match, ahead]) createRunner(m)(20);
  expect(behind.players[5].x).toBeGreaterThan(behind.players[5].anchor.x);
  const x = match.ai?.targets[5].x ?? 0;
  expect(behind.ai?.targets[5].x).toBeGreaterThan(x);
  expect(ahead.ai?.targets[5].x).toBeLessThan(x);
});

test('defenders hold the box edge and one alone marks a carrier approaching goal', () => {
  const match = createMatch(preview); // practice: the CPU runs Boca
  const cpu = match.cpu;
  if (!cpu) throw new Error('Expected the practice CPU');
  const carrier = match.players[20]; // Boca #10
  Object.assign(carrier, { x: 23, y: 33 });
  match.ball = { ownerId: carrier.id, x: 23, y: 33 };
  match.defenderOrder = [6]; // the user steers home #7
  const targets = positionTeams(match, cpu);
  /** @param {typeof carrier} p */
  const gap = (p) => Math.hypot(targets[p.id].x - carrier.x, targets[p.id].y - carrier.y);
  const defenders = match.players.filter((p) => p.team === 'home' && p.role === 'defender');
  // One player stands 3 m goal-side of the carrier, on the line to the centre of goal.
  const toGoal = { x: 0 - carrier.x, y: 34 - carrier.y };
  const toGoalMetres = Math.hypot(toGoal.x, toGoal.y);
  const goalSide = {
    x: carrier.x + (toGoal.x / toGoalMetres) * 3,
    y: carrier.y + (toGoal.y / toGoalMetres) * 3,
  };
  const pressers = match.players.filter((p) => p.team === 'home' && targets[p.id].pressing);
  expect(pressers).toHaveLength(1);
  expect(targets[pressers[0].id].x).toBeCloseTo(goalSide.x);
  expect(targets[pressers[0].id].y).toBeCloseTo(goalSide.y);
  expect(gap(pressers[0])).toBeCloseTo(3);
  // The rest hold the edge of the box instead of dropping onto the goal line.
  for (const p of defenders) {
    if (!targets[p.id].pressing) expect(targets[p.id].x).toBeGreaterThanOrEqual(16);
  }
  // The user steers #7 himself, so a teammate does the marking.
  expect(targets[6].pressing).toBe(false);
});

test("the user's teammates block the way to goal instead of chasing from behind", () => {
  const match = createMatch(preview);
  const { cpu, players } = match;
  if (!cpu) throw new Error('Missing practice CPU');
  const at = (/** @type {number} */ id, /** @type {number} */ x) =>
    Object.assign(players[id], { x, y: 34 });
  for (const p of players) Object.assign(p, { x: 5, y: p.id });
  const carrier = at(20, 60);
  match.ball = { ownerId: carrier.id, x: carrier.x, y: carrier.y };
  match.controlledId = carrier.id;
  // The user steers #9. #7 was just passed; #8 is a little further off, but still in front.
  match.defenderOrder = [8];
  at(6, 65);
  at(7, 50);
  const targets = positionTeams(match, cpu);
  expect(targets[6].pressing).toBe(false);
  expect(targets[7]).toMatchObject({ x: 57, y: 34, pressing: true });
  // With everyone beaten, whoever goes still heads for the goal side.
  at(7, 80);
  for (const p of players) if (p.team === 'home' && p.role !== 'keeper') p.x = Math.max(p.x, 65);
  expect(positionTeams(match, cpu)[6]).toMatchObject({ x: 57, y: 34, pressing: true });
});

test('an AI carrier out of energy still passes instead of holding the ball', () => {
  const match = createMatch(preview, 1, 'normal');
  const run = createRunner(match);
  while (match.ball.ownerId === null || match.ai?.stop) run(1000 / 60);
  const carrier = match.players[match.ball.ownerId];
  carrier.energy = 0;
  // Running keeps him at zero, so he never recovers the 4 energy a full pass costs.
  for (let frame = 0; frame < 4 * 60 && match.lastAction?.actorId !== carrier.id; frame++)
    run(1000 / 60);
  expect(match.lastAction).toMatchObject({ action: 'Pass', actorId: carrier.id });
});
