/** @typedef {'keeper'|'defender'|'midfielder'|'forward'} Role */
/** @typedef {{number:number, role:Role, x:number, y:number}} Slot */
/** @typedef {keyof typeof formations} Formation */

// Every formation puts its kickoff striker in this slot, so player IDs 9 and 20
// take the kickoffs and the opening player keeps the same ID in every lineup.
export const kickoffSlot = 9;

// Slots in metres on a 105 × 68 pitch for the home side attacking right.
// Each slot names the shirt number that plays there and that player's role.
export const formations = {
  /** @type {Slot[]} */
  '4-3-3': [
    { number: 1, role: 'keeper', x: 5, y: 34 },
    { number: 2, role: 'defender', x: 21, y: 9 },
    { number: 3, role: 'defender', x: 19, y: 25 },
    { number: 4, role: 'defender', x: 19, y: 43 },
    { number: 5, role: 'defender', x: 21, y: 59 },
    { number: 6, role: 'midfielder', x: 35, y: 16 },
    { number: 7, role: 'midfielder', x: 37, y: 34 },
    { number: 8, role: 'midfielder', x: 35, y: 52 },
    { number: 9, role: 'forward', x: 48, y: 8 },
    { number: 10, role: 'forward', x: 52.5, y: 34 },
    { number: 11, role: 'forward', x: 48, y: 60 },
  ],
  // Two banks of four behind a strike pair. #7 and #11 play in midfield and
  // #9 partners the #10, who takes the kickoff from the centre spot.
  /** @type {Slot[]} */
  '4-4-2': [
    { number: 1, role: 'keeper', x: 5, y: 34 },
    { number: 2, role: 'defender', x: 21, y: 9 },
    { number: 3, role: 'defender', x: 19, y: 25 },
    { number: 4, role: 'defender', x: 19, y: 43 },
    { number: 5, role: 'defender', x: 21, y: 59 },
    { number: 6, role: 'midfielder', x: 36, y: 10 },
    { number: 7, role: 'midfielder', x: 34, y: 27 },
    { number: 8, role: 'midfielder', x: 34, y: 41 },
    { number: 11, role: 'midfielder', x: 36, y: 58 },
    { number: 10, role: 'forward', x: 50, y: 29 },
    { number: 9, role: 'forward', x: 50, y: 39 },
  ],
};
