import { expect, test } from 'vitest';
import { advance, advanceRun, topSpeed } from '../src/scroll.js';

test.each([30, 60, 144])('covers the same distance at %i FPS', (fps) => {
  let speed = 0;
  let distance = 0;
  for (const running of [true, false]) {
    for (let frame = 0; frame < fps * 3; frame++) {
      const step = advance(speed, running, 1 / fps);
      distance += step.metres;
      speed = step.speed;
    }
    expect(speed).toBe(running ? topSpeed : 0);
  }
  expect(distance).toBeCloseTo(3 * topSpeed, 8);
});

test('braking mid-ramp reaches rest without reversing', () => {
  const start = advance(0, true, 0.5);
  expect(start.speed).toBe(2.5);
  expect(advance(start.speed, false, 1)).toEqual({ speed: 0, metres: start.metres });
  expect(advance(0, false, 1)).toEqual({ speed: 0, metres: 0 });
});

test.each([30, 60, 144])('player eases into a run and comes to a full stop at %i FPS', (fps) => {
  let progress = 0;
  let metres = 0;
  for (const moving of [true, false]) {
    for (let i = 0; i < fps; i++) {
      const step = advanceRun(progress, moving, 1 / fps);
      if (i === 0) {
        expect(step.speed).toBeGreaterThan(0);
        expect(step.speed).toBeLessThan(topSpeed);
      }
      progress = step.progress;
      metres += step.metres;
    }
    expect(progress).toBe(moving ? 1 : 0);
  }
  // One second of input plus half the difference in the two ramp times.
  expect(metres).toBeCloseTo(topSpeed * 1.04, 8);
  expect(advanceRun(progress, false, 1)).toEqual({ progress: 0, speed: 0, metres: 0 });
});

test('a tap and quick restart reverse the transition without resetting pace', () => {
  const tap = advanceRun(0, true, 0.11);
  const coast = advanceRun(tap.progress, false, 0.05);
  expect(coast.speed).toBeLessThan(tap.speed);
  expect(coast.speed).toBeGreaterThan(0);
  expect(advanceRun(coast.progress, true, 0).speed).toBe(coast.speed);
  expect(advanceRun(coast.progress, true, 0.01).speed).toBeGreaterThan(coast.speed);
});
