import { ankleReach, runningStance, touchPhase } from './gait.js';

export const radius = 33;
const lateralReach = 5;
// Slow the visible panels so they stay readable at sprint speed.
const spinScale = 0.25;
// The inside of each boot touches the ball off-centre.
const toeReach = 39;
const contactLead =
  ankleReach + toeReach + Math.sqrt(radius ** 2 - (runningStance - lateralReach) ** 2);

/** @param {ReturnType<typeof import('./gait.js').gait>} pose @param {number} metres */
export function dribble({ phase, swing }, metres) {
  const cycle = (phase + 1 - touchPhase) % 1;
  const t = (cycle * 2) % 1;
  const side = 42 * (1 - swing) - lateralReach * swing * Math.cos(cycle * Math.PI * 2);

  // A light tap lifts the ball briefly. It rolls for the rest of the step.
  const flight = Math.min(1, t / 0.42);
  const lift = 3.5 * swing ** 2 * 4 * flight * (1 - flight);

  // Ease the last part of the stop so the lead cannot retract faster than
  // the player is travelling. Both speeds reach zero together.
  const reach = swing * swing * (3 - 2 * swing);
  const push = 7 * 4 * t * (1 - t);
  const lead = 80 + reach * (contactLead - 80 + push);
  const roll = spinScale * (metres / 0.11 + (lead - 80) / radius);
  return { side, lead, lift, roll };
}
