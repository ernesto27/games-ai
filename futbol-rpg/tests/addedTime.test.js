import { expect, test } from 'vitest';
import { preview } from './fixture.js';
import { countStoppage, halfOver, matchSeconds } from '../src/addedTime.js';
import { forceCorner, forceFoul } from '../src/encounters.js';
import { createMatch, createRunner } from '../src/simulation.js';

/** @typedef {Parameters<typeof countStoppage>[1]} Stoppage */

const halfTicks = 3600;
const minuteTicks = 180;

/** A match at the end of the first half's 45 minutes, after these stoppages.
 * @param {Stoppage[]} [stoppages] */
function atFortyFive(stoppages = []) {
  const match = createMatch(preview);
  match.kickoffPass = false;
  for (const kind of stoppages) countStoppage(match, kind);
  match.tick = halfTicks;
  return match;
}

test('a half without stoppages ends on time', () => {
  const match = atFortyFive();
  expect(halfOver(match)).toBe(true);
  expect(match.addedTime.minutes).toBe(0);
});

test.each([
  { stoppages: ['Corner'], minutes: 0 },
  { stoppages: ['Goal', 'Foul'], minutes: 1 },
  { stoppages: ['Penalty', 'Goal', 'Corner', 'Corner'], minutes: 2 },
  { stoppages: Array(20).fill('Penalty'), minutes: 5 },
])('$minutes minutes are added after $stoppages', ({ stoppages, minutes }) => {
  const match = atFortyFive(/** @type {Stoppage[]} */ (stoppages));
  halfOver(match);
  expect(match.addedTime.minutes).toBe(minutes);
  // What happens from then on adds nothing.
  countStoppage(match, 'Penalty');
  expect(match.addedTime).toMatchObject({ minutes });
  match.tick += minutes * minuteTicks;
  expect(matchSeconds(match)).toBe((45 + minutes) * 60);
  expect(halfOver(match)).toBe(true);
});

test('the referee waits for an attack to end, but a minute at most', () => {
  const match = atFortyFive();
  const forward = match.players.find((p) => p.team === 'home' && p.role === 'forward');
  if (!forward) throw new Error('Missing forward');
  Object.assign(forward, { x: 90, y: 34 });
  match.ball = { ownerId: forward.id, x: 90, y: 34 };
  expect(halfOver(match)).toBe(false);
  match.tick += minuteTicks - 1;
  expect(halfOver(match)).toBe(false);
  match.tick++;
  expect(halfOver(match)).toBe(true);
});

test('the second half starts at 45:00 and owes nothing for the first', () => {
  const match = atFortyFive(['Penalty']);
  createRunner(match)(20000, () => ({ x: 0, y: 0 }));
  for (let i = 0; i < 50 && match.half === '1st'; i++) {
    match.encounter = null;
    createRunner(match)(500, () => ({ x: 0, y: 0 }));
  }
  expect(match.half).toBe('2nd');
  expect(match.halfStartTick).toBeGreaterThanOrEqual(halfTicks + minuteTicks);
  expect(match.addedTime).toEqual({ owed: 0, minutes: null });
  expect(matchSeconds(match)).toBe(45 * 60);
});

test('fouls, penalties and corners count as they are given', () => {
  const owed = (/** @type {(match: ReturnType<typeof createMatch>) => void} */ stop) => {
    const match = createMatch(preview);
    stop(match);
    return match.addedTime.owed;
  };
  expect(owed((match) => forceFoul(match, 'home', true))).toBe(1);
  expect(owed((match) => forceCorner(match, 'home'))).toBe(0.25);
});
