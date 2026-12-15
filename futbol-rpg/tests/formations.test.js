import { expect, test } from 'vitest';
import { formations, kickoffSlot } from '../src/formations.js';
import { selectKit } from '../src/kits.js';
import { preview } from '../src/match.js';
import { createMatch, createRunner, elapsedSeconds } from '../src/simulation.js';
import { placeKickoff } from '../src/competition.js';

const kit = selectKit('?kit=river');
const river = {
  ...preview,
  player: kit.player,
  home: { ...preview.home, name: kit.team, formation: kit.formation },
};

test('every formation fields one keeper, numbers 1–11 and the #10 in the kickoff slot', () => {
  for (const slots of Object.values(formations)) {
    expect(slots).toHaveLength(11);
    expect(slots.map((s) => s.number).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(slots.filter((s) => s.role === 'keeper')).toHaveLength(1);
    expect(slots[kickoffSlot]).toMatchObject({ number: 10, role: 'forward' });
  }
});

test('River lines up 4-4-2 against the default 4-3-3', () => {
  expect(kit.formation).toBe('4-4-2');
  const match = createMatch(river);
  /** @param {'home'|'away'} team */
  const shape = (team) =>
    ['defender', 'midfielder', 'forward']
      .map((role) => match.players.filter((p) => p.team === team && p.role === role).length)
      .join('-');
  expect(shape('home')).toBe('4-4-2');
  expect(shape('away')).toBe('4-3-3');
  const byNumber = (/** @type {number} */ n) =>
    match.players.find((p) => p.team === 'home' && p.number === n);
  expect(byNumber(9)).toMatchObject({ name: 'Francescoli', role: 'forward' });
  expect(byNumber(7)).toMatchObject({ name: 'Salas', role: 'midfielder' });
  expect(byNumber(11)).toMatchObject({ name: 'Berti', role: 'midfielder' });
});

test('the 4-4-2 striker starts on the centre spot and returns there for each kickoff', () => {
  const match = createMatch(river);
  const luna = match.players[kickoffSlot];
  expect(luna).toMatchObject({ number: 10, x: 52.5, y: 34, anchor: { x: 50, y: 29 } });
  expect(match.ball).toEqual({ ownerId: kickoffSlot, x: 52.5, y: 34 });
  placeKickoff(match, 'away');
  expect(match.ball.ownerId).toBe(kickoffSlot + 11);
  placeKickoff(match, 'home');
  expect(match.ball).toEqual({ ownerId: kickoffSlot, x: 52.5, y: 34 });
});

test('a 4-4-2 against a 4-3-3 plays a full AI match', () => {
  const match = createMatch(river, 7, 'normal');
  createRunner(match)(300000, () => {
    throw new Error('AI requested keyboard input');
  });
  expect(match.ai?.finished).toBe(true);
  expect(elapsedSeconds(match)).toBe(90 * 60);
  expect(match.ai?.home.passes).toBeGreaterThan(0);
  expect(match.ai?.away.passes).toBeGreaterThan(0);
});
