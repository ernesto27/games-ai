import { expect, test } from 'vitest';
import { trackingPitch } from '../src/trackingShot.js';

test.each([1, -1])(
  'the tracking shot toward %i never mirrors the player drawn on it',
  (heading) => {
    let mirrored = 1;
    /** @type {number[]} */
    const saved = [];
    const noop = () => {};
    // Follow only the horizontal flips a real canvas would keep.
    const ctx = {
      save: () => saved.push(mirrored),
      restore: () => (mirrored = saved.pop() ?? 1),
      scale: (/** @type {number} */ x) => (mirrored *= Math.sign(x)),
      translate: noop,
      rotate: noop,
      drawImage: noop,
      fillRect: noop,
      beginPath: noop,
      moveTo: noop,
      lineTo: noop,
      fill: noop,
    };
    const backdrop = { sky: {}, cloud: {} };
    trackingPitch(
      /** @type {CanvasRenderingContext2D} */ (/** @type {unknown} */ (ctx)),
      /** @type {import('../src/passArt.js').Backdrop} */ (backdrop),
      0.5,
      0,
      heading,
    );
    expect(mirrored).toBe(1);
    expect(saved).toEqual([]);
  },
);
