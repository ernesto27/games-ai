import { expect, test } from 'vitest';
import { passTargets } from '../src/actions.js';
import { startCorner } from '../src/corners.js';
import { sequence, stadiumCornerMs } from '../src/director.js';
import { canHeader, commands, finishEncounter, forceCorner } from '../src/encounters.js';
import { inPenaltyArea, preview } from '../src/match.js';
import { answerShot, createMatch, createRunner } from '../src/simulation.js';

const command = (/** @type {string} */ name) => {
  const found = commands.find((c) => c.name === name);
  if (!found) throw new Error('Missing ' + name);
  return found;
};

/** A home corner waiting for its receiver. @param {number} [seed] */
function homeCorner(seed = 1) {
  const match = createMatch(preview, seed);
  match.kickoffPass = false;
  startCorner(match, 'home', 10);
  match.encounter = { defenderIds: [], manual: true };
  const receivers = passTargets(match).filter((p) => inPenaltyArea(p, 'home'));
  return { match, receivers };
}

/** The first seed whose cross reaches the receiver. */
function completedCross() {
  for (let seed = 1; seed < 100; seed++) {
    const { match, receivers } = homeCorner(seed);
    finishEncounter(match, command('Pass'), receivers[0].id);
    if (match.lastAction?.outcome === 'Pass complete') return { match, receiver: receivers[0] };
  }
  throw new Error('No completed cross');
}

test('about half the blocked shots go out for a corner on the side they were hit from', () => {
  let blocked = 0;
  let corners = 0;
  for (let i = 1; i <= 400; i++) {
    // Neighbouring seeds open on nearly the same draw, so spread them out.
    const match = createMatch(preview, i * 7919);
    match.kickoffPass = false;
    const shooter = match.players[9];
    Object.assign(shooter, { x: 80, y: 40 });
    Object.assign(match.players[14], { x: 90, y: 37.6 });
    match.ball = { ownerId: 9, x: 80, y: 40 };
    match.encounter = { defenderIds: [], manual: true };
    finishEncounter(match, command('Shoot'));
    if (match.lastAction?.outcome !== 'Blocked') continue;
    blocked++;
    if (match.corner !== 'kick') {
      expect(match.lastAction.cornerWon).toBeUndefined();
      continue;
    }
    corners++;
    // The referee gives it before the kick is taken.
    const script = sequence(match.lastAction, match.players, { referee: true });
    expect(script.clips.at(-1)?.scene).toBe('whistle');
    expect(script.call).toBe('Corner');
    expect(match.controlledId).toBe(9);
    expect(match.ball).toEqual({ ownerId: 9, x: 105, y: 68 });
    expect(match.encounter).not.toBeNull();
  }
  expect(blocked).toBeGreaterThan(50);
  expect(corners / blocked).toBeGreaterThan(0.4);
  expect(corners / blocked).toBeLessThan(0.7);
});

/** @param {'home'|'away'} side @param {number} seed @param {import('../src/actions.js').Save} [save] */
function openShot(side, seed, save) {
  const match = createMatch(preview, seed);
  match.kickoffPass = false;
  const id = side === 'home' ? 9 : 20;
  const x = side === 'home' ? 91 : 14;
  // Nobody but the keeper can stop it.
  for (const p of match.players) if (p.role !== 'keeper') p.x = 52;
  Object.assign(match.players[id], { x, y: 40 });
  match.controlledId = id;
  match.ball = { ownerId: id, x, y: 40 };
  match.encounter = { defenderIds: [], manual: true, ...(save && { shot: true }) };
  if (save) answerShot(match, save);
  else finishEncounter(match, command('Shoot'));
  return match;
}

test.each([
  { side: /** @type {const} */ ('away'), save: /** @type {const} */ ('Punch'), goalX: 0 },
  { side: /** @type {const} */ ('away'), save: /** @type {const} */ ('Catch'), goalX: 0 },
  { side: /** @type {const} */ ('home'), save: undefined, goalX: 105 },
])('most shots punched away give $side a corner ($save)', ({ side, save, goalX }) => {
  let punched = 0;
  let corners = 0;
  for (let i = 1; i <= 1000; i++) {
    const match = openShot(side, i * 7919, save);
    const outcome = match.lastAction?.outcome;
    if (outcome !== 'Punched' && outcome !== 'Loose ball') {
      // A held ball or a goal never gives a corner.
      expect(match.corner).toBeNull();
      continue;
    }
    punched++;
    if (match.corner !== 'kick') continue;
    corners++;
    // The shot came from y 40, so the ball goes out on the other side.
    expect(match.ball).toEqual({ ownerId: match.controlledId, x: goalX, y: 0 });
    expect(match.players[match.controlledId].team).toBe(side);
  }
  expect(punched).toBeGreaterThan(50);
  expect(corners / punched).toBeGreaterThan(0.55);
  expect(corners / punched).toBeLessThan(0.85);
});

test('a corner puts four finishers in the area, one short, and must be taken with a pass', () => {
  const { match, receivers } = homeCorner();
  expect(receivers).toHaveLength(4);
  const [nearest] = passTargets(match);
  expect(Math.hypot(nearest.x - 105, nearest.y)).toBeLessThan(12);
  expect(finishEncounter(match, null)).toBe(false);
  expect(finishEncounter(match, command('Shoot'))).toBe(false);
  expect(finishEncounter(match, command('Pass'), receivers[0].id)).toBe(true);
  // Only the receiver's marker challenges a cross, however crowded its path is.
  expect(match.lastAction?.faced.length).toBeLessThanOrEqual(1);
  expect(match.lastAction?.corner).toBe(true);
});

test('the receiver heads the cross or brings it down, and nothing else', () => {
  const headed = completedCross();
  expect(headed.match.corner).toBe('control');
  expect(headed.match.controlledId).toBe(headed.receiver.id);
  expect(canHeader(headed.match)).toBe(true);
  expect(finishEncounter(headed.match, command('Shoot'))).toBe(false);
  expect(finishEncounter(headed.match, command('Header'))).toBe(true);
  expect(headed.match.lastAction).toMatchObject({ action: 'Shoot', header: true });

  const { match, receiver } = completedCross();
  expect(finishEncounter(match, null)).toBe(true);
  expect(match.corner).toBeNull();
  expect(match.encounter).toBeNull();
  expect(match.ball.ownerId).toBe(receiver.id);
  // His marker is already beside him, so the menu does not open again at once.
  createRunner(match)(100);
  expect(match.encounter).toBeNull();
});

test('a short corner goes straight back to normal play', () => {
  for (let seed = 1; seed < 100; seed++) {
    const { match } = homeCorner(seed);
    finishEncounter(match, command('Pass'), passTargets(match)[0].id);
    if (match.lastAction?.outcome !== 'Pass complete') continue;
    expect(match.corner).toBeNull();
    expect(match.encounter).toBeNull();
    return;
  }
  throw new Error('No completed short corner');
});

test.each(/** @type {const} */ (['Catch', 'Punch']))(
  "a rival corner plays by itself up to the header, which waits for the user's keeper (%s)",
  (save) => {
    const headers = new Set();
    for (let i = 1; i <= 60; i++) {
      const match = createMatch(preview, i * 7919);
      match.kickoffPass = false;
      startCorner(match, 'away', 60);
      const run = createRunner(match);
      run(1000);
      // He waits at the flag first.
      expect(match.lastAction).toBeNull();
      for (let frame = 0; frame < 60 && !match.lastAction; frame++) run(17);
      expect(match.lastAction).toMatchObject({ action: 'Pass', corner: true });
      if (match.corner !== 'control') continue;
      const cross = match.lastAction;
      run(17);
      // The header is pending: no roll has been made, and play stands still.
      expect(match.encounter).toMatchObject({ shot: true });
      expect(match.lastAction).toBe(cross);
      const { tick } = match;
      run(1000);
      expect(match.tick).toBe(tick);
      expect(finishEncounter(match, null)).toBe(false);
      expect(finishEncounter(match, command('Shoot'))).toBe(false);
      expect(answerShot(match, save)).toBe(true);
      expect(match.lastAction).toMatchObject({ action: 'Shoot', header: true, save });
      expect(match.corner).not.toBe('control');
      headers.add(match.lastAction?.outcome);
    }
    expect(headers.size).toBeGreaterThan(1);
  },
);

test('the debug tool forces a home corner at any moment, even before the kickoff', () => {
  const match = createMatch(preview);
  expect(match.kickoffPass).toBe(true);
  match.ball = { ownerId: 20, x: 40, y: 50 };
  match.controlledId = 20;
  forceCorner(match, 'home');
  expect(match.corner).toBe('kick');
  expect(match.encounter).not.toBeNull();
  expect(match.ball).toEqual({ ownerId: 9, x: 105, y: 68 });
  finishEncounter(match, command('Pass'), passTargets(match)[0].id);
  expect(match.kickoffPass).toBe(false);

  // It never interrupts a menu that is already open.
  const busy = createMatch(preview);
  busy.encounter = { defenderIds: [], manual: true };
  forceCorner(busy, 'home');
  expect(busy.corner).toBeNull();
});

test('the debug tool also forces a rival corner, which he takes himself', () => {
  const match = createMatch(preview);
  match.ball.y = 10;
  forceCorner(match, 'away');
  expect(match.encounter).toBeNull();
  expect(match.ball).toEqual({ ownerId: 20, x: 0, y: 0 });
  const run = createRunner(match);
  for (let frame = 0; frame < 200 && !match.lastAction; frame++) run(17);
  expect(match.lastAction).toMatchObject({ action: 'Pass', actorId: 20, corner: true });
});

test('the corner kick has no run-up', () => {
  const { match, receivers } = homeCorner();
  finishEncounter(match, command('Pass'), receivers[0].id);
  if (!match.lastAction) throw new Error('Missing cross');
  const scenes = sequence(match.lastAction, match.players, { stadiumPass: () => true }).clips;
  expect(scenes[0].scene).toBe('strike');
});

test('a drawn corner replaces the strike and the flight', () => {
  const { match, receiver } = completedCross();
  if (!match.lastAction) throw new Error('Missing cross');
  const art = {
    stadiumPass: () => true,
    sideRun: () => true,
    corner: (/** @type {number} */ id) => id === 9,
  };
  expect(sequence(match.lastAction, match.players, art).clips).toEqual([
    { scene: 'corner', durationMs: stadiumCornerMs, playerId: 9, number: match.players[9].number },
  ]);
  // Only the kick itself: the receiver's header keeps its own scenes.
  finishEncounter(match, command('Header'));
  expect(match.lastAction?.actorId).toBe(receiver.id);
  if (!match.lastAction) throw new Error('Missing header');
  const header = sequence(match.lastAction, match.players, art).clips.map((c) => c.scene);
  expect(header).not.toContain('corner');
});

/** An unchallenged ordinary pass to a teammate at x, tried until one arrives.
 * @param {number} actorId @param {number} receiverId @param {number} x */
function completedPass(actorId, receiverId, x) {
  for (let seed = 1; seed < 100; seed++) {
    const match = createMatch(preview, seed);
    match.kickoffPass = false;
    for (const p of match.players) p.y = 2;
    Object.assign(match.players[actorId], { x: 52, y: 34 });
    Object.assign(match.players[receiverId], { x, y: 34 });
    match.controlledId = actorId;
    match.ball = { ownerId: actorId, x: 52, y: 34 };
    match.encounter = { defenderIds: [], manual: true };
    expect(finishEncounter(match, command('Pass'), receiverId)).toBe(true);
    if (match.lastAction?.outcome === 'Pass complete') return match;
  }
  throw new Error('No completed pass');
}

test("a pass the user completes in the rival's area stops play for his choice", () => {
  const match = completedPass(9, 10, 95);
  expect(match.controlledId).toBe(10);
  expect(match.encounter).toMatchObject({ manual: true });
  expect(canHeader(match)).toBe(true);
  // Declining plays on and does not ask again.
  expect(finishEncounter(match, null)).toBe(true);
  expect(match.encounter).toBeNull();
});

test('a pass outside the area, or by the rival, does not stop play', () => {
  expect(completedPass(9, 10, 80).encounter).toBeNull();
  expect(completedPass(20, 19, 10).encounter).toBeNull();
});
