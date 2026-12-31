import { pitch, ticksPerSecond } from './match.js';

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */

// The user's match plays each half of 45 minutes in one real minute.
const clockScale = 45;
export const halfMinutes = 45;
export const halfTicks = (halfMinutes * 60 * ticksPerSecond) / clockScale;
// Added time would fly by at that pace, so each of its minutes lasts three real seconds.
const addedMinuteTicks = 3 * ticksPerSecond;
const mostMinutes = 5;
// The minutes each stoppage is worth. A half without any ends on time.
const worth = { Goal: 0.5, Foul: 0.5, Penalty: 1, Corner: 0.25 };
// The referee lets an attack finish while the ball is this close to the goal it goes for, but for no
// more than a minute.
const attackMetres = 30;

/** Note a stoppage of the user's match for the referee to add. What happens in added time itself
 * adds no more. @param {Match} match @param {keyof typeof worth} kind */
export function countStoppage({ cpu, addedTime }, kind) {
  if (cpu && addedTime.minutes === null) addedTime.owed += worth[kind];
}

/** Match seconds on the user's clock. The second half starts at 45:00 whatever the first one lasted.
 * @param {Match} match */
export function matchSeconds({ tick, half, halfStartTick }) {
  const ticks = tick - halfStartTick;
  const played = (Math.min(ticks, halfTicks) * clockScale) / ticksPerSecond;
  const added = (Math.max(0, ticks - halfTicks) * 60) / addedMinuteTicks;
  return Math.floor((half === '1st' ? 0 : halfMinutes * 60) + played + added);
}

/** Whether a team is about to finish a play worth waiting for. @param {Match} match */
function attacking({ encounter, corner, freeKick, penalty, kickoffPass, ball, players }) {
  if (encounter?.shot || corner || freeKick || penalty) return true;
  if (kickoffPass || ball.ownerId === null) return false;
  const { team, role } = players[ball.ownerId];
  const goalX = team === 'home' ? pitch.width : 0;
  return role !== 'keeper' && Math.hypot(ball.x - goalX, ball.y - pitch.height / 2) < attackMetres;
}

/** Whether the half is over. The referee announces the added minutes as its 45 run out.
 * @param {Match} match */
export function halfOver(match) {
  const { addedTime } = match;
  const over = match.tick - match.halfStartTick - halfTicks;
  if (over < 0) return false;
  addedTime.minutes ??= Math.min(mostMinutes, Math.round(addedTime.owed));
  const left = addedTime.minutes * addedMinuteTicks - over;
  return left <= 0 && (left <= -addedMinuteTicks || !attacking(match));
}
