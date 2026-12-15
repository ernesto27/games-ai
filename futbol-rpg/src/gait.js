import { topSpeed } from './scroll.js';

export const directions = [
  'Front',
  'Front right',
  'Right',
  'Rear right',
  'Rear',
  'Rear left',
  'Left',
  'Front left',
];

// Sagittal plane, in drawing units. Forward is positive, ground is zero.
// Each shoe moves backwards at ground speed during the first fifth of its cycle.
export const touchPhase = 22 / 24;
export const ankleReach = 132;
export const runningStance = 19;
const stride = [
  [0, 90, 0],
  [0.2, -90, 0],
  [0.28, -143, 42],
  [0.4, -149, 128],
  [0.52, -96, 157],
  [0.68, 16, 114],
  [0.83, 119, 63],
  [touchPhase, ankleReach, 24],
  [1, 90, 0],
];

// Ground speed in drawing units per cycle while the boot is planted.
const plantedVelocity = (stride[1][1] - stride[0][1]) / stride[1][0];

/** Velocity at keyframe `i` while the boot is in the air. Lift-off matches ground speed.
 * The boot meets the straight touchdown approach at that approach's speed. A turning
 * point gets zero velocity, so the curve cannot overshoot the furthest reach.
 * @param {number} i */
function keyVelocity(i) {
  if (i === 1) return [plantedVelocity, 0];
  const [before, ...previous] = stride[i - 1];
  const [time, ...current] = stride[i];
  const [after, ...next] = stride[i + 1];
  if (i === stride.length - 2)
    return current.map((value, axis) => (next[axis] - value) / (after - time));
  return current.map((value, axis) =>
    (next[axis] - value) * (value - previous[axis]) > 0
      ? (next[axis] - previous[axis]) / (after - before)
      : 0,
  );
}

/** @param {number} phase */
function foot(phase) {
  const i = stride.findIndex(([time]) => time > phase);
  const [start, x, h] = stride[i - 1];
  const [end, nextX, nextH] = stride[i];
  const t = (phase - start) / (end - start);
  // The planted boot moves in a straight line so it never slides against the grass.
  // The touchdown approach stays straight too: a curve there would reach past the
  // leg's length while the hips are at their lowest.
  if (i === 1 || i === stride.length - 1)
    return { forward: x + t * (nextX - x), lift: h + t * (nextH - h) };
  // Curve through the swing keyframes so the boot eases in and out instead of turning
  // sharp corners. The velocities come from the neighbouring keyframes (Hermite spline).
  const span = end - start;
  const [vx0, vh0] = keyVelocity(i - 1);
  const [vx1, vh1] = keyVelocity(i);
  const t2 = t * t;
  const t3 = t2 * t;
  const a = 2 * t3 - 3 * t2 + 1;
  const b = t3 - 2 * t2 + t;
  const c = -2 * t3 + 3 * t2;
  const d = t3 - t2;
  return {
    forward: a * x + b * span * vx0 + c * nextX + d * span * vx1,
    lift: Math.max(0, a * h + b * span * vh0 + c * nextH + d * span * vh1),
  };
}

/** @param {number} phase @param {number} speed @param {number} seconds */
export function gait(phase, speed, seconds) {
  const swing = speed / topSpeed;
  const bounce = Math.cos(4 * Math.PI * (phase - 0.1));
  const breath = (1 - swing) * Math.sin(seconds * 2.6);
  // Bend the knees before solving the joints so the boots stay planted.
  const strideHeight = 238 - swing * (24 + 11 * bounce);
  const hip = strideHeight + 2 * breath;
  const legs = [-1, 1].map((side) => {
    const step = (phase + (side + 1) / 4) % 1;
    const { forward, lift } = foot(step);
    const ankle = { z: forward * swing, y: 18 + lift * swing };
    const knee = kneePosition(hip, ankle);
    const arm = -Math.cos((step + 0.13) * Math.PI * 2) * swing;
    return { side, ankle, knee, arm };
  });
  return { hip, breath, strideHeight, swing, legs, phase };
}

/** @param {number} hip @param {{y:number,z:number}} ankle */
export function kneePosition(hip, ankle) {
  // Intersect equal-radius circles at the hip and ankle to keep both bones rigid.
  const drop = hip - ankle.y;
  const distance = Math.hypot(ankle.z, drop);
  const bend = Math.sqrt(Math.max(0, 112 ** 2 - (distance / 2) ** 2)) / distance;
  return { z: ankle.z / 2 + drop * bend, y: hip - drop / 2 + ankle.z * bend };
}
