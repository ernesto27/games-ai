/** @typedef {'keeper'|'defender'|'midfielder'|'forward'} Role */
/** @typedef {{role: Role, x: number, y: number}} Position */
/** @typedef {'4-3-3'|'4-4-2'} Formation */
/** Position name → shirt number. @typedef {Record<string, number>} Lineup */

// The #10 takes every kickoff. Player IDs follow shirt numbers (number − 1 at home,
// + 11 away), so the opening player keeps the same ID in every formation.
export const kickoffNumber = 10;

// Shapes only: named positions in metres on a 105 × 68 pitch, home side attacking right.
/** @type {Record<Formation, Record<string, Position>>} */
export const formations = {
  '4-3-3': {
    GK: { role: 'keeper', x: 5, y: 34 },
    LB: { role: 'defender', x: 21, y: 9 },
    LCB: { role: 'defender', x: 19, y: 25 },
    RCB: { role: 'defender', x: 19, y: 43 },
    RB: { role: 'defender', x: 21, y: 59 },
    LCM: { role: 'midfielder', x: 35, y: 16 },
    CM: { role: 'midfielder', x: 37, y: 34 },
    RCM: { role: 'midfielder', x: 35, y: 52 },
    LW: { role: 'forward', x: 48, y: 8 },
    ST: { role: 'forward', x: 52.5, y: 34 },
    RW: { role: 'forward', x: 48, y: 60 },
  },
  '4-4-2': {
    GK: { role: 'keeper', x: 5, y: 34 },
    LB: { role: 'defender', x: 21, y: 9 },
    LCB: { role: 'defender', x: 19, y: 25 },
    RCB: { role: 'defender', x: 19, y: 43 },
    RB: { role: 'defender', x: 21, y: 59 },
    LM: { role: 'midfielder', x: 36, y: 10 },
    LCM: { role: 'midfielder', x: 34, y: 27 },
    RCM: { role: 'midfielder', x: 34, y: 41 },
    RM: { role: 'midfielder', x: 36, y: 58 },
    LS: { role: 'forward', x: 50, y: 29 },
    RS: { role: 'forward', x: 50, y: 39 },
  },
};

// Who plays where when a team has no lineup of its own for a shape.
/** @type {Record<Formation, Lineup>} */
export const defaultLineups = {
  '4-3-3': { GK: 1, LB: 2, LCB: 3, RCB: 4, RB: 5, LCM: 6, CM: 7, RCM: 8, LW: 9, ST: 10, RW: 11 },
  '4-4-2': { GK: 1, LB: 2, LCB: 3, RCB: 4, RB: 5, LM: 6, LCM: 7, RCM: 8, RM: 11, LS: 10, RS: 9 },
};

// Team lineups by team code, then shape.
/** @type {Record<string, Partial<Record<Formation, Lineup>>>} */
export const lineups = {
  // River 1997: Sorín at left back, Berti wide left, Gallardo in midfield,
  // Salas and Francescoli up front.
  RIV: {
    '4-4-2': { GK: 1, LB: 3, LCB: 2, RCB: 5, RB: 4, LM: 11, LCM: 10, RCM: 8, RM: 6, LS: 7, RS: 9 },
  },
};

/** One team's eleven, ordered by shirt number so each player's ID is his number − 1.
 * @param {string} team @param {Formation} formation */
export function lineUp(team, formation) {
  const shape = formations[formation];
  const lineup = lineups[team]?.[formation] ?? defaultLineups[formation];
  return Object.entries(lineup)
    .map(([position, number]) => ({ number, ...shape[position] }))
    .sort((a, b) => a.number - b.number);
}
