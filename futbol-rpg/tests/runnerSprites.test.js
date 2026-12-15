import { expect, test } from 'vitest';
import { runnerCell } from '../src/runnerSprites.js';
import { touchPhase } from '../src/gait.js';
import { roster } from '../src/roster.js';

test('the two contact poses agree with the ball on the sheet and after complete strides', () => {
  const { strideMetres } = roster.RIV[7];
  if (!strideMetres) throw new Error('Missing Salas stride');
  for (const strides of [0, 1, 5, 37]) {
    const phase = (/** @type {number} */ t) => (((strides + t) * strideMetres) / strideMetres) % 1;
    expect(runnerCell(phase(touchPhase), 1, false)).toBe(3);
    expect(runnerCell(phase(10 / 24), 1, false)).toBe(7);
    expect(runnerCell(phase(touchPhase), 1, true)).toBe(5);
    expect(runnerCell(phase(10 / 24), 1, true)).toBe(5);
  }
});

test('the runner plants both boots at rest and holds each drawing for two sheet samples', () => {
  const phases = Array.from({ length: 24 }, (_, i) => i / 24);
  expect(new Set(phases.map((t) => runnerCell(t, 1, false))).size).toBe(12);
  for (const profile of [true, false]) {
    const cells = phases.map((t) => runnerCell(t, 1, profile));
    for (let i = 0; i < 24; i += 2) {
      expect(cells[i]).toBe(cells[i + 1]);
      expect(cells[i]).not.toBe(cells[(i + 2) % 24]);
    }
    expect(phases.every((t) => runnerCell(t, 0, profile) === 0)).toBe(true);
    expect(runnerCell(1, 1, profile)).toBe(runnerCell(0, 1, profile));
  }
});

test('the two-sheet runner lands on each contact pose before looping', () => {
  for (const profile of [true, false]) {
    expect(runnerCell(touchPhase, 0, profile, true)).toBe(0);
    expect(runnerCell(touchPhase, 1, profile, true)).toBe(1);
    expect(runnerCell((touchPhase + 0.5) % 1, 1, profile, true)).toBe(5);
    expect(runnerCell(touchPhase + 1, 1, profile, true)).toBe(1);
  }
});

test('front runners alternate their contact poses at low speed', () => {
  const oppositeTouch = (touchPhase + 0.5) % 1;
  expect(runnerCell(touchPhase, 0.25, false, true)).toBe(1);
  expect(runnerCell(oppositeTouch, 0.25, false, true)).toBe(5);
  expect(runnerCell(touchPhase, 0.25, false)).toBe(3);
  expect(runnerCell(oppositeTouch, 0.25, false)).toBe(7);
});
