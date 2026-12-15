// Visual pace of the front-facing stride and stadium preview.
export const topSpeed = 8; // metres per second
const acceleration = 5; // metres per second squared

/** @param {number} speed @param {boolean} running @param {number} seconds */
export function advance(speed, running, seconds) {
  const target = running ? topSpeed : 0;
  const ramp = Math.min(seconds, Math.abs(target - speed) / acceleration);
  const next = running
    ? Math.min(target, speed + acceleration * seconds)
    : Math.max(target, speed - acceleration * seconds);
  // A frame can straddle the end of the ramp.
  return { speed: next, metres: ((speed + next) * ramp) / 2 + target * (seconds - ramp) };
}

// The match responds immediately. The close-up takes a fraction of a stride
// to shift weight, with slightly more time to plant both feet on release.
const startSeconds = 0.26;
export const stopSeconds = 0.34;

/** Integral of smoothstep, so travel doesn't depend on the render rate.
 * @param {number} t */
function travel(t) {
  return t * t * t * (1 - t / 2);
}

/** @param {number} progress @param {boolean} moving @param {number} seconds */
export function advanceRun(progress, moving, seconds) {
  const duration = moving ? startSeconds : stopSeconds;
  const next = moving
    ? Math.min(1, progress + seconds / duration)
    : Math.max(0, progress - seconds / duration);
  const ramp = duration * Math.abs(travel(next) - travel(progress));
  const cruise = moving ? Math.max(0, seconds - (1 - progress) * duration) : 0;
  return {
    progress: next,
    speed: topSpeed * next * next * (3 - 2 * next),
    metres: topSpeed * (ramp + cruise),
  };
}
