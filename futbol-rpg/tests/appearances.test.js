import { expect, test } from 'vitest';
import { appearance, loadAppearances, matchArtwork } from '../src/appearances.js';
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
      tackle: { src: '/players/river/gallardo/tackle.webp', frames: 6, view: 'side' },
      block: { src: '/players/river/gallardo/block.webp', frames: 6, view: 'side' },
    },
  });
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
    goalKickAnimation: { src: '/players/boca/cordoba/goal-kick-stadium.webp' },
  });
  expect(players[12]).toMatchObject({
    team: 'BOC',
    player: { number: 2, name: 'Bermúdez' },
    captain: true,
    shirt: '#1f3c9f',
    sash: '#f7c21b',
    band: true,
  });
  expect(players[21].player).toEqual({ number: 11, name: 'Basualdo' });
  expect(players[21].captain).toBe(false);
  expect(players[6]).toMatchObject({
    player: { number: 7, name: 'Salas' },
    body: { shoulders: 1.04, torso: 0.95, muscle: 1.09 },
    portrait: { src: '/players/river/salas/head.png', turn: '/players/river/salas/turn.png' },
    captain: false,
    river97: 'short',
  });
  expect(players[10]).toMatchObject({
    player: { number: 11, name: 'Berti' },
    portrait: { src: '/players/river/berti/head.png', turn: '/players/river/berti/turn.png' },
    river97: 'short',
  });
  expect(players[17]).toMatchObject({ team: 'BOC', player: { number: 7 }, portrait: 'rivera' });
  expect(players[5].portrait).toBe('luna');
  expect(players[7].shirt).toBe(kit.shirt);
  expect(players[7].portrait).toBe('rivera');
  await expect(loadAppearances([{ ...players[0], strideMetres: 0 }])).rejects.toThrow(
    'Invalid stride',
  );
});

test('every River outfielder but Ayala, Sorín, Díaz, Astrada, Berizzo, Salas, Monserrat, Gallardo, Berti and the keeper shares the slide, beat, side run, interception, header and celebration', () => {
  const match = createMatch(initial);
  for (const player of match.players.filter(
    (p) => p.team === 'home' && ![2, 3, 4, 5, 6, 7, 8, 10, 11].includes(p.number),
  )) {
    const { receiveAnimation, slideAnimation, beatAnimation, sideRun } = appearance(
      kit,
      match,
      player,
    );
    if (player.role === 'keeper') {
      expect(receiveAnimation).toBeUndefined();
      expect(slideAnimation).toBeUndefined();
      expect(beatAnimation).toBeUndefined();
      expect(sideRun).toBeUndefined();
      expect(appearance(kit, match, player).stadiumPass).toBeUndefined();
      expect(appearance(kit, match, player).interceptAnimation).toBeUndefined();
      expect(appearance(kit, match, player).celebration).toBeUndefined();
      expect(appearance(kit, match, player).headerAnimation).toBeUndefined();
    } else {
      expect(sideRun?.src).toBe('/players/river/francescoli/run-side-stadium.webp');
      expect(appearance(kit, match, player).cornerAnimation?.src).toBe(
        '/players/river/francescoli/corner-stadium.webp',
      );
      expect(appearance(kit, match, player).stadiumPass?.src).toBe(
        '/players/river/francescoli/pass-stadium.webp',
      );
      expect(receiveAnimation).toBeUndefined();
      expect(slideAnimation?.src).toBe('/players/river/francescoli/slide-stadium.webp');
      expect(beatAnimation?.src).toBe('/players/river/francescoli/dribble-beat.webp');
      expect(appearance(kit, match, player).interceptAnimation?.src).toBe(
        '/players/river/francescoli/intercept-stadium.webp',
      );
      expect(appearance(kit, match, player).celebration?.src).toBe(
        '/players/river/francescoli/celebrate-stadium.webp',
      );
      expect(appearance(kit, match, player).headerAnimation?.src).toBe(
        '/players/river/francescoli/header-stadium.webp',
      );
    }
  }
});

test.each([
  { name: 'Ayala', team: 'home', number: 2, folder: '/players/river/ayala' },
  { name: 'Sorín', team: 'home', number: 3, folder: '/players/river/sorin' },
  { name: 'Díaz', team: 'home', number: 4, folder: '/players/river/diaz' },
  { name: 'Astrada', team: 'home', number: 5, folder: '/players/river/astrada' },
  { name: 'Berizzo', team: 'home', number: 6, folder: '/players/river/berizzo' },
  { name: 'Salas', team: 'home', number: 7, folder: '/players/river/salas' },
  { name: 'Monserrat', team: 'home', number: 8, folder: '/players/river/monserrat' },
  { name: 'Gallardo', team: 'home', number: 10, folder: '/players/river/gallardo' },
  { name: 'Berti', team: 'home', number: 11, folder: '/players/river/berti' },
  { name: 'Bermúdez', team: 'away', number: 2, folder: '/players/boca/bermudez' },
  { name: 'Arruabarrena', team: 'away', number: 3, folder: '/players/boca/arruabarrena' },
  { name: 'Ibarra', team: 'away', number: 4, folder: '/players/boca/ibarra' },
  { name: 'Serna', team: 'away', number: 5, folder: '/players/boca/serna' },
  { name: 'Samuel', team: 'away', number: 6, folder: '/players/boca/samuel' },
  { name: 'Barros Schelotto', team: 'away', number: 7, folder: '/players/boca/schelotto' },
  { name: 'Battaglia', team: 'away', number: 8, folder: '/players/boca/battaglia' },
  { name: 'Palermo', team: 'away', number: 9, folder: '/players/boca/palermo' },
  { name: 'Basualdo', team: 'away', number: 11, folder: '/players/boca/basualdo' },
])(
  '$name plays every stadium scene with his own drawings, and nobody else has them',
  ({ team, number, folder }) => {
    const match = createMatch(initial);
    const files = /** @type {const} */ ({
      sideRun: 'run-side-stadium',
      stadiumPass: 'pass-stadium',
      beatAnimation: 'dribble-beat',
      slideAnimation: 'slide-stadium',
      interceptAnimation: 'intercept-stadium',
      headerAnimation: 'header-stadium',
      stadiumShot: 'shot-stadium',
      cornerAnimation: 'corner-stadium',
      celebration: 'celebrate-stadium',
    });
    const names = /** @type {(keyof typeof files)[]} */ (Object.keys(files));
    for (const player of match.players) {
      const art = appearance(kit, match, player);
      const owner = player.team === team && player.number === number;
      for (const name of names) {
        if (owner) expect(art[name]?.src).toBe(`${folder}/${files[name]}.webp`);
        else expect(art[name]?.src ?? '').not.toContain(folder);
      }
    }
  },
);

test("Riquelme's side-on run is mirrored, and Boca's keeper has none", () => {
  const match = createMatch(initial);
  for (const player of match.players.filter(
    (p) => p.team === 'away' && [1, 10].includes(p.number),
  )) {
    const { sideRun } = appearance(kit, match, player);
    if (player.role === 'keeper') expect(sideRun).toBeUndefined();
    else {
      expect(sideRun?.src).toBe('/players/boca/riquelme/run-side-stadium.webp');
      expect(sideRun?.facesLeft).toBe(true);
    }
  }
});

test("Riquelme's pass is framed toward the left, and Boca's keeper has none", () => {
  const match = createMatch(initial);
  for (const player of match.players.filter(
    (p) => p.team === 'away' && [1, 10].includes(p.number),
  )) {
    const { stadiumPass } = appearance(kit, match, player);
    if (player.role === 'keeper') expect(stadiumPass).toBeUndefined();
    else {
      expect(stadiumPass?.src).toBe('/players/boca/riquelme/pass-stadium.webp');
      expect(stadiumPass?.facesLeft).toBe(true);
    }
  }
});

test("Riquelme's drawn moves face left, and Boca's keeper has none", () => {
  const match = createMatch(initial);
  const names = /** @type {const} */ ([
    'beatAnimation',
    'slideAnimation',
    'interceptAnimation',
    'headerAnimation',
    'stadiumShot',
    'cornerAnimation',
  ]);
  for (const player of match.players.filter(
    (p) => p.team === 'away' && [1, 10].includes(p.number),
  )) {
    const art = appearance(kit, match, player);
    if (player.role === 'keeper') {
      for (const name of names) expect(art[name]).toBeUndefined();
      expect(art.celebration).toBeUndefined();
    } else {
      for (const name of names) expect(art[name]?.facesLeft).toBe(true);
      expect(art.stadiumShot?.src).toBe('/players/boca/riquelme/shot-stadium.webp');
      expect(art.cornerAnimation?.src).toBe('/players/boca/riquelme/corner-stadium.webp');
      expect(art.celebration?.confetti).toEqual(['#0849bd', '#ffcf14']);
    }
  }
});

test('each keeper has all his own drawings and nobody else has any', () => {
  const match = createMatch(initial);
  const names = /** @type {const} */ ([
    ['readyAnimation', 'ready'],
    ['punchAnimation', 'punch'],
    ['catchAnimation', 'catch'],
    ['goalKickAnimation', 'goal-kick'],
    ['concededAnimation', 'conceded'],
  ]);
  for (const player of match.players) {
    const design = appearance(kit, match, player);
    const folder = design.team === 'RIV' ? 'river/burgos' : 'boca/cordoba';
    for (const [name, file] of names)
      expect(design[name]?.src).toBe(
        player.role === 'keeper' ? `/players/${folder}/${file}-stadium.webp` : undefined,
      );
  }
});

test('River and Boca share field sprites and Francescoli keeps his own shot', () => {
  const river = createMatch(initial);
  const gallardo = appearance(kit, river, river.players[9]);
  const francescoli = appearance(kit, river, river.players[8]);
  const riquelme = appearance(kit, river, river.players[20]);
  expect(gallardo.runner?.front).toBe('/players/river/francescoli/run-front-v2.webp');
  expect(gallardo.runAnimation).toBeUndefined();
  expect(gallardo.stadiumShot?.src).toBe('/players/river/gallardo/shot-stadium.webp');
  expect(gallardo.animations.shoot?.src).toBe('/players/river/gallardo/shoot-v2.webp');
  expect(francescoli.animations.shoot?.src).toBe('/players/river/francescoli/shoot-v2.webp');
  expect(riquelme.runner?.front).toBe('/players/boca/riquelme/run-front.webp');
  expect(riquelme.animations.shoot?.src).toBe('/players/boca/riquelme/shoot.webp');
  const bayKit = selectKit('');
  const bay = createMatch({ ...preview, player: bayKit.player });
  for (const { uniform, match } of [
    { uniform: kit, match: river },
    { uniform: bayKit, match: bay },
  ]) {
    for (const player of match.players) {
      const design = appearance(uniform, match, player);
      const shared = { RIV: gallardo, BOC: riquelme };
      const teamSprites =
        player.role !== 'keeper' && (design.team === 'RIV' || design.team === 'BOC')
          ? shared[design.team]
          : undefined;
      expect(design.runner).toEqual(teamSprites?.runner);
      // Only River outfielders play Francescoli's run as a Phaser animation.
      expect(design.runAnimation).toEqual(
        design.team === 'RIV' ? teamSprites?.runAnimation : undefined,
      );
      // Every outfielder of both teams shoots with his own drawings.
      const own =
        design.team === 'RIV' ? [2, 3, 4, 5, 6, 7, 8, 10, 11] : [2, 3, 4, 5, 6, 7, 8, 9, 11];
      const sharedShot = { RIV: francescoli, BOC: riquelme };
      if (!own.includes(player.number))
        expect(design.stadiumShot).toEqual(
          teamSprites && (design.team === 'RIV' || design.team === 'BOC')
            ? sharedShot[design.team].stadiumShot
            : undefined,
        );
      const expectedAnimations = teamSprites?.animations ?? {};
      expect(design.animations).toEqual(
        design.team === 'RIV' && player.number === 9
          ? { ...expectedAnimations, shoot: francescoli.animations.shoot }
          : expectedAnimations,
      );
      if (teamSprites) expect(design.strideMetres).toBe(teamSprites.strideMetres);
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
  // The strike, the flight and the first touch: passes no longer open on a close-up.
  expect(script.clips.map((c) => c.playerId)).toEqual([9, 9, 7]);
  expect(match.controlledId).toBe(7);
});

test('each outfielder receives passes with his own drawings', () => {
  const match = createMatch(initial);
  for (const player of match.players) {
    const { areaPassAnimation, trapAnimation } = appearance(kit, match, player);
    if (player.role === 'keeper') {
      expect(areaPassAnimation).toBeUndefined();
      expect(trapAnimation).toBeUndefined();
      continue;
    }
    const home = player.team === 'home';
    const own = new Map([
      [2, 'river/ayala'],
      [3, 'river/sorin'],
      [4, 'river/diaz'],
      [5, 'river/astrada'],
      [6, 'river/berizzo'],
      [7, 'river/salas'],
      [8, 'river/monserrat'],
      [10, 'river/gallardo'],
      [11, 'river/berti'],
    ]);
    const river = own.get(player.number) ?? 'river/francescoli';
    const ownBoca = new Map([
      [2, 'boca/bermudez'],
      [3, 'boca/arruabarrena'],
      [4, 'boca/ibarra'],
      [5, 'boca/serna'],
      [6, 'boca/samuel'],
      [7, 'boca/schelotto'],
      [8, 'boca/battaglia'],
      [9, 'boca/palermo'],
      [11, 'boca/basualdo'],
    ]);
    const boca = ownBoca.get(player.number) ?? 'boca/riquelme';
    const folder = home ? river : boca;
    expect(areaPassAnimation?.src).toBe(`/players/${folder}/area-pass-stadium.webp`);
    expect(Boolean(areaPassAnimation?.facesLeft)).toBe(!home);
    expect(trapAnimation?.src).toBe(`/players/${folder}/trap-stadium.webp`);
    expect(Boolean(trapAnimation?.facesLeft)).toBe(!home);
  }
});

test('a match skips the older drawings only for players with every stadium scene', () => {
  const match = createMatch(initial);
  for (const player of match.players) {
    const design = appearance(kit, match, player);
    const art = matchArtwork(design);
    if (player.role === 'keeper') {
      expect(art).toBe(design);
      continue;
    }
    expect(art).toMatchObject({ animations: {}, portrait: 'rivera' });
    expect(art.runner).toBeUndefined();
    expect(art.stadiumShot).toBe(design.stadiumShot);
    // The character sheet still reads the full design.
    expect(Object.keys(design.animations).length).toBeGreaterThan(0);
    const incomplete = { ...design, celebration: undefined };
    expect(matchArtwork(incomplete)).toBe(incomplete);
  }
});
