import { expect, test } from 'vitest';
import { sequence, playback, shotStrikeMs, shotWindup } from '../src/director.js';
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
      'closeup',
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
  movie.advance(script.clips[0].durationMs + 100);
  expect(movie.frame).toMatchObject({ scene: 'duel', number: 10, lastDuel: false });
  movie.changeSpeed();
  movie.advance((script.clips[1].durationMs - 100) / 2);
  expect(movie.frame).toMatchObject({ scene: 'faceoff', number: 2, actorId: 9 });
  movie.advance(script.clips[2].durationMs / 2);
  expect(movie.frame).toMatchObject({ scene: 'duel', number: 2, lastDuel: true, progress: 0 });
  movie.advance(script.clips[3].durationMs / 2);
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
  expect(short.clips[2].durationMs).toBe(1120);
  expect(long.clips[2].durationMs).toBeGreaterThan(short.clips[2].durationMs);
  expect(short.clips.map((c) => c.scene)).toEqual(['closeup', 'strike', 'flight', 'receive']);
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
    expect(clips.filter((c) => c.scene === 'faceoff').map((c) => c.playerId)).toEqual(faced);
    expect(clips.filter((c) => c.scene === 'duel').map((c) => c.playerId)).toEqual(faced);
    expect(clips.filter((c) => c.scene === 'carry').map((c) => c.playerId)).toEqual(
      loose ? [] : [9],
    );
  }
});

test('a faceoff adds 875 ms without speeding up a one-defender dribble', () => {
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
  movie.advance(840);
  expect(movie.frame).toMatchObject({ scene: 'faceoff', playerId: 20, actorId: 9 });
  movie.advance(875);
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
    ['closeup', 480, 20],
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
