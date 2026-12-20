import { expect, test } from 'vitest';
import {
  sequence,
  playback,
  runUpMs,
  shotStrikeMs,
  shotWindup,
  stadiumKickMs,
  stadiumShotMs,
  stadiumHeaderMs,
  stadiumSlideMs,
  stadiumInterceptMs,
} from '../src/director.js';
import { createMatch, snapshot } from '../src/simulation.js';
import { commands, checkEncounter, finishEncounter } from '../src/encounters.js';
import { preview } from '../src/match.js';

test.each(['normal', 'fast', 'skip', 'slow'])(
  'a resolved goal stays unchanged during %s playback',
  (mode) => {
    const match = createMatch(preview, 8);
    checkEncounter(match, true);
    finishEncounter(match, commands[2]);
    const saved = snapshot(match);
    const result = match.lastAction;
    if (!result) throw new Error('Expected a shot');
    const script = sequence(result, match.players);
    expect(script.clips.map((c) => c.scene)).toEqual([
      'strike',
      'flight',
      'keeperCloseup',
      'leap',
      'goalmouth',
      'celebrate',
    ]);
    const movie = playback(script);
    if (mode === 'skip') movie.skip();
    if (mode === 'fast' || mode === 'slow') movie.changeSpeed();
    if (mode === 'slow') movie.changeSpeed();
    const duration = script.clips.reduce((ms, c) => ms + c.durationMs, 0);
    const rate = mode === 'slow' ? 0.5 : mode === 'fast' ? 2 : 1;
    expect(movie.rate).toBe(rate);
    movie.advance(duration / rate - 1);
    expect(movie.frame?.scene).toBe(mode === 'skip' ? undefined : 'celebrate');
    movie.advance(1);
    expect(movie.frame).toBeNull();
    movie.skip();
    expect(match).toEqual(saved);
  },
);

test('consecutive challenges keep their order across frame boundaries and speed changes', () => {
  const match = createMatch(preview);
  const script = sequence(
    {
      actorId: 9,
      action: 'Dribble',
      outcome: 'Tackled',
      critical: false,
      playerId: 12,
      faced: [20, 12],
    },
    match.players,
  );
  const movie = playback(script);
  movie.advance(100);
  expect(movie.frame).toMatchObject({ scene: 'duel', number: 10, lastDuel: false });
  movie.changeSpeed();
  movie.advance((script.clips[0].durationMs - 100) / 2);
  expect(movie.frame).toMatchObject({ scene: 'duel', number: 2, lastDuel: true, progress: 0 });
  movie.advance(script.clips[1].durationMs / 2);
  expect(movie.frame).toMatchObject({ scene: 'carry', playerId: 12, final: true });
  movie.advance(5000);
  expect(movie.frame).toBeNull();
});

test('only a keeper rebound uses the goalmouth camera', () => {
  const match = createMatch(preview);
  for (const id of [17, 11]) {
    const script = sequence(
      {
        actorId: 9,
        action: 'Shoot',
        outcome: 'Loose ball',
        critical: false,
        playerId: id,
        faced: [id],
      },
      match.players,
    );
    expect(script.clips.at(-1)?.scene).toBe(id === 11 ? 'goalmouth' : 'receive');
  }
});

test('successful passes return control at first touch, interceptions keep their follow-through', () => {
  const match = createMatch(preview);
  for (const outcome of /** @type {const} */ (['Pass complete', 'Intercepted'])) {
    const script = sequence(
      { actorId: 9, action: 'Pass', outcome, playerId: 6, faced: [], critical: false },
      match.players,
    );
    const movie = playback(script);
    const approachMs = script.clips.slice(0, -1).reduce((sum, c) => sum + c.durationMs, 0);
    movie.advance(approachMs + 559);
    expect(movie.frame?.scene).toBe('receive');
    movie.advance(1);
    expect(movie.frame?.scene).toBe(outcome === 'Pass complete' ? undefined : 'receive');
  }
});

test('ordinary passes frame both teammates and track a longer ball for longer', () => {
  const match = createMatch(preview);
  const result = /** @type {const} */ ({
    actorId: 9,
    action: 'Pass',
    outcome: 'Pass complete',
    playerId: 6,
    critical: false,
  });
  const short = sequence({ ...result, faced: [] }, match.players);
  const long = sequence({ ...result, faced: [], playerId: 1 }, match.players);
  expect(short.pass).toEqual({ receiverId: 6, metres: 15.5 });
  expect(short.clips[1].durationMs).toBe(1120);
  expect(long.clips[1].durationMs).toBeGreaterThan(short.clips[1].durationMs);
  expect(short.clips.map((c) => c.scene)).toEqual(['strike', 'flight', 'receive']);
  expect(sequence({ ...result, faced: [], delivery: 'Throw' }, match.players).pass).toBeUndefined();
  expect(
    sequence({ ...result, faced: [], outcome: 'Intercepted' }, match.players).pass,
  ).toBeUndefined();
  match.players[6].x = 0;
  expect(playback(short).frame?.pass?.metres).toBe(15.5);
});

test('dribbles follow the winner and leave a loose ball unclaimed', () => {
  const { players } = createMatch(preview);
  for (const outcome of /** @type {const} */ (['Kept possession', 'Beat tackle', 'Loose ball'])) {
    const faced = outcome === 'Kept possession' ? [] : [20];
    const loose = outcome === 'Loose ball';
    const { clips } = sequence(
      { action: 'Dribble', actorId: 9, outcome, playerId: loose ? 20 : 9, faced, critical: false },
      players,
    );
    expect(clips.filter((c) => c.scene === 'duel').map((c) => c.playerId)).toEqual(faced);
    expect(clips.filter((c) => c.scene === 'carry').map((c) => c.playerId)).toEqual(
      loose ? [] : [9],
    );
  }
});

test('a one-defender dribble opens on the duel and ends on the carry', () => {
  const { players } = createMatch(preview);
  const movie = playback(
    sequence(
      {
        action: 'Dribble',
        actorId: 9,
        outcome: 'Beat tackle',
        playerId: 9,
        faced: [20],
        critical: false,
      },
      players,
    ),
  );
  expect(movie.frame?.scene).toBe('duel');
  movie.advance(2555);
  expect(movie.frame?.scene).toBe('carry');
  movie.advance(525);
  expect(movie.frame?.motionSeconds).toBeCloseTo(0.3);
  movie.advance(559);
  expect(movie.frame?.scene).toBe('carry');
  movie.advance(1);
  expect(movie.frame).toBeNull();
});

test('a rival shot flies in before the save menu, then only the save plays', () => {
  const { players } = createMatch(preview);
  const windup = shotWindup(20, players);
  expect(windup.clips.map((c) => [c.scene, c.durationMs, c.playerId])).toEqual([
    ['strike', shotStrikeMs, 20],
    ['flight', 1100, 20],
  ]);
  expect(windup.outcome).toBeUndefined();
  const save = sequence(
    {
      action: 'Shoot',
      actorId: 20,
      outcome: 'Punched',
      playerId: 0,
      faced: [0],
      critical: false,
      save: 'Punch',
    },
    players,
  );
  // As in the reference: the keeper's face, the leap, then the punched ball flying away.
  expect(save.clips.map((c) => [c.scene, c.durationMs, c.playerId])).toEqual([
    ['keeperCloseup', 800, 0],
    ['leap', 900, 0],
    ['clearance', 1000, 0],
  ]);
  expect(playback(save).frame).toMatchObject({ scene: 'keeperCloseup', save: 'Punch' });
  const caught = sequence(
    {
      action: 'Shoot',
      actorId: 20,
      outcome: 'Saved',
      playerId: 0,
      faced: [0],
      critical: false,
      save: 'Catch',
    },
    players,
  );
  expect(caught.clips.map((c) => c.scene)).toEqual(['keeperCloseup', 'leap', 'goalmouth']);
});

test('a defender with a drawn slide replaces the duels', () => {
  const { players } = createMatch(preview);
  /** @type {import('../src/actions.js').ActionResult} */
  const result = {
    action: 'Dribble',
    actorId: 20,
    outcome: 'Tackled',
    playerId: 9,
    faced: [9],
    critical: false,
  };
  const scenes = (/** @type {(id:number) => boolean} */ slide) =>
    sequence(result, players, { slide, beat: () => false }).clips.map((c) => [c.scene, c.playerId]);
  // Winning the ball ends on the slide; a dribbler who beats it still runs on.
  expect(scenes((id) => id === 9)).toEqual([['slide', 9]]);
  const beaten = sequence({ ...result, outcome: 'Beat tackle', playerId: 20 }, players, {
    slide: (id) => id === 9,
  });
  expect(beaten.clips.map((c) => c.scene)).toEqual(['slide', 'carry']);
  expect(scenes(() => false)[0]).toEqual(['duel', 9]);
  // The slide keeps test-animations' pace although dribble clips are stretched.
  const slide = sequence(result, players, { slide: () => true }).clips[0];
  expect(slide).toMatchObject({ scene: 'slide', durationMs: stadiumSlideMs });
});

test('a drawn winner beats the defenders with his own move instead of the duels', () => {
  const { players } = createMatch(preview);
  const art = { slide: () => false, beat: (/** @type {number} */ id) => id === 9 };
  /** @param {Partial<import('../src/actions.js').ActionResult>} change */
  const scenes = (change) =>
    sequence(
      {
        action: 'Dribble',
        actorId: 9,
        outcome: 'Beat tackle',
        playerId: 9,
        faced: [20, 12],
        critical: false,
        ...change,
      },
      players,
      art,
    ).clips.map((c) => c.scene);
  expect(scenes({})).toEqual(['beat']);
  expect(scenes({ outcome: 'Tackled', playerId: 12 })).toEqual(['duel', 'duel', 'carry']);
  expect(scenes({ technique: 'Ghost Step' })).toEqual(['closeup', 'duel', 'duel', 'carry']);
});

test('a drawn stadium pass runs up and kicks the same way and skips the first touch when it arrives', () => {
  const { players } = createMatch(preview);
  const art = { stadiumPass: (/** @type {number} */ id) => id === 9 };
  /** @param {import('../src/actions.js').Outcome} outcome */
  const script = (outcome) =>
    sequence(
      { actorId: 9, action: 'Pass', outcome, playerId: 6, faced: [], critical: false },
      players,
      art,
    );
  const complete = script('Pass complete');
  expect(complete.stadium).toBe(true);
  expect(complete.clips.map((c) => [c.scene, c.durationMs])).toEqual([
    ['runUp', runUpMs],
    ['strike', stadiumKickMs],
    ['flight', 1120],
  ]);
  expect(script('Intercepted').clips.slice(0, 2)).toEqual(complete.clips.slice(0, 2));
  const plain = sequence(
    {
      actorId: 9,
      action: 'Pass',
      outcome: 'Pass complete',
      playerId: 6,
      faced: [],
      critical: false,
    },
    players,
  );
  expect(plain.stadium).toBe(false);
  expect(plain.clips[0].scene).toBe('strike');
});

test('a drawn stadium shot plays the whole volley before the keeper, special or not', () => {
  const { players } = createMatch(preview);
  const art = { stadiumShot: (/** @type {number} */ id) => id === 9 };
  /** @param {import('../src/actions.js').ActionResult['technique']} [technique]
   * @param {import('../src/director.js').DrawnArt} [drawn] */
  const shot = (technique, drawn = art) =>
    sequence(
      {
        actorId: 9,
        action: 'Shoot',
        outcome: 'Saved',
        playerId: 11,
        faced: [11],
        critical: false,
        technique,
      },
      players,
      drawn,
    );
  const plain = shot();
  expect(plain.stadiumShot).toBe(true);
  expect(plain.clips.slice(0, 3).map((c) => [c.scene, c.durationMs])).toEqual([
    ['strike', stadiumShotMs],
    ['flight', 550],
    ['keeperCloseup', 800],
  ]);
  expect(playback(plain).frame).toMatchObject({ scene: 'strike', stadiumShot: true });
  const special = shot('Ghost Step');
  expect(special.stadiumShot).toBe(true);
  expect(special.clips.slice(0, 2).map((c) => c.scene)).toEqual(['closeup', 'strike']);
  expect(shot(undefined, {}).stadiumShot).toBe(false);
  expect(shotWindup(9, players).stadiumShot).toBe(false);
});

test('a drawn interception plays at its own pace; others keep the usual follow-through', () => {
  const { players } = createMatch(preview);
  const art = { intercept: (/** @type {number} */ id) => id === 20 };
  /** @param {number} playerId */
  const last = (playerId) =>
    sequence(
      { actorId: 9, action: 'Pass', outcome: 'Intercepted', playerId, faced: [], critical: false },
      players,
      art,
    ).clips.at(-1);
  expect(last(20)).toMatchObject({
    scene: 'receive',
    playerId: 20,
    durationMs: stadiumInterceptMs,
  });
  expect(last(18)).toMatchObject({ scene: 'receive', playerId: 18, durationMs: 920 });
});

test('a pass to a River outfielder cuts to live play after the flight, even from the keeper', () => {
  const { players } = createMatch(preview);
  const art = { sideRun: (/** @type {number} */ id) => id === 6 };
  /** @param {Partial<import('../src/actions.js').ActionResult>} change */
  const scenes = (change) =>
    sequence(
      {
        action: 'Pass',
        actorId: 0,
        outcome: 'Pass complete',
        playerId: 6,
        faced: [],
        critical: false,
        delivery: 'Throw',
        ...change,
      },
      players,
      art,
    ).clips.map((c) => c.scene);
  expect(scenes({})).toEqual(['strike', 'flight']);
  expect(scenes({ delivery: 'Kick' })).toEqual(['strike', 'flight']);
  // A receiver without the side-on run still shows his first touch.
  expect(scenes({ playerId: 7 })).toEqual(['strike', 'flight', 'receive']);
});

test('a drawn header replaces the strike of a shot the user headed', () => {
  const { players } = createMatch(preview);
  const art = { header: (/** @type {number} */ id) => id === 9 };
  /** @param {boolean} [header] @param {import('../src/director.js').DrawnArt} [drawn] */
  const shot = (header, drawn = art) =>
    sequence(
      {
        actorId: 9,
        action: 'Shoot',
        outcome: 'Saved',
        playerId: 11,
        faced: [11],
        critical: false,
        header,
      },
      players,
      drawn,
    );
  const headed = shot(true);
  expect(headed.header).toBe(true);
  expect(headed.clips.slice(0, 3).map((c) => [c.scene, c.durationMs])).toEqual([
    ['strike', stadiumHeaderMs],
    ['flight', 550],
    ['keeperCloseup', 800],
  ]);
  expect(playback(headed).frame).toMatchObject({ scene: 'strike', header: true });
  // A plain shot, or a header by a player with no drawn header, keeps the ordinary strike.
  expect(shot(false).header).toBe(false);
  expect(shot(true, {}).header).toBe(false);
  expect(shotWindup(9, players).header).toBe(false);
});
