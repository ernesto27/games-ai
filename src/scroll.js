// Preview camera only. Match movement will supply distance when the simulation exists.
export const topSpeed = 8; // metres per second
export const acceleration = 5; // metres per second squared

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
