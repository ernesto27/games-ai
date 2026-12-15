import { expect, test } from 'vitest';
import { selectKit } from '../src/kits.js';
import { preview } from '../src/match.js';
import { validatePlayers } from '../src/players.js';
import { createMatch, createRunner } from '../src/simulation.js';

const kit = selectKit('?kit=river');
const river = {
  ...preview,
  player: kit.player,
  home: { ...preview.home, name: kit.team, formation: kit.formation },
};

test('players.json names each player and overrides his role ratings', () => {
  const match = createMatch(river);
  const astrada = match.players[4];
  expect(astrada).toMatchObject({ name: 'Astrada', number: 5, role: 'midfielder' });
  expect(astrada.skills.tackle).toBe(86);
  const gallardo = match.players[9];
  expect(gallardo).toMatchObject({ name: 'Gallardo', number: 10 });
  expect(gallardo.skills.pass).toBe(88);
  // An outfield player keeps his role's save rating when the file leaves it out.
  expect(gallardo.skills.save).toBe(preview.ratings.midfielder.save);
  expect(match.players[20]).toMatchObject({ name: 'Riquelme', role: 'midfielder' });
  expect(match.players[20].skills.dribble).toBe(90);
});

test('a team without data plays with role ratings and role names', () => {
  const formation = /** @type {import('../src/formations.js').Formation} */ ('4-3-3');
  const match = createMatch({ ...preview, away: { ...preview.away, name: 'TST', formation } });
  const rival = match.players[14]; // TST #4
  expect(rival.skills).toEqual(preview.ratings.defender);
  expect(rival.name).toBe('Defender');
});

test('invalid entries in players.json stop with a clear message', () => {
  expect(() => validatePlayers({ RIV: { 5: { skills: { tackle: 120 } } } })).toThrow(
    'RIV #5 tackle must be 0–100',
  );
  expect(() => validatePlayers({ RIV: { 5: { skills: { speed: 80 } } } })).toThrow(
    'unknown skill "speed"',
  );
});

test("a substitute brings his own ratings, not the outgoing player's", () => {
  const match = createMatch(river, 3, 'normal');
  const run = createRunner(match);
  for (let i = 0; i < 4000 && match.half !== '2nd'; i++) run(250);
  expect(match.half).toBe('2nd');
  const substitutes = match.players.filter((p) => p.team === 'home' && p.number >= 12);
  expect(substitutes).toHaveLength(1);
  const [sub] = substitutes;
  expect(sub.skills).toEqual(preview.ratings[sub.role]);
});
