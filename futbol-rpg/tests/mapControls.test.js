import { expect, test } from 'vitest';
import { passTargets } from '../src/actions.js';
import { preview } from '../src/match.js';
import { createMatch, move } from '../src/simulation.js';
import { direction, nextReceiver } from '../src/mapControls.js';

test('arrows and WASD share the same axes', () => {
  const diagonal = direction(new Set(['ArrowUp', 'KeyD', 'KeyW']));
  const next = move({ x: 0, y: 34 }, diagonal, 1);
  expect(Math.hypot(next.x, next.y - 34)).toBeCloseTo(9);
  expect(diagonal.x).toBe(-diagonal.y);
  expect(direction(new Set(['ArrowLeft', 'KeyD']))).toEqual({ x: 0, y: 0 });
  expect(direction(new Set(['KeyS', 'ArrowDown']))).toEqual({ x: 0, y: 1 });
});
test('travel depends on time and respects the pitch boundaries', () => {
  const start = { x: 52.5, y: 34 };
  const right = direction(new Set(['KeyD']));
  const half = move(start, right, 0.5);
  expect(move(half, right, 0.5)).toEqual({ x: start.x + 9, y: start.y });
  expect(move(start, direction(new Set(['KeyA', 'KeyW'])), 20)).toEqual({ x: 0, y: 0 });
  expect(move(start, direction(new Set(['ArrowRight', 'ArrowDown'])), 20)).toEqual({
    x: 105,
    y: 68,
  });
});

test('receiver navigation follows pitch positions and stops at the edge', () => {
  const targets = passTargets(createMatch(preview));
  expect(targets[0].number).toBe(7);
  expect(targets[nextReceiver(targets, 0, 'ArrowUp')].number).toBe(6);
  expect(targets[nextReceiver(targets, 0, 'KeyS')].number).toBe(8);
  expect(targets.some((p) => p.role === 'keeper')).toBe(false);
  const leftmost = targets.findIndex((p) => p.number === 3);
  expect(nextReceiver(targets, leftmost, 'ArrowLeft')).toBe(leftmost);
});

test('cycling reaches every teammate even if markers overlap', () => {
  const targets = passTargets(createMatch(preview)).map((p) => ({ ...p, x: 5, y: 5 }));
  let index = 0;
  const ids = new Set();
  for (let i = 0; i < targets.length; i++) {
    ids.add(targets[index].id);
    index = nextReceiver(targets, index, 'KeyE');
  }
  expect([...ids].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 10]);
  expect(index).toBe(0);
  expect(nextReceiver(targets, index, 'KeyQ')).toBe(targets.length - 1);
});
