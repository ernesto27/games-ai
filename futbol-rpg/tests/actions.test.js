import { expect, test } from 'vitest';
import { preview } from './fixture.js';
import { answerShot, createMatch, createRunner, newAttack, snapshot } from '../src/simulation.js';
import {
  canHeader,
  checkEncounter,
  commands,
  finishEncounter,
  tiredPassPenalty,
} from '../src/encounters.js';
import { inLane, saveFatigue } from '../src/actions.js';
import { pitch } from '../src/match.js';
import { selectKit } from '../src/kits.js';
import { playResolvedAction } from '../src/director.js';

test('a clear pass transfers movement and charges only the passer once', () => {
  const match = createMatch(preview);
  checkEncounter(match, true);
  const target = match.players[6];
  expect(finishEncounter(match, commands[1], target.id)).toBe(true);
  expect(match.ball).toEqual({ ownerId: target.id, x: target.x, y: target.y });
  expect(match.controlledId).toBe(target.id);
  expect(match.players[9].energy).toBe(74);
  expect(target.energy).toBe(100);
  expect(finishEncounter(match, commands[1], target.id)).toBe(false);
  const x = target.x;
  createRunner(match)(100, () => ({ x: 1, y: 0 }));
  expect(target.x).toBeGreaterThan(x);
  expect(match.ball.x).toBe(target.x);
  checkEncounter(match, true);
  expect(finishEncounter(match, commands[1], 9)).toBe(true);
  expect(match.controlledId).toBe(9);
  // He paid for the pass once and has only begun to get his breath back.
  expect(match.players[9].energy).toBeCloseTo(74, 1);
});

test.each(['complete', 'out', 'back'])('a one-two resolves each pass in order (%s)', (blockAt) => {
  const match = createMatch(preview);
  const starter = match.players[match.controlledId];
  const partner = match.players[6];
  const defender = match.players[12];
  const initialEnergy = starter.energy;
  const partnerEnergy = partner.energy;
  Object.assign(starter, { x: 35, y: 34 });
  Object.assign(partner, { x: 40, y: 22 });
  starter.skills.pass = 1;
  partner.skills.pass = 1;
  defender.skills.intercept = 100;
  for (const rival of match.players.filter((player) => player.team !== starter.team))
    Object.assign(rival, { x: pitch.width - 1, y: 0 });
  if (blockAt !== 'complete') Object.assign(defender, { x: blockAt === 'out' ? 35 : 47, y: 33 });
  match.randomState = 1;

  checkEncounter(match, true);
  const choice = commands.find((command) => command.name === 'One-two');
  if (!choice) throw new Error('Missing one-two command');
  expect(finishEncounter(match, choice, partner.id)).toBe(true);
  const result = match.lastAction;
  if (!result) throw new Error('Missing one-two result');
  expect(result.oneTwo?.first.playerId).toBe(blockAt === 'out' ? defender.id : partner.id);
  expect(result.outcome).toBe(blockAt === 'complete' ? 'Pass complete' : 'Intercepted');
  expect(match.ball.ownerId).toBe(blockAt === 'complete' ? starter.id : defender.id);
  expect(starter.x).toBe(blockAt === 'out' ? 35 : 47);
  if (blockAt === 'complete') expect(match.ball.x).toBe(47);
  expect(match.controlledId).toBe(starter.id);
  expect(starter.energy).toBe(initialEnergy - 8);
  expect(partner.energy).toBe(partnerEnergy);
  expect(finishEncounter(match, choice, partner.id)).toBe(false);

  const art = { stadiumPass: () => true, trap: () => true, intercept: () => true };
  const movie = playResolvedAction(result, match.players, art);
  const frames = [];
  while (movie.frame) {
    const frame = movie.frame;
    frames.push([frame.scene, frame.playerId, Boolean(frame.firstTime)]);
    movie.advance(frame.durationMs);
  }
  expect(frames).toEqual([
    ['strike', starter.id, false],
    ['flight', starter.id, false],
    ...(blockAt === 'out'
      ? []
      : [
          ['runOffBall', starter.id, false],
          ['strike', partner.id, true],
          ['flight', partner.id, false],
        ]),
    blockAt === 'complete' ? ['trap', starter.id, false] : ['receive', defender.id, false],
  ]);
});

const [dribble, pass, shoot] = commands;

test('an exhausted carrier can still make a tired pass, but nothing else', () => {
  const match = createMatch(preview);
  const carrier = match.players[match.controlledId];
  carrier.energy = 1.5;
  checkEncounter(match, true);
  const laserThread = commands.find((c) => 'title' in c && c.name === 'Pass');
  expect(finishEncounter(match, shoot)).toBe(false);
  expect(finishEncounter(match, laserThread ?? null)).toBe(false);
  expect(finishEncounter(match, pass, 6)).toBe(true);
  expect(match.lastAction).toMatchObject({ action: 'Pass', actorId: carrier.id });
  // The pass spends what is left and never drives energy below zero.
  expect(carrier.energy).toBe(0);
});

test('a tired pass is intercepted more often than a pass with energy to spare', () => {
  /** @param {number} energy */
  const intercepted = (energy) => {
    let count = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const match = createMatch(preview, seed);
      const carrier = match.players[match.controlledId];
      const target = match.players[6];
      // Stand a rival as good at intercepting as the carrier is at passing in the lane.
      const rival = match.players[20];
      Object.assign(rival, { x: (carrier.x + target.x) / 2, y: (carrier.y + target.y) / 2 });
      rival.skills = { ...rival.skills, intercept: carrier.skills.pass };
      carrier.energy = energy;
      checkEncounter(match, true);
      finishEncounter(match, pass, target.id);
      if (match.lastAction?.outcome === 'Intercepted') count++;
    }
    return count / 400;
  };
  // Each rating point moves the duel by 1%, so the penalty shows up as about that many
  // percentage points.
  expect(intercepted(0) - intercepted(100)).toBeGreaterThan((tiredPassPenalty / 100) * 0.6);
});

test('invalid receivers, stale ownership and cancellation leave energy and seed untouched', () => {
  const match = createMatch(preview);
  checkEncounter(match, true);
  const before = snapshot(match);
  for (const id of [match.controlledId, 0, 12, -1, 99])
    expect(finishEncounter(match, pass, id)).toBe(false);
  expect(match).toEqual(before);
  match.ball.ownerId = 12;
  expect(finishEncounter(match, shoot)).toBe(false);
  expect(finishEncounter(match, null)).toBe(true);
  expect(match.lastAction).toBeNull();
  expect(match.randomState).toBe(before.randomState);
  expect(match.players[9].energy).toBe(78);
});

test.each([
  [1, 'Beat tackle', 9, [20, 12], false],
  [800, 'Tackled', 12, [20, 12], false],
  [1900, 'Tackled', 20, [20], true],
])(
  'dribble resolves defenders nearest first, seed %i',
  (seed, outcome, ownerId, faced, critical) => {
    const match = createMatch(preview, Number(seed));
    Object.assign(match.players[12], { x: 56, y: 34 });
    Object.assign(match.players[20], { x: 54, y: 34 });
    checkEncounter(match, false);
    expect(finishEncounter(match, dribble)).toBe(true);
    expect(match.lastAction).toMatchObject({ outcome, faced, critical });
    expect(match.ball.ownerId).toBe(ownerId);
    expect(match.players[9].energy).toBe(72);
  },
);

test('pass resolves only defenders on the segment in travel order', () => {
  const match = createMatch(preview, 800);
  Object.assign(match.players[20], { x: 49, y: 34 });
  Object.assign(match.players[12], { x: 43, y: 34 });
  Object.assign(match.players[13], { x: 51, y: 37 });
  Object.assign(match.players[14], { x: 53, y: 34 });
  Object.assign(match.players[15], { x: 32, y: 34 });
  checkEncounter(match, true);
  expect(finishEncounter(match, pass, 6)).toBe(true);
  expect(match.lastAction).toMatchObject({ outcome: 'Intercepted', faced: [20, 12] });
  expect(match.ball).toEqual({ ownerId: 12, x: 43, y: 34 });
  expect(match.controlledId).toBe(9);
  expect(match.players[9].energy).toBe(74);
});

test.each([
  [1, 'Saved', [17, 11], 11, false],
  // This block goes out for a corner, so the #10 has the ball at the flag.
  [1600, 'Blocked', [17], 9, false],
  [8, 'Goal', [17, 11], 20, true],
  // A rebound goes at once to the nearest player other than the one who deflected it.
  [1300, 'Loose ball', [17], 20, false],
])(
  'a midfield shot resolves the block before the keeper, seed %i',
  (seed, outcome, faced, ownerId, critical) => {
    const match = createMatch(preview, Number(seed));
    checkEncounter(match, true);
    expect(finishEncounter(match, shoot)).toBe(true);
    expect(match.lastAction).toMatchObject({ outcome, faced, critical });
    expect(match.ball.ownerId).toBe(ownerId);
    expect(match.players[9].energy).toBe(66);
    expect(match.home.score).toBe(outcome === 'Goal' ? 1 : 0);
    expect(match.away.score).toBe(0);
  },
);

test('a shot the keeper spills goes at once to the nearest player other than him', () => {
  const match = createMatch(preview, 475);
  Object.assign(match.players[9], { x: 88, y: 34 });
  match.ball.x = 88;
  checkEncounter(match, true);
  finishEncounter(match, shoot);
  expect(match.lastAction).toMatchObject({ outcome: 'Loose ball', faced: [11], critical: false });
  // It spills 2 m away and the shooter, nearer than any rival, collects it.
  expect(match.ball.ownerId).toBe(9);
});

test('a critical shot can beat a superior keeper and replay identically', () => {
  const match = createMatch(preview, 2000);
  match.players[9].x = 96;
  match.players[9].skills.shoot = 0;
  checkEncounter(match, true);
  const copy = snapshot(match);
  for (const state of [match, copy]) {
    finishEncounter(state, shoot);
    expect(state.lastAction).toMatchObject({ outcome: 'Goal', critical: true, faced: [11] });
  }
  expect(copy).toEqual(match);
  const seed = match.randomState;
  newAttack(match);
  expect(match.lastAction).toBeNull();
  expect(match.players[9]).toMatchObject({ x: 52.5, energy: 66 });
  expect(match.home.score).toBe(1);
  expect(match.randomState).toBe(seed);
  expect(match.ball.ownerId).toBe(9);
});

test('a loose ball is collected at once by the nearest other player', () => {
  const match = createMatch(preview, 1400);
  Object.assign(match.players[20], { x: 54, y: 34 });
  checkEncounter(match, false);
  finishEncounter(match, dribble);
  expect(match.lastAction?.outcome).toBe('Loose ball');
  // It spills to (54, 32). Riquelme knocked it loose, so the carrier 2.5 m away takes it.
  expect(match.ball).toEqual({ ownerId: 9, x: 52.5, y: 34 });
  expect(match.controlledId).toBe(9);
});

test("a teammate who collects the rebound of the user's play takes over the controls", () => {
  const match = createMatch(preview, 1400);
  Object.assign(match.players[20], { x: 54, y: 34 });
  Object.assign(match.players[10], { x: 54.2, y: 32.1 });
  checkEncounter(match, false);
  finishEncounter(match, dribble);
  expect(match.lastAction?.outcome).toBe('Loose ball');
  expect(match.ball.ownerId).toBe(10);
  expect(match.controlledId).toBe(10);
});

test('shot balance across 2000 reproducible trials separates distance and goalkeeper skill', () => {
  function goals(/** @type {number} */ x, /** @type {number} */ save) {
    let goals = 0;
    const state = createMatch(preview, 77);
    state.players[11].skills.save = save;
    for (let i = 0; i < 2000; i++) {
      // The last shot may have left a corner to take.
      state.encounter = state.corner = null;
      newAttack(state);
      state.players[9].x = x;
      state.players[9].energy = 100;
      // Each trial faces a fresh keeper; a tired one saves worse.
      state.players[11].energy = 100;
      checkEncounter(state, true);
      finishEncounter(state, shoot);
      if (state.lastAction?.outcome === 'Goal') goals++;
    }
    return goals / 2000;
  }
  const close = goals(96, 78);
  const far = goals(70, 78);
  expect(close).toBeGreaterThan(0.6);
  expect(close).toBeLessThan(0.7);
  expect(far).toBeGreaterThan(0.02);
  expect(far).toBeLessThan(0.1);
  expect(goals(96, 98)).toBeLessThan(close - 0.15);
  // One step into the penalty area, from 17 m to 16 m, is worth far more than a metre.
  expect(goals(89, 78) - goals(88, 78)).toBeGreaterThan(0.12);
});

test('one extra defender reduces dribble success across the same 2000 seeds', () => {
  const state = createMatch(preview);
  const wins = [0, 0];
  for (let i = 0; i < 2000; i++) {
    for (const count of [1, 2]) {
      // The last dribble may have left a free kick to take.
      state.encounter = null;
      newAttack(state);
      state.randomState = Math.imul(i, 2654435761) >>> 0;
      state.players[9].energy = 100;
      for (let j = 0; j < count; j++) Object.assign(state.players[12 + j], { x: 54 + j, y: 34 });
      checkEncounter(state, false);
      finishEncounter(state, dribble);
      if (state.lastAction?.outcome === 'Beat tackle') wins[count - 1]++;
    }
  }
  expect(wins[0] / 2000).toBeCloseTo(0.52, 1);
  expect(wins[1] / 2000).toBeCloseTo(0.27, 1);
});

test('a contested pass can spill without being awarded to the receiver', () => {
  const match = createMatch(preview, 700);
  Object.assign(match.players[12], { x: 45, y: 34 });
  checkEncounter(match, true);
  finishEncounter(match, pass, 6);
  expect(match.lastAction?.outcome).toBe('Loose ball');
  // The interceptor knocked it loose, so the nearest other player, the passer, collects it.
  expect(match.ball.ownerId).toBe(9);
  expect(match.players[9].energy).toBe(74);
});

test('a receiver takes one slowing touch without input, then stays still', () => {
  const m = createMatch(preview);
  checkEncounter(m, true);
  finishEncounter(m, pass, 6);
  const receiver = m.players[6];
  const start = receiver.x;
  const replay = snapshot(m);
  const run = createRunner(m);
  run(150);
  const early = receiver.x - start;
  run(150);
  const late = receiver.x - start - early;
  expect(early).toBeGreaterThan(late);
  expect(late).toBeGreaterThan(0);
  run(100);
  expect(receiver.moving).toBe(false);
  // At carrying pace the touch covers 1 m.
  expect(receiver.x).toBeCloseTo(start + 1);
  expect(m.ball.x).toBe(receiver.x);
  expect(receiver.energy).toBe(100);
  run(600);
  // At carrying pace the touch covers 1 m.
  expect(receiver.x).toBeCloseTo(start + 1);
  createRunner(replay)(1000);
  expect(m).toEqual(replay);
});

test('manual steering cancels the first touch and releasing cannot restart it', () => {
  const m = createMatch(preview);
  checkEncounter(m, true);
  finishEncounter(m, pass, 6);
  const run = createRunner(m);
  run(100, () => ({ x: 0, y: -1 }));
  // 0.1 s at the 6 m/s carrying pace.
  expect(m.ball.x).toBe(37);
  expect(m.ball.y).toBeCloseTo(33.4);
  run(400);
  expect(m.ball.x).toBe(37);
  expect(m.ball.y).toBeCloseTo(33.4);
});

test('a caught CPU shot pauses on the save tick until the keeper picks a teammate', () => {
  const match = createMatch(preview, 17);
  Object.assign(match.players[20], { x: 12, y: 34 });
  match.ball = { ownerId: 20, x: 12, y: 34 };
  const run = createRunner(match);
  run(2000);
  // The shot waits for the user's keeper. Nothing moves and it cannot be cancelled.
  expect(match.encounter).toMatchObject({ shot: true });
  expect(match.lastAction).toBeNull();
  const waiting = snapshot(match);
  run(1000);
  expect(match).toEqual(waiting);
  expect(finishEncounter(match, null)).toBe(false);
  expect(answerShot(match, 'Catch')).toBe(true);
  expect(match.lastAction).toMatchObject({ outcome: 'Saved', playerId: 0, save: 'Catch' });
  expect(match.controlledId).toBe(0);
  expect(match.encounter).not.toBeNull();
  const paused = snapshot(match);
  run(1000);
  expect(match).toEqual(paused);
  expect(finishEncounter(match, pass, 2)).toBe(true);
  expect(match.lastAction).toMatchObject({ delivery: 'Kick', outcome: 'Pass complete' });
  expect(match.controlledId).toBe(2);
  // 6 for the save, then 4 for the kick.
  expect(match.players[0].energy).toBe(90);
});

test.each([5, 25, 60])('a keeper always kicks the ball back into play, at %i m', (metres) => {
  const match = createMatch(preview);
  const keeper = match.players[0];
  match.ball = { ownerId: null, x: keeper.x, y: keeper.y };
  createRunner(match)(17);
  expect(match.encounter).not.toBeNull();
  Object.assign(match.players[2], { x: keeper.x + metres, y: keeper.y });
  expect(finishEncounter(match, pass, 2)).toBe(true);
  expect(match.lastAction?.delivery).toBe('Kick');
});

test('a home goal resets the formation and gives the visitors a centre kickoff', () => {
  const match = createMatch(preview, 8);
  match.players[1].x = 40;
  checkEncounter(match, true);
  finishEncounter(match, shoot);
  expect(match.lastAction).toMatchObject({ outcome: 'Goal', actorId: 9, playerId: 9 });
  expect(match.ball).toEqual({ ownerId: 20, x: 52.5, y: 34 });
  expect(match.controlledId).toBe(20);
  expect(match.players[9].x).toBeLessThan(52.5);
  expect(match.players[1]).toMatchObject(match.players[1].anchor);
  const run = createRunner(match);
  run(500);
  expect(match.ball.x).toBe(52.5);
  run(600);
  // After a second on the spot, Boca's #10 plays the kickoff to his closest teammate.
  expect(match.lastAction).toMatchObject({ action: 'Pass', outcome: 'Pass complete', actorId: 20 });
  expect(match.ball).toEqual({ ownerId: 17, x: 68, y: 34 });
  expect(match.home.score).toBe(1);
});

test('a CPU goal stops the frame at the home kickoff, even with held input', () => {
  const match = createMatch(preview);
  Object.assign(match.players[20], { x: 12, y: 34 });
  match.ball = { ownerId: 20, x: 12, y: 34 };
  const run = createRunner(match);
  run(2000, () => ({ x: 1, y: 0 }));
  expect(answerShot(match, 'Catch')).toBe(true);
  expect(match.lastAction).toMatchObject({ outcome: 'Goal', actorId: 20, playerId: 20 });
  expect(match.away.score).toBe(1);
  expect(match.ball).toEqual({ ownerId: 9, x: 52.5, y: 34 });
  expect(match.controlledId).toBe(9);
  expect(match.players.every((p) => !p.moving)).toBe(true);
  expect(match.encounter).toBeNull();
  // Held input waits: River's #10 first plays the kickoff back to #7 and hands over control.
  run(100, () => ({ x: 1, y: 0 }));
  expect(match.lastAction).toMatchObject({
    action: 'Pass',
    outcome: 'Pass complete',
    actorId: 9,
    playerId: 6,
  });
  expect(match.controlledId).toBe(6);
  expect(match.ball).toEqual({ ownerId: 6, x: 37, y: 34 });
  run(100, () => ({ x: 1, y: 0 }));
  expect(match.ball.x).toBeGreaterThan(37);
});

test('a practice match opens with a kickoff pass that stops the frame for its cinematic', () => {
  const match = createMatch(preview);
  const energy = match.players[9].energy;
  const run = createRunner(match);
  run(1000, () => ({ x: 1, y: 0 }));
  expect(match.tick).toBe(0);
  expect(match.kickoffPass).toBe(false);
  expect(match.lastAction).toMatchObject({ action: 'Pass', outcome: 'Pass complete', actorId: 9 });
  expect(match.players[9].energy).toBe(energy - 4);
  expect(match.controlledId).toBe(6);
  expect(match.players[9]).toMatchObject({ x: 52.5, y: 34 });
});

test("River's kickoff goes back to Astrada, clear of the rivals by the halfway line", () => {
  const kit = selectKit('?kit=river');
  const match = createMatch({
    ...preview,
    player: kit.player,
    home: { ...preview.home, name: kit.team, formation: kit.formation },
  });
  // Salas and Francescoli stand a few metres from Boca's forwards; Astrada is 18 m back.
  createRunner(match)(1000, () => ({ x: 0, y: 0 }));
  expect(match.lastAction).toMatchObject({
    action: 'Pass',
    outcome: 'Pass complete',
    actorId: 9,
    playerId: 4,
  });
  expect(match.controlledId).toBe(4);
  expect(match.encounter).toBeNull();
});

test('a kickoff is skipped once the ball has left the centre spot', () => {
  const match = createMatch(preview);
  Object.assign(match.players[9], { x: 60, y: 30 });
  match.ball = { ownerId: 9, x: 60, y: 30 };
  createRunner(match)(17, () => ({ x: 1, y: 0 }));
  expect(match.lastAction).toBeNull();
  expect(match.tick).toBe(1);
  expect(match.controlledId).toBe(9);
});

test('a punch that stays in play goes to the nearest player at the edge of the area', () => {
  // This punch does not go out for a corner.
  const match = createMatch(preview, 6);
  Object.assign(match.players[20], { x: 12, y: 40 });
  match.ball = { ownerId: 20, x: 12, y: 40 };
  createRunner(match)(2000);
  expect(match.encounter).toMatchObject({ shot: true });
  expect(answerShot(match, 'Punch')).toBe(true);
  expect(match.lastAction).toMatchObject({ outcome: 'Punched', playerId: 0, save: 'Punch' });
  expect(match.corner).toBeNull();
  const keeper = match.players[0];
  // The nearest player to where the punch lands collects it at once.
  const landing = { x: keeper.x + 13, y: keeper.y - 10 };
  const gap = (/** @type {{x:number,y:number}} */ p) =>
    Math.hypot(p.x - landing.x, p.y - landing.y);
  const nearest = match.players
    .filter((p) => p !== keeper)
    .reduce((a, b) => (gap(a) <= gap(b) ? a : b));
  expect(match.ball.ownerId).toBe(nearest.id);
  expect(match.players[match.controlledId].team).toBe('home');
  expect(match.encounter).toBeNull();
  expect(answerShot(match, 'Punch')).toBe(false);
});

test('a manual command with no rival in range cannot dribble', () => {
  const match = createMatch(preview);
  checkEncounter(match, true);
  expect(match.encounter).toEqual({ manual: true, defenderIds: [] });
  const before = snapshot(match);
  expect(finishEncounter(match, dribble)).toBe(false);
  // No energy spent and no dice rolled.
  expect(match).toEqual(before);
});

test.each(/** @type {const} */ (['Catch', 'Punch']))(
  "the user's keeper spends energy on every %s",
  (save) => {
    const match = createMatch(preview, 5);
    Object.assign(match.players[20], { x: 12, y: 40 });
    match.ball = { ownerId: 20, x: 12, y: 40 };
    createRunner(match)(2000);
    expect(match.encounter).toMatchObject({ shot: true });
    const keeper = match.players[0];
    const before = keeper.energy;
    expect(answerShot(match, save)).toBe(true);
    expect(keeper.energy).toBe(before - 6);
  },
);

test('a rival keeper tires on a save and never drops below zero', () => {
  const match = createMatch(preview, 1);
  checkEncounter(match, true);
  finishEncounter(match, shoot);
  expect(match.lastAction).toMatchObject({ outcome: 'Saved', playerId: 11 });
  expect(match.players[11].energy).toBe(94);
  const tired = createMatch(preview, 1);
  tired.players[11].energy = 3;
  checkEncounter(tired, true);
  finishEncounter(tired, shoot);
  expect(tired.players[11].energy).toBe(0);
});

test('a keeper saves at full strength down to half his energy, then gets worse', () => {
  const fatigue = (/** @type {number} */ energy) => saveFatigue({ energy, capacity: 100 });
  expect([100, 50, 25, 0].map(fatigue)).toEqual([0, 0, 7.5, 15]);
  const goals = (/** @type {number} */ energy) => {
    let goals = 0;
    const state = createMatch(preview, 77);
    for (let i = 0; i < 2000; i++) {
      // The last shot may have left a corner to take.
      state.encounter = state.corner = null;
      newAttack(state);
      state.players[9].x = 96;
      state.players[9].energy = 100;
      state.players[11].energy = energy;
      checkEncounter(state, true);
      finishEncounter(state, shoot);
      if (state.lastAction?.outcome === 'Goal') goals++;
    }
    return goals / 2000;
  };
  const fresh = goals(100);
  expect(goals(50)).toBe(fresh);
  expect(goals(0) - fresh).toBeGreaterThan(0.1);
  expect(goals(0) - fresh).toBeLessThan(0.2);
});

/** A match whose home carrier can be placed on the pitch's centre line holding a pass just
 * received from a teammate. @param {number} seed */
function receivedPass(seed) {
  const match = createMatch(preview, seed);
  const carrier = match.players[match.controlledId];
  const passer = match.players.find((p) => p.team === 'home' && p.id !== carrier.id);
  if (!passer) throw new Error('Missing passer');
  return {
    match,
    carrier,
    /** @param {number} x */
    receiveAt(x) {
      Object.assign(carrier, { x, y: pitch.height / 2, energy: 100 });
      match.ball = { ownerId: carrier.id, x, y: pitch.height / 2 };
      match.lastAction = {
        action: 'Pass',
        actorId: passer.id,
        outcome: 'Pass complete',
        playerId: carrier.id,
        faced: [],
        critical: false,
      };
      match.encounter = null;
      checkEncounter(match, true);
    },
  };
}

test('a header is offered only after a pass received in the rival area, and resolves as a shot', () => {
  const header = commands.find((command) => command.name === 'Header');
  if (!header) throw new Error('Missing header command');
  const { match, carrier, receiveAt } = receivedPass(4);

  // Outside the area it is refused without spending energy or drawing a number.
  receiveAt(pitch.width - 30);
  expect(canHeader(match)).toBe(false);
  const before = snapshot(match);
  expect(finishEncounter(match, header)).toBe(false);
  expect(match).toEqual(before);

  // Without a pass just received, even inside the area.
  receiveAt(pitch.width - 8);
  match.lastAction = null;
  expect(canHeader(match)).toBe(false);

  receiveAt(pitch.width - 8);
  expect(canHeader(match)).toBe(true);
  expect(finishEncounter(match, header)).toBe(true);
  expect(match.lastAction).toMatchObject({ action: 'Shoot', actorId: carrier.id, header: true });
  expect(carrier.energy).toBe(100 - header.cost);
});

test('a plain shot from the same spot carries no header flag', () => {
  const { match, receiveAt } = receivedPass(4);
  receiveAt(pitch.width - 8);
  expect(finishEncounter(match, commands[2])).toBe(true);
  expect(match.lastAction?.header).toBeUndefined();
});

test.each([
  { along: 0, reach: 2 },
  { along: 12.5, reach: 3 },
  { along: 25, reach: 4 },
  { along: 45, reach: 4 },
])('$along m down the ball path an opponent reaches $reach m to either side', (spot) => {
  const { players } = createMatch(preview);
  const [from, opponent] = [players[9], players[13]];
  Object.assign(from, { x: 20, y: 34 });
  const to = { x: 70, y: 34 };
  for (const side of [-1, 1]) {
    Object.assign(opponent, { x: 20 + spot.along, y: 34 + side * (spot.reach - 0.01) });
    expect(inLane(from, to, [opponent])).toEqual([opponent]);
    opponent.y = 34 + side * (spot.reach + 0.01);
    expect(inLane(from, to, [opponent])).toEqual([]);
  }
});
