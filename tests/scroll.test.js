import { expect, test } from 'vitest';
import { advance, topSpeed } from '../src/scroll.js';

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
