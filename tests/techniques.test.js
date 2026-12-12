import { expect, test } from 'vitest';
import { preview } from '../src/match.js';
import { createMatch, createRunner, newAttack, snapshot } from '../src/simulation.js';
import { checkEncounter, commands, finishEncounter } from '../src/encounters.js';
import { playback, sequence } from '../src/director.js';
import { specials } from '../src/techniques.js';

const [step, thread, drive, twin] = specials;

test('invalid partners and insufficient energy leave the entire pending decision intact', () => {
  const match = createMatch(preview);
  const partner = match.players[6];
  const carrier = match.players[9];
  checkEncounter(match, true);
  /** @param {number} [id] */
  function rejected(id) {
    const before = snapshot(match);
    expect(finishEncounter(match, twin, id)).toBe(false);
    expect(match).toEqual(before);
  }
  for (const id of [undefined, 9, 0, 8, 17, 99]) rejected(id);
  partner.x = 27.49;
  rejected(6);
  partner.x = 27.5;
  partner.energy = 9;
  rejected(6);
  partner.energy = 10;
  carrier.energy = 29;
  rejected(6);
  carrier.energy = 30;
  expect(finishEncounter(match, twin, 6)).toBe(true);
  expect([carrier.energy, partner.energy]).toEqual([0, 0]);
});

test('Twin Arc and Sky Wall charge once even when skipped or confirmed twice', () => {
  const match = createMatch(preview);
  checkEncounter(match, true);
  expect(finishEncounter(match, twin, 6)).toBe(true);
  expect([9, 6, 11].map((id) => match.players[id].energy)).toEqual([48, 90, 86]);
  const result = match.lastAction;
  if (!result) throw new Error('Expected shot');
  expect(result).toMatchObject({
    technique: 'Twin Arc',
    partnerId: 6,
    counter: { title: 'Sky Wall', playerId: 11 },
    outcome: 'Saved',
  });
  const saved = snapshot(match);
  const script = sequence(result, match.players);
  expect(script.clips.map((c) => c.scene)).toEqual([
    'closeup',
    'link',
    'strike',
    'flight',
    'counter',
    'goalmouth',
  ]);
  expect(script.clips[1].number).toBe(7);
  const movie = playback(script);
  movie.advance(900);
  expect(movie.frame?.scene).toBe('link');
  movie.skip();
  expect(finishEncounter(match, twin, 6)).toBe(false);
  expect(match).toEqual(saved);
});

test('a blocked special never reaches the keeper and exhausted opponents cannot counter', () => {
  const match = createMatch(preview, 1900);
  checkEncounter(match, true);
  finishEncounter(match, drive);
  expect(match.lastAction?.outcome).toBe('Blocked');
  expect(match.lastAction?.counter).toBeUndefined();
  expect(match.players[11].energy).toBe(100);
  newAttack(match);
  match.players[11].energy = 13;
  match.players[9].x = 96;
  checkEncounter(match, true);
  finishEncounter(match, drive);
  expect(match.lastAction?.faced).toEqual([11]);
  expect(match.lastAction?.counter).toBeUndefined();
  expect(match.players[11].energy).toBe(13);
});

test('only the first eligible opponent uses Iron Slide, before their own duel', () => {
  const match = createMatch(preview);
  for (const id of [12, 13, 14]) Object.assign(match.players[id], { x: 54 + (id - 12), y: 34 });
  match.players[12].energy = 9;
  checkEncounter(match, false);
  finishEncounter(match, step);
  const result = match.lastAction;
  if (!result) throw new Error('Expected dribble');
  expect(result.counter).toEqual({ title: 'Iron Slide', playerId: 13 });
  expect([9, 12, 13, 14].map((id) => match.players[id].energy)).toEqual([62, 9, 90, 100]);
  expect(
    sequence(result, match.players)
      .clips.slice(1, 4)
      .map((c) => [c.scene, c.number]),
  ).toEqual([
    ['duel', 2],
    ['counter', 3],
    ['duel', 3],
  ]);
});

test('role restrictions and pass targets are checked before special moves spend energy', () => {
  const match = createMatch(preview);
  match.controlledId = 6;
  match.ball.ownerId = 6;
  checkEncounter(match, true);
  expect(finishEncounter(match, drive)).toBe(false);
  expect(finishEncounter(match, thread, 11)).toBe(false);
  expect(finishEncounter(match, thread, 9)).toBe(true);
  expect(match.players[6].energy).toBe(88);
  expect(match.ball.ownerId).toBe(9);
});

test('specials improve contested odds without guaranteeing a win over 2000 paired seeds', () => {
  /** @param {typeof commands[number]} choice */
  function rate(choice) {
    const m = createMatch(preview);
    let wins = 0;
    for (let i = 0; i < 2000; i++) {
      newAttack(m);
      m.randomState = Math.imul(i, 2654435761) >>> 0;
      for (const p of m.players) p.energy = 100;
      if (choice.name === 'Shoot') {
        m.players[9].x = 85;
        m.players[6].x = 70;
      } else Object.assign(m.players[12], { x: choice.name === 'Pass' ? 45 : 54, y: 34 });
      checkEncounter(m, true);
      finishEncounter(m, choice, 6);
      if (['Beat tackle', 'Goal', 'Pass complete'].includes(m.lastAction?.outcome ?? '')) wins++;
    }
    return wins / 2000;
  }
  const [dribble, pass, shoot, ghost, laser, comet, arc] = commands.map(rate);
  for (const [base, boost] of [
    [dribble, ghost],
    [pass, laser],
    [shoot, comet],
    [comet, arc],
  ]) {
    expect(boost - base).toBeGreaterThan(0.08);
    expect(boost - base).toBeLessThan(0.19);
    expect(boost).toBeLessThan(0.75);
  }
});

test('AI specials are optional and replay identically at different playback rates', () => {
  const m = createMatch(preview, 1, 'normal');
  if (!m.ai) throw new Error('Missing AI');
  m.ai.techniques = true;
  const replay = snapshot(m);
  createRunner(m)(360000);
  const run = createRunner(replay);
  for (let i = 0; i < 1800; i++) run(200);
  expect(m.ai.finished).toBe(true);
  expect(m.ai.log.join(' ')).toContain('Ghost Step vs Iron Slide');
  expect(m.players.every((p) => p.energy >= 0)).toBe(true);
  expect(replay).toEqual(m);
});
