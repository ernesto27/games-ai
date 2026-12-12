import { expect, test } from 'vitest';
import { direction, move } from '../src/mapControls.js';

test('arrows and WASD share one normalized direction', () => {
  const diagonal = direction(new Set(['ArrowUp', 'KeyD', 'KeyW']));
  expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(1);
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
