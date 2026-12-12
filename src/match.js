export const preview = {
  player: { number: 17, name: 'Rivera', energy: 78, capacity: 100 },
  half: '2nd',
  seconds: 78 * 60 + 24,
  home: { name: 'BAY', score: 1 },
  away: { name: 'VIO', score: 1 },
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
