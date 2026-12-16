/** @typedef {import('./formations.js').Formation} Formation */

export const preview = {
  // Ratings on a 0–100 scale for the four roles in the preview formation.
  ratings: {
    keeper: { dribble: 35, pass: 60, shoot: 25, tackle: 45, intercept: 50, block: 55, save: 78 },
    defender: { dribble: 52, pass: 65, shoot: 48, tackle: 76, intercept: 72, block: 75, save: 10 },
    midfielder: {
      dribble: 72,
      pass: 82,
      shoot: 66,
      tackle: 65,
      intercept: 75,
      block: 60,
      save: 10,
    },
    forward: { dribble: 82, pass: 74, shoot: 84, tackle: 54, intercept: 55, block: 45, save: 10 },
  },
  player: { number: 17, name: 'Rivera', energy: 78, capacity: 100 },
  half: '2nd',
  seconds: 78 * 60 + 24,
  home: { name: 'BAY', score: 0, formation: /** @type {Formation} */ ('4-3-3') },
  away: { name: 'BOC', score: 0, formation: /** @type {Formation} */ ('4-3-1-2') },
};

/** @param {number} seconds */
export function clock(seconds) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}

/** @param {number} energy @param {number} capacity */
export function energyLevel(energy, capacity) {
  return capacity > 0 ? Math.max(0, Math.min(energy, capacity)) : 0;
}

export const pitch = { width: 105, height: 68 };
// The penalty area reaches this far out from the goal line and either side of goal centre.
const penaltyAreaDepthMetres = 16.5;
const penaltyAreaHalfWidthMetres = 20.16;

/** Whether a point lies in the penalty area that the `attacking` side shoots at.
 * @param {{x:number,y:number}} point @param {'home'|'away'} attacking */
export function inPenaltyArea({ x, y }, attacking) {
  const fromGoalLine = attacking === 'home' ? pitch.width - x : x;
  return (
    fromGoalLine <= penaltyAreaDepthMetres &&
    Math.abs(y - pitch.height / 2) <= penaltyAreaHalfWidthMetres
  );
}
export const ticksPerSecond = 60;

/** @param {{dribbleRecoveryUntilTick?:number}} player @param {number} tick */
export function recoveringFromDribble(player, tick) {
  return tick <= (player.dribbleRecoveryUntilTick ?? -1);
}

/** @param {{randomState:number}} match */
export function random(match) {
  // Keep the generator state in the snapshot so replays resume at the same draw.
  match.randomState = (Math.imul(1664525, match.randomState) + 1013904223) >>> 0;
  return match.randomState / 2 ** 32;
}
