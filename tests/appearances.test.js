import { expect, test } from 'vitest';
import { appearance, loadAppearances } from '../src/appearances.js';
import { selectKit } from '../src/kits.js';
import { preview } from '../src/match.js';
import { createMatch } from '../src/simulation.js';
import { checkEncounter, commands, finishEncounter } from '../src/encounters.js';
import { sequence } from '../src/director.js';

const kit = selectKit('?kit=river');
const initial = { ...preview, player: kit.player, home: { ...preview.home, name: kit.team } };

test('equal numbers on opposing teams have independent portraits and uniforms', async () => {
  const match = createMatch(initial);
  const players = match.players.map((player) => appearance(kit, match, player));
  expect(players[0]).toMatchObject({
    player: { number: 1, name: 'Burgos' },
    portrait: { src: '/players/river/burgos/head.png', turn: '/players/river/burgos/turn.png' },
    river97: 'keeper',
  });
  expect(players[8]).toMatchObject({
    player: { number: 9, name: 'Francescoli' },
    captain: true,
    portrait: {
      src: '/players/river/francescoli/head.png',
      turn: '/players/river/francescoli/turn.png',
    },
  });
  expect(players[19].captain).toBe(false);
  expect(players[9]).toMatchObject({ team: 'RIV', portrait: 'luna', player: { number: 10 } });
  expect(players[20]).toMatchObject({
    team: 'BOC',
    player: { number: 10, name: 'Riquelme' },
    portrait: {
      src: '/players/boca/riquelme/head.png',
      turn: '/players/boca/riquelme/turn.png',
    },
  });
  expect(players[11]).toMatchObject({
    team: 'BOC',
    player: { name: 'Córdoba' },
    portrait: 'luna',
    shirt: '#ffb428',
    band: false,
  });
  expect(players[12]).toMatchObject({
    team: 'BOC',
    player: { number: 2, name: 'Ibarra' },
    shirt: '#1f3c9f',
    sash: '#f7c21b',
    band: true,
  });
  expect(players[13].captain).toBe(true);
  expect(players[6]).toMatchObject({
    player: { number: 7, name: 'Salas' },
    runner: {
      front: '/players/river/salas/run-front.png',
      side: '/players/river/salas/run-side.png',
    },
    portrait: { src: '/players/river/salas/head.png', turn: '/players/river/salas/turn.png' },
    captain: false,
    river97: 'short',
    strideMetres: 4.4,
  });
  expect(players[10]).toMatchObject({
    player: { number: 11, name: 'Berti' },
    portrait: { src: '/players/river/berti/head.png', turn: '/players/river/berti/turn.png' },
    river97: 'short',
  });
  expect(players[17]).toMatchObject({ team: 'BOC', player: { number: 7 }, portrait: 'rivera' });
  expect(players[5]).toMatchObject({
    portrait: 'luna',
    animations: {},
    strideMetres: kit.strideMetres,
  });
  expect(players[7].shirt).toBe(kit.shirt);
  expect(players[7].portrait).toBe('rivera');
  await expect(loadAppearances([{ ...players[0], strideMetres: 0 }])).rejects.toThrow(
    'Invalid stride',
  );
});

test('the passer keeps the kick and the receiver gets the last clip and control', () => {
  const match = createMatch(initial);
  checkEncounter(match, true);
  finishEncounter(match, commands[1], 7);
  if (!match.lastAction) throw new Error('Missing pass');
  const script = sequence(match.lastAction, match.players);
  expect(script.actorId).toBe(9);
  expect(script.clips.map((c) => c.playerId)).toEqual([9, 9, 9, 7]);
  expect(match.controlledId).toBe(7);
});
