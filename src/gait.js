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

/** @param {number} phase */
function foot(phase) {
  const i = stride.findIndex(([time]) => time > phase);
  const [start, x, h] = stride[i - 1];
  const [end, nextX, nextH] = stride[i];
  const t = (phase - start) / (end - start);
  return { forward: x + t * (nextX - x), lift: h + t * (nextH - h) };
}

/** @param {number} phase @param {number} speed @param {number} seconds */
export function gait(phase, speed, seconds) {
  const effort = speed / topSpeed;
  const weight = Math.min(1, speed / 3);
  const swing = weight * (0.6 + 0.4 * effort);
  const bounce = Math.cos(4 * Math.PI * (phase - 0.1));
  const hip = 238 - swing * (24 + 11 * bounce);
  const breath = (1 - weight) * Math.sin(seconds * 2.6);
  const legs = [-1, 1].map((side) => {
    const step = (phase + (side + 1) / 4) % 1;
    const { forward, lift } = foot(step);
    const ankle = { z: forward * swing, y: 18 + lift * swing };
    // Intersect equal-radius circles at the hip and ankle to keep both bones rigid.
    const drop = hip - ankle.y;
    const distance = Math.hypot(ankle.z, drop);
    const bend = Math.sqrt(Math.max(0, 112 ** 2 - (distance / 2) ** 2)) / distance;
    const knee = { z: ankle.z / 2 + drop * bend, y: hip - drop / 2 + ankle.z * bend };
    const arm = -Math.cos((step + 0.13) * Math.PI * 2) * swing;
    return { side, ankle, knee, arm };
  });
  return { hip, breath, swing, legs, phase };
}

/** @param {number} angle @param {number} target @param {number} seconds */
export function turn(angle, target, seconds) {
  const delta = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
  const limit = seconds * Math.PI * 4;
  return angle + Math.max(-limit, Math.min(limit, delta));
}
