import { expect, test } from 'vitest';
import { gait, turn } from '../src/gait.js';
import { topSpeed } from '../src/scroll.js';

test('thigh and shin lengths stay fixed during acceleration and running', () => {
  for (const speed of [0, 1, 3, 5, topSpeed]) {
    for (let frame = 0; frame < 120; frame++) {
      const { hip, legs } = gait(frame / 120, speed, 0);
      for (const { ankle, knee } of legs) {
        expect(Math.hypot(hip - knee.y, knee.z)).toBeCloseTo(112, 6);
        expect(Math.hypot(knee.y - ankle.y, knee.z - ankle.z)).toBeCloseTo(112, 6);
        expect(ankle.y).toBeGreaterThanOrEqual(18);
      }
    }
  }
});

test('feet alternate contact, pass through flight and loop without a jump', () => {
  const pose = (/** @type {number} */ phase) => gait(phase, topSpeed, 0);
  expect(pose(0).legs[0].ankle).toEqual({ z: 90, y: 18 });
  expect(pose(0.1).legs[0].ankle).toEqual({ z: 0, y: 18 });
  expect(pose(0.2).legs[0].ankle).toEqual({ z: -90, y: 18 });
  expect(pose(0.35).legs.every((leg) => leg.ankle.y > 18)).toBe(true);
  expect(pose(0.5).legs[1].ankle).toEqual(pose(0).legs[0].ankle);
  expect(pose(1).legs[0].ankle).toEqual(pose(0).legs[0].ankle);
});

test('idle breath keeps both boots planted at any stopping phase', () => {
  expect(gait(0.4, 0, 1).breath).not.toBe(0);
  for (const { ankle } of gait(0.4, 0, 1).legs) {
    expect(ankle.y).toBe(18);
    expect(ankle.z).toBeCloseTo(0);
  }
});

test('turn takes the short route across zero without overshooting', () => {
  const target = (7 * Math.PI) / 4;
  expect(turn(0, target, 0.01)).toBeCloseTo(-Math.PI * 0.04);
  expect(turn(0, target, 1)).toBeCloseTo(-Math.PI / 4);
});
