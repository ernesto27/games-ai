import { expect, test } from 'vitest';
import { preview } from '../src/match.js';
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
