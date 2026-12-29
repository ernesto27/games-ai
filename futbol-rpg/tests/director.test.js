import { expect, test } from 'vitest';
import {
  sequence,
  playback,
  refereeCall,
  runUpMs,
  shotStrikeMs,
  shotWindup,
  stadiumCatchDiveMs,
  stadiumCatchMs,
  stadiumGoalKickMs,
  stadiumPunchDiveMs,
  stadiumPunchMs,
  stadiumReadyMs,
  stadiumKickMs,
  stadiumShotMs,
  stadiumHeaderMs,
  stadiumSlideMs,
  stadiumInterceptMs,
  stadiumAreaPassMs,
  stadiumMissMs,
  stadiumTrapMs,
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
      'ready',
      'catchDive',
      'conceded',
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

test('only a keeper knocks a rebound away with his fist', () => {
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
    expect(script.clips.at(-1)?.scene).toBe(id === 11 ? 'punch' : 'receive');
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
  expect(sequence({ ...result, faced: [], delivery: 'Kick' }, match.players).pass).toBeUndefined();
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

test('the keeper braces for a rival shot last, just before the save menu', () => {
  const { players } = createMatch(preview);
  const clips = shotWindup(20, players).clips;
  expect(clips.map((c) => [c.scene, c.playerId])).toEqual([
    ['strike', 20],
    ['flight', 20],
    ['ready', 0],
  ]);
  expect(clips[2].durationMs).toBe(stadiumReadyMs);
  expect(shotWindup(9, players).clips.at(-1)).toMatchObject({ scene: 'ready', playerId: 11 });
});

test('a rival shot flies in before the save menu, then only the save plays', () => {
  const { players } = createMatch(preview);
  const windup = shotWindup(20, players);
  expect(windup.clips.map((c) => [c.scene, c.durationMs, c.playerId])).toEqual([
    ['strike', shotStrikeMs, 20],
    ['flight', 1100, 20],
    ['ready', stadiumReadyMs, 0],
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
  expect(save.clips.map((c) => [c.scene, c.durationMs, c.playerId])).toEqual([
    ['punchDive', stadiumPunchDiveMs, 0],
    ['punch', stadiumPunchMs, 0],
  ]);
  expect(playback(save).frame).toMatchObject({ scene: 'punchDive', save: 'Punch' });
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
  expect(caught.clips.map((c) => c.scene)).toEqual(['catchDive', 'catch']);
});

test('a save opens on its dive whatever happens next', () => {
  const { players } = createMatch(preview);
  /** @param {import('../src/actions.js').Outcome} outcome
   * @param {import('../src/actions.js').Save} save */
  const clips = (outcome, save) =>
    sequence(
      { action: 'Shoot', actorId: 20, outcome, playerId: 0, faced: [0], critical: false, save },
      players,
    ).clips;
  expect(clips('Punched', 'Punch').map((c) => [c.scene, c.durationMs, c.playerId])).toEqual([
    ['punchDive', stadiumPunchDiveMs, 0],
    ['punch', stadiumPunchMs, 0],
  ]);
  expect(clips('Loose ball', 'Punch').map((c) => c.scene)).toEqual(['punchDive', 'punch']);
  expect(clips('Loose ball', 'Catch').map((c) => c.scene)).toEqual(['catchDive', 'punch']);
  expect(clips('Saved', 'Catch').map((c) => [c.scene, c.durationMs, c.playerId])).toEqual([
    ['catchDive', stadiumCatchDiveMs, 0],
    ['catch', stadiumCatchMs, 0],
  ]);
  for (const save of /** @type {const} */ (['Catch', 'Punch']))
    expect(clips('Goal', save).map((c) => c.scene)).toEqual([
      save === 'Punch' ? 'punchDive' : 'catchDive',
      'conceded',
      'celebrate',
    ]);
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
    ['ready', stadiumReadyMs],
  ]);
  expect(playback(plain).frame).toMatchObject({ scene: 'strike', stadiumShot: true });
  const special = shot('Ghost Step');
  expect(special.stadiumShot).toBe(true);
  expect(special.clips.slice(0, 2).map((c) => c.scene)).toEqual(['closeup', 'strike']);
  expect(shot(undefined, {}).stadiumShot).toBe(false);
  expect(shotWindup(9, players).stadiumShot).toBe(false);
  // A rival shot the user's keeper must answer shows the same volley before the save menu.
  const windup = shotWindup(9, players, art);
  expect(windup.stadiumShot).toBe(true);
  expect(windup.clips.map((c) => [c.scene, c.durationMs])).toEqual([
    ['strike', stadiumShotMs],
    ['flight', 1100],
    ['ready', stadiumReadyMs],
  ]);
});

test('a drawn interception plays at its own pace; others keep the usual follow-through', () => {
  const { players } = createMatch(preview);
  const art = { intercept: (/** @type {number} */ id) => id === 20 };
  /** @param {number} playerId @param {import('../src/actions.js').Outcome} [outcome] */
  const script = (playerId, outcome = 'Intercepted') =>
    sequence(
      { actorId: 9, action: 'Pass', outcome, playerId, faced: [], critical: false },
      players,
      art,
    );
  /** @param {number} playerId */
  const last = (playerId) => script(playerId).clips.at(-1);
  expect(last(20)).toMatchObject({
    scene: 'receive',
    playerId: 20,
    durationMs: stadiumInterceptMs,
  });
  expect(last(18)).toMatchObject({ scene: 'receive', playerId: 18, durationMs: 920 });
  // A pass he touches but spills loose shows the same stretch; a completed pass never does.
  expect(script(20, 'Loose ball').interception).toBe(true);
  expect(script(20, 'Loose ball').clips.at(-1)?.durationMs).toBe(stadiumInterceptMs);
  expect(script(20, 'Pass complete').interception).toBe(false);
  expect(script(18).interception).toBe(false);
});

test('a keeper cuts out passes and dribbles with his own scenes', () => {
  const { players } = createMatch(preview);
  /** @param {'Pass'|'Dribble'} action @param {import('../src/actions.js').Outcome} outcome
   * @param {number} playerId */
  const clips = (action, outcome, playerId) =>
    sequence({ action, actorId: 20, outcome, playerId, faced: [0], critical: false }, players)
      .clips;
  const last = (/** @type {ReturnType<typeof clips>} */ all) => all.at(-1);
  expect(last(clips('Pass', 'Intercepted', 0))).toMatchObject({ scene: 'catch', playerId: 0 });
  expect(last(clips('Pass', 'Loose ball', 0))).toMatchObject({ scene: 'punch', playerId: 0 });
  const scenes = (/** @type {ReturnType<typeof clips>} */ all) => all.map((c) => c.scene);
  expect(scenes(clips('Dribble', 'Tackled', 0))).toEqual(['catchDive', 'catch']);
  expect(scenes(clips('Dribble', 'Loose ball', 0))).toEqual(['catchDive', 'punch']);
  expect(scenes(clips('Dribble', 'Beat tackle', 20))).toEqual(['catchDive', 'carry']);
  // Dribbles stretch their clips; his scenes keep their own pace.
  expect(clips('Dribble', 'Tackled', 0)[1].durationMs).toBeCloseTo(stadiumCatchMs);
});

test("a keeper's goal kick replaces the strike and the flight", () => {
  const { players } = createMatch(preview);
  const art = {
    sideRun: (/** @type {number} */ id) => id === 6,
  };
  /** @param {Partial<import('../src/actions.js').ActionResult>} change */
  const clips = (change) =>
    sequence(
      {
        action: 'Pass',
        actorId: 0,
        outcome: 'Pass complete',
        playerId: 6,
        faced: [],
        critical: false,
        ...change,
      },
      players,
      art,
    ).clips.map((c) => [c.scene, c.playerId]);
  expect(clips({ delivery: 'Kick' })).toEqual([['goalKick', 0]]);
  expect(clips({ delivery: 'Kick', outcome: 'Intercepted', playerId: 20 })).toEqual([
    ['goalKick', 0],
    ['receive', 20],
  ]);
  expect(clips({ actorId: 9 }).map(([scene]) => scene)).toEqual(['strike', 'flight']);
  const [kick] = sequence(
    {
      action: 'Pass',
      actorId: 0,
      outcome: 'Pass complete',
      playerId: 6,
      faced: [],
      critical: false,
      delivery: 'Kick',
    },
    players,
    art,
  ).clips;
  expect(kick.durationMs).toBe(stadiumGoalKickMs);
});

test('a pass to a River outfielder cuts to live play after the flight', () => {
  const { players } = createMatch(preview);
  const art = { sideRun: (/** @type {number} */ id) => id === 6 };
  /** @param {Partial<import('../src/actions.js').ActionResult>} change */
  const scenes = (change) =>
    sequence(
      {
        action: 'Pass',
        actorId: 9,
        outcome: 'Pass complete',
        playerId: 6,
        faced: [],
        critical: false,
        ...change,
      },
      players,
      art,
    ).clips.map((c) => c.scene);
  expect(scenes({})).toEqual(['strike', 'flight']);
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
    ['ready', stadiumReadyMs],
  ]);
  expect(playback(headed).frame).toMatchObject({ scene: 'strike', header: true });
  // A plain shot, or a header by a player with no drawn header, keeps the ordinary strike.
  expect(shot(false).header).toBe(false);
  expect(shot(true, {}).header).toBe(false);
  expect(shotWindup(9, players).header).toBe(false);
  const windup = shotWindup(9, players, { header: () => true, stadiumShot: () => true }, true);
  expect(windup).toMatchObject({ header: true, stadiumShot: false });
  expect(windup.clips.map((c) => c.scene)).toEqual(['strike', 'flight', 'ready']);
});

test('the referee checks his watch, whistles and gives way to play', () => {
  const match = createMatch(preview);
  const before = snapshot(match);
  const movie = playback(refereeCall(match.players));
  expect(movie.frame).toMatchObject({ scene: 'watch', progress: 0 });
  movie.advance(1500);
  expect(movie.frame).toMatchObject({ scene: 'whistle', final: true });
  movie.advance(1500);
  expect(movie.frame).toBeNull();
  expect(snapshot(match)).toEqual(before);
});

test('a referee who gives a call goes straight to the whistle', () => {
  const { players } = createMatch(preview);
  const movie = playback(refereeCall(players, 'Corner'));
  expect(movie.frame).toMatchObject({ scene: 'whistle', call: 'Corner', final: true });
});

/** The scenes of a pass whose receiver stands at x, on the pitch's centre line.
 * @param {{actorId:number, playerId:number, x:number, outcome?:import('../src/actions.js').Outcome, drawn?:boolean, corner?:boolean}} pass */
function passAt({ actorId, playerId, x, outcome = 'Pass complete', drawn = true, corner }) {
  const { players } = createMatch(preview);
  Object.assign(players[playerId], { x, y: 34 });
  return sequence(
    { action: 'Pass', outcome, actorId, playerId, faced: [], critical: false, corner },
    players,
    {
      stadiumPass: () => true,
      sideRun: () => true,
      corner: () => true,
      areaPass: () => drawn,
    },
  );
}

test.each([
  { team: 'River', actorId: 9, playerId: 10, x: 95 },
  { team: 'Boca', actorId: 20, playerId: 19, x: 10 },
])('a pass or a cross $team completes in the area ends on its receiver', (pass) => {
  const last = { scene: 'areaPass', durationMs: stadiumAreaPassMs, playerId: pass.playerId };
  expect(passAt(pass).clips.map((c) => c.scene)).toEqual(['runUp', 'strike', 'flight', 'areaPass']);
  expect(passAt(pass).clips.at(-1)).toMatchObject(last);
  const cross = passAt({ ...pass, corner: true });
  expect(cross.clips.map((c) => c.scene)).toEqual(['corner', 'areaPass']);
});

test.each([
  { why: 'outside the area', x: 80 },
  { why: 'in his own area', x: 10 },
  { why: 'cut out', x: 95, outcome: /** @type {const} */ ('Intercepted') },
  { why: 'without a drawing', x: 95, drawn: false },
])('a pass $why has no area scene', ({ x, outcome, drawn }) => {
  const script = passAt({ actorId: 9, playerId: 10, x, outcome, drawn });
  expect(script.clips.map((c) => c.scene)).not.toContain('areaPass');
  expect(playback(script).still).toBeNull();
});

test('the end of the area scene stays available after it finishes or is skipped', () => {
  for (const end of ['finish', 'skip']) {
    const movie = playback(passAt({ actorId: 9, playerId: 10, x: 95 }));
    if (end === 'skip') movie.skip();
    else movie.advance(60000);
    expect(movie.frame).toBeNull();
    expect(movie.still).toMatchObject({ scene: 'areaPass', playerId: 10, progress: 1 });
  }
});

test.each([
  { play: 'shot', header: false, outcome: /** @type {const} */ ('Blocked') },
  { play: 'shot', header: false, outcome: /** @type {const} */ ('Loose ball') },
  { play: 'header', header: true, outcome: /** @type {const} */ ('Blocked') },
  { play: 'header', header: true, outcome: /** @type {const} */ ('Loose ball') },
])('a rival $play stopped by an outfielder ($outcome) plays his drawn interception', (shot) => {
  const { players } = createMatch(preview);
  /** @param {boolean} drawn */
  const script = (drawn) =>
    sequence(
      {
        action: 'Shoot',
        outcome: shot.outcome,
        actorId: 19,
        playerId: 3,
        faced: [3],
        critical: false,
        header: shot.header,
      },
      players,
      { header: () => true, intercept: (id) => drawn && id === 3 },
    );
  expect(script(true).interception).toBe(true);
  expect(script(true).clips.at(-1)).toMatchObject({
    scene: 'receive',
    playerId: 3,
    durationMs: stadiumInterceptMs,
  });
  // Without the drawing, the older block remains.
  expect(script(false).interception).toBe(false);
});

/** The scenes of River's play against the opponents it faced, all with drawn interceptions.
 * @param {Partial<import('../src/actions.js').ActionResult>} play */
function against(play) {
  const { players } = createMatch(preview);
  return sequence(
    {
      action: 'Pass',
      outcome: 'Pass complete',
      actorId: 9,
      playerId: 6,
      faced: [],
      critical: false,
      ...play,
    },
    players,
    { intercept: () => true, sideRun: () => true },
  ).clips;
}

test('the last outfielder a pass beats is shown missing it after the flight', () => {
  const clips = against({ faced: [13, 17] });
  expect(clips.map((c) => c.scene)).toEqual(['strike', 'flight', 'missed']);
  expect(clips.at(-1)).toMatchObject({ playerId: 17, durationMs: stadiumMissMs });
});

test('a shot past a defender shows his miss before the keeper braces', () => {
  const clips = against({ action: 'Shoot', outcome: 'Saved', playerId: 11, faced: [17, 11] });
  expect(clips.map((c) => c.scene)).toEqual([
    'strike',
    'flight',
    'missed',
    'ready',
    'catchDive',
    'catch',
  ]);
});

test.each([
  { why: 'nobody was in the way', play: {} },
  {
    why: 'another outfielder cut the pass out',
    play: { outcome: /** @type {const} */ ('Intercepted'), playerId: 17, faced: [13, 17] },
  },
  {
    why: 'only the keeper was beaten',
    play: {
      action: /** @type {const} */ ('Shoot'),
      outcome: /** @type {const} */ ('Goal'),
      playerId: 9,
      faced: [11],
    },
  },
])('no miss is shown when $why', ({ play }) => {
  expect(against(play).map((c) => c.scene)).not.toContain('missed');
});

test.each([
  { team: 'River', actorId: 9, playerId: 10, outside: 60, area: 95 },
  { team: 'Boca', actorId: 20, playerId: 19, outside: 45, area: 10 },
])('a pass $team completes is brought down outside the area only', (pass) => {
  const { actorId, playerId, outside, area } = pass;
  const { players } = createMatch(preview);
  /** @param {number} x @param {import('../src/actions.js').Outcome} [outcome] */
  const clips = (x, outcome = 'Pass complete') => {
    Object.assign(players[playerId], { x, y: 34 });
    return sequence(
      { action: 'Pass', outcome, actorId, playerId, faced: [], critical: false },
      players,
      { stadiumPass: () => true, sideRun: () => true, areaPass: () => true, trap: () => true },
    ).clips;
  };
  expect(clips(outside).map((c) => c.scene)).toEqual(['runUp', 'strike', 'flight', 'trap']);
  expect(clips(outside).at(-1)).toMatchObject({ playerId, durationMs: stadiumTrapMs });
  expect(clips(area).at(-1)?.scene).toBe('areaPass');
  expect(clips(outside, 'Intercepted').map((c) => c.scene)).not.toContain('trap');
});
