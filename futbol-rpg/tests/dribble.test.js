import { expect, test } from 'vitest';
import { dribble, radius } from '../src/dribble.js';
import { gait, touchPhase } from '../src/gait.js';
import { advanceRun, topSpeed, stopSeconds } from '../src/scroll.js';
import { selectKit } from '../src/kits.js';

test('each touch aligns the grounded ball with the extended boot', () => {
  for (const i of [0, 1]) {
    const pose = gait((touchPhase + i / 2) % 1, topSpeed, 0);
    const ball = dribble(pose, 0);
    const foot = pose.legs[i];
    const toe = foot.ankle.z + 39;
    expect(Math.sign(ball.side)).toBe(foot.side);
    expect(Math.hypot(ball.lead - toe, ball.side - foot.side * 19)).toBeCloseTo(radius);
    expect(ball.lift).toBeCloseTo(0);
  }
});

test('close control keeps most of each step on the grass', () => {
  const samples = Array.from({ length: 120 }, (_, i) => dribble(gait(i / 120, topSpeed, 0), 0));
  const leads = samples.map((ball) => ball.lead);
  expect(Math.max(...leads) - Math.min(...leads)).toBeLessThanOrEqual(7);
  expect(Math.max(...samples.map((ball) => Math.abs(ball.side)))).toBeLessThanOrEqual(5);
  const peak = Math.max(...samples.map((ball) => ball.lift));
  expect(peak).toBeGreaterThan(0);
  expect(peak).toBeLessThanOrEqual(3.5);
  expect(samples.filter((ball) => ball.lift === 0).length).toBeGreaterThan(60);
});

test('the ball turns a quarter revolution per circumference when lead stays fixed', () => {
  const pose = gait(0, topSpeed, 0);
  expect(dribble(pose, 2 * Math.PI * 0.11).roll - dribble(pose, 0).roll).toBeCloseTo(Math.PI / 2);
});

test.each(['', '?kit=river'])(
  'braking from any foot phase settles without reversing %s',
  (query) => {
    const { strideMetres } = selectKit(query);
    for (let frame = 0; frame < 24; frame++) {
      let previous = 0;
      for (let tick = 0; tick <= 24; tick++) {
        const step = advanceRun(1, false, (tick / 24) * stopSeconds);
        const distance = step.metres + (strideMetres * frame) / 24;
        const ball = dribble(gait((distance / strideMetres) % 1, step.speed, 0), distance);
        expect(ball.roll).toBeGreaterThanOrEqual(previous);
        previous = ball.roll;
        if (!step.speed) expect(ball).toMatchObject({ side: 42, lift: 0, lead: 80 });
      }
    }
  },
);
