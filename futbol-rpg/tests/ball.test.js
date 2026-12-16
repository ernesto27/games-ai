import { expect, test } from 'vitest';
import { drawBall } from '../src/ball.js';

/** A stand-in 2D context that records the ball's shadow and rejects a negative ellipse
 * radius the way a browser canvas does. */
function recordingContext() {
  /** @type {number[][]} */
  const ellipses = [];
  /** @type {number[][]} */
  const translations = [];
  const gradient = { addColorStop() {} };
  const ctx = new Proxy(
    {
      ellipse(/** @type {number[]} */ ...args) {
        if (args[2] < 0 || args[3] < 0) throw new RangeError('IndexSizeError: negative radius');
        ellipses.push(args);
      },
      translate(/** @type {number[]} */ ...args) {
        translations.push(args);
      },
      createRadialGradient: () => gradient,
    },
    { get: (target, key) => (key in target ? Reflect.get(target, key) : () => {}) },
  );
  return {
    ctx: /** @type {CanvasRenderingContext2D} */ (/** @type {unknown} */ (ctx)),
    ellipses,
    translations,
  };
}

test('a ball that drops below the ground, like a goal falling into the net, rests on it', () => {
  const ball = { lead: 0, side: 0, lift: -108, roll: 0 };
  const fallen = recordingContext();
  expect(() => drawBall(fallen.ctx, ball, 0, 600, 510, 1)).not.toThrow();
  const grounded = recordingContext();
  drawBall(grounded.ctx, { ...ball, lift: 0 }, 0, 600, 510, 1);
  expect(fallen.ellipses).toEqual(grounded.ellipses);
  expect(fallen.translations).toEqual(grounded.translations);
});
