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
  expect(players[9]).toMatchObject({
    team: 'RIV',
    player: { number: 10, name: 'Gallardo' },
    portrait: {
      src: '/players/river/gallardo/head.png',
      turn: '/players/river/gallardo/turn.png',
    },
    animations: {
      receive: { src: '/players/river/gallardo/receive.webp', frames: 6 },
      tackle: { src: '/players/river/gallardo/tackle.webp', frames: 6, view: 'side' },
      block: { src: '/players/river/gallardo/block.webp', frames: 6, view: 'side' },
    },
  });
  expect(players[20]).toMatchObject({
    team: 'BOC',
    player: { number: 10, name: 'Riquelme' },
    runner: {
      front: '/players/boca/riquelme/run-front.webp',
      side: '/players/boca/riquelme/run-side.webp',
    },
    animations: {
      pass: { src: '/players/boca/riquelme/pass-ground.webp' },
      dribble: { src: '/players/boca/riquelme/dribble.webp', view: 'side' },
      shoot: { src: '/players/boca/riquelme/shoot.webp' },
    },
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
  expect(players[2]).toMatchObject({
    team: 'RIV',
    player: { number: 3, name: 'Sorín' },
    runner: {
      front: '/players/river/sorin/run-front.webp',
      side: '/players/river/sorin/run-side.webp',
    },
    animations: {
      receive: { src: '/players/river/sorin/receive.webp', frames: 6 },
      tackle: { src: '/players/river/sorin/tackle.webp', frames: 6, view: 'side' },
    },
  });
  expect(players[13].player).toEqual({ number: 3, name: 'Bermúdez' });
  expect(players[13].captain).toBe(true);
  expect(players[6]).toMatchObject({
    player: { number: 7, name: 'Salas' },
    body: { shoulders: 1.04, torso: 0.95, muscle: 1.09 },
    runner: {
      front: '/players/river/salas/run-front.png',
      side: '/players/river/salas/run-side.png',
    },
    portrait: { src: '/players/river/salas/head.png', turn: '/players/river/salas/turn.png' },
    captain: false,
    river97: 'short',
    strideMetres: 4.4 / 0.9,
  });
  expect(players[10]).toMatchObject({
    player: { number: 11, name: 'Berti' },
    portrait: { src: '/players/river/berti/head.png', turn: '/players/river/berti/turn.png' },
    river97: 'short',
  });
  expect(players[17]).toMatchObject({ team: 'BOC', player: { number: 7 }, portrait: 'rivera' });
  // River outfielders without their own sheets run with Francescoli's, at its stride.
  expect(players[5]).toMatchObject({
    portrait: 'luna',
    strideMetres: 4.4 / 0.9,
  });
  expect(players[7].shirt).toBe(kit.shirt);
  expect(players[7].portrait).toBe('rivera');
  await expect(loadAppearances([{ ...players[0], strideMetres: 0 }])).rejects.toThrow(
    'Invalid stride',
  );
});

test('team sprites respect individual River overrides', () => {
  const river = createMatch(initial);
  const francescoli = appearance(kit, river, river.players[8]);
  const gallardo = appearance(kit, river, river.players[9]);
  const sorin = appearance(kit, river, river.players[2]);
  const riverFour = river.players.find((p) => p.team === 'home' && p.number === 4);
  if (!riverFour) throw new Error('Missing River #4');
  const diaz = appearance(kit, river, riverFour);
  const riverOverrides = new Map([
    [3, sorin],
    [4, diaz],
    [10, gallardo],
  ]);
  expect(diaz).toMatchObject({
    player: { number: 4, name: 'Hernán Díaz' },
    runner: {
      front: '/players/river/diaz/run-front.webp',
      side: '/players/river/diaz/run-side.webp',
    },
    animations: {
      tackle: { src: '/players/river/diaz/tackle.webp', frames: 6, view: 'side' },
    },
  });
  const riquelme = appearance(kit, river, river.players[20]);
  const burgos = appearance(kit, river, river.players[0]);
  const salas = appearance(kit, river, river.players[6]);
  expect(burgos.runner).toBeUndefined();
  expect(burgos.animations).toEqual({});
  expect(salas.runner?.front).toBe('/players/river/salas/run-front.png');
  expect(salas.animations.pass?.src).toBe('/players/river/salas/pass-ground.png');
  expect(salas.animations.dribble).toBeUndefined();

  const bayKit = selectKit('');
  const bay = createMatch({ ...preview, player: bayKit.player });
  for (const { uniform, match } of [
    { uniform: kit, match: river },
    { uniform: bayKit, match: bay },
  ]) {
    for (const player of match.players) {
      const design = appearance(uniform, match, player);
      if (design.team === 'RIV' && (player.number === 1 || player.number === 7)) continue;
      const riverSprites = riverOverrides.get(player.number) ?? francescoli;
      const shared =
        design.team === 'BOC' ? riquelme : design.team === 'RIV' ? riverSprites : undefined;
      expect(design.runner).toEqual(shared?.runner);
      expect(design.animations).toEqual(shared?.animations ?? {});
      expect(design.player).toEqual({ number: player.number, name: player.name });
    }
  }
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
