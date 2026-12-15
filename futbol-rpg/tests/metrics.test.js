import { expect, test } from 'vitest';
import { debugMessage, loadingMessage } from '../src/metrics.js';

test('reports fractional progress as a percentage', () => {
  expect(loadingMessage(0.456)).toBe('Loading artwork… 46%');
});

test('shows measured frame interval alongside the active scene', () => {
  expect(debugMessage(59.8, 1000 / 60, 'Pitch')).toBe('60 FPS · 16.67 ms · Scene: Pitch');
});
