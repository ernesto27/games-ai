import { expect, test } from 'vitest';
import { preview } from './fixture.js';
import { passRivals } from '../src/actions.js';
import { modes } from '../src/difficulty.js';
import { checkEncounter, commands, finishEncounter } from '../src/encounters.js';
import { createMatch } from '../src/simulation.js';

/** @typedef {import('../src/difficulty.js').Mode} Mode */

/** Shots that go in out of 400, from one spot in the area.
 * @param {'home'|'away'} side @param {Mode | null} mode */
function goals(side, mode) {
  let scored = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const match = createMatch(preview, seed * 7919);
    const shooter = match.players.find((p) => p.team === side && p.role === 'forward');
    if (!shooter) throw new Error('Missing forward');
    // Everyone else stays clear of the shot.
    for (const p of match.players) if (p.role !== 'keeper') p.y = 2;
    Object.assign(shooter, { x: side === 'home' ? 93 : 12, y: 34 });
    match.controlledId = shooter.id;
    match.ball = { x: shooter.x, y: shooter.y, ownerId: shooter.id };
    match.kickoffPass = false;
    match.mode = mode;
    checkEncounter(match, true);
    finishEncounter(match, commands[2]);
    if (match.lastAction?.outcome === 'Goal') scored++;
  }
  return scored;
}

test('each harder mode helps the rival and hurts the user', () => {
  const { easy, regular, hard } = modes;
  expect(goals('home', easy)).toBeGreaterThan(goals('home', regular));
  expect(goals('home', regular)).toBeGreaterThan(goals('home', hard));
  expect(goals('away', easy)).toBeLessThan(goals('away', regular));
  expect(goals('away', regular)).toBeLessThan(goals('away', hard));
});

test('a marker only fights for passes that go forward or far', () => {
  const { players } = createMatch(preview);
  const from = { ...players[5], x: 40, y: 34 };
  const marker = { ...players[15], id: 99 };
  /** @param {number} x @param {Mode | null} mode */
  const rivals = (x, mode) => {
    const to = { ...players[7], x, y: 34 };
    // Beyond the receiver, so he is not on the ball's path.
    Object.assign(marker, { x: x + Math.sign(x - 40) * 5, y: 34 });
    return passRivals(from, to, [marker], mode);
  };
  expect(rivals(50, modes.regular)).toEqual([marker]);
  expect(rivals(30, modes.regular)).toEqual([]);
  expect(rivals(15, modes.regular)).toEqual([marker]);
  expect(rivals(50, null)).toEqual([]);
});
