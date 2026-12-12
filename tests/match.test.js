import { expect, test } from 'vitest';
import { clock, energyLevel } from '../src/match.js';

test('formats elapsed time including stoppage time', () => {
  expect(clock(0)).toBe('00:00');
  expect(clock(59.99)).toBe('00:59');
  expect(clock(60)).toBe('01:00');
  expect(clock(6045)).toBe('100:45');
});
test('clamps energy to the player capacity', () => {
  expect(energyLevel(-3, 80)).toBe(0);
  expect(energyLevel(34, 80)).toBe(34);
  expect(energyLevel(90, 80)).toBe(80);
  expect(energyLevel(10, 0)).toBe(0);
});
