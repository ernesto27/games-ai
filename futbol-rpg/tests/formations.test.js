import { expect, test } from 'vitest';
import { defaultLineups, formations, kickoffNumber, lineups } from '../src/formations.js';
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

test('every shape has one keeper and every lineup fills it with shirts 1–11', () => {
  for (const shape of Object.values(formations)) {
    expect(Object.keys(shape)).toHaveLength(11);
    expect(Object.values(shape).filter((p) => p.role === 'keeper')).toHaveLength(1);
  }
  const all = [
    ...Object.entries(defaultLineups),
    ...Object.values(lineups).flatMap((team) => Object.entries(team)),
  ];
  for (const [formation, lineup] of all) {
    const shape = formations[/** @type {keyof typeof formations} */ (formation)];
    expect(Object.keys(lineup).sort()).toEqual(Object.keys(shape).sort());
    expect(Object.values(lineup).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(Object.values(lineup)).toContain(kickoffNumber);
  }
});

test('River lines up its 1997 4-4-2 against the default 4-3-3', () => {
  expect(kit.formation).toBe('4-4-2');
  const match = createMatch(river);
  /** @param {'home'|'away'} team */
  const shape = (team) =>
    ['defender', 'midfielder', 'forward']
      .map((role) => match.players.filter((p) => p.team === team && p.role === role).length)
      .join('-');
  expect(shape('home')).toBe('4-4-2');
  expect(shape('away')).toBe('4-3-3');
  // IDs follow shirt numbers, whatever the shape.
  for (const p of match.players) expect(p.id).toBe(p.number - 1 + (p.team === 'away' ? 11 : 0));
  const byNumber = (/** @type {number} */ n) => match.players[n - 1];
  expect(byNumber(3)).toMatchObject({ name: 'Sorín', role: 'defender', anchor: { x: 21, y: 9 } });
  expect(byNumber(4)).toMatchObject({ role: 'defender', anchor: { x: 21, y: 59 } });
  expect(byNumber(11)).toMatchObject({
    name: 'Berti',
    role: 'midfielder',
    anchor: { x: 36, y: 10 },
  });
  expect(byNumber(10)).toMatchObject({ name: 'Gallardo', role: 'midfielder' });
  expect(byNumber(7)).toMatchObject({ name: 'Salas', role: 'forward', anchor: { x: 50, y: 29 } });
  expect(byNumber(9)).toMatchObject({ name: 'Francescoli', role: 'forward' });
});

test('Gallardo starts on the centre spot and takes every River kickoff from midfield', () => {
  const match = createMatch(river);
  const gallardo = match.players[kickoffNumber - 1];
  expect(gallardo).toMatchObject({ number: 10, x: 52.5, y: 34, anchor: { x: 34, y: 27 } });
  expect(match.ball).toEqual({ ownerId: gallardo.id, x: 52.5, y: 34 });
  placeKickoff(match, 'away');
  expect(match.ball.ownerId).toBe(gallardo.id + 11);
  placeKickoff(match, 'home');
  expect(match.ball).toEqual({ ownerId: gallardo.id, x: 52.5, y: 34 });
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
