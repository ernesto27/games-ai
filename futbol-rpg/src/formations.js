/** @typedef {'keeper'|'defender'|'midfielder'|'forward'} Role */
/** @typedef {{role: Role, x: number, y: number}} Position */
/** @typedef {'4-3-3'|'4-4-2'|'4-3-1-2'} Formation */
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
  // Three in midfield behind a playmaker and two strikers, as Bianchi's Boca played.
  '4-3-1-2': {
    GK: { role: 'keeper', x: 5, y: 34 },
    LB: { role: 'defender', x: 21, y: 9 },
    LCB: { role: 'defender', x: 19, y: 25 },
    RCB: { role: 'defender', x: 19, y: 43 },
    RB: { role: 'defender', x: 21, y: 59 },
    LCM: { role: 'midfielder', x: 34, y: 18 },
    DM: { role: 'midfielder', x: 31, y: 34 },
    RCM: { role: 'midfielder', x: 34, y: 50 },
    AM: { role: 'midfielder', x: 44, y: 34 },
    LS: { role: 'forward', x: 51, y: 28 },
    RS: { role: 'forward', x: 51, y: 40 },
  },
};

// Who plays where when a team has no lineup of its own for a shape.
/** @type {Record<Formation, Lineup>} */
export const defaultLineups = {
  '4-3-3': { GK: 1, LB: 2, LCB: 3, RCB: 4, RB: 5, LCM: 6, CM: 7, RCM: 8, LW: 9, ST: 10, RW: 11 },
  '4-4-2': { GK: 1, LB: 2, LCB: 3, RCB: 4, RB: 5, LM: 6, LCM: 7, RCM: 8, RM: 11, LS: 10, RS: 9 },
  '4-3-1-2': { GK: 1, LB: 2, LCB: 3, RCB: 4, RB: 5, LCM: 6, DM: 7, RCM: 8, AM: 10, LS: 11, RS: 9 },
};

// Team lineups by team code, then shape.
/** @type {Record<string, Partial<Record<Formation, Lineup>>>} */
export const lineups = {
  // River 1997: Hernán Díaz, Celso Ayala, Berizzo and Sorín at the back; Astrada holding
  // between Monserrat and Berti; Gallardo feeding Salas and Francescoli.
  RIV: {
    '4-3-3': { GK: 1, LB: 3, LCB: 6, RCB: 2, RB: 4, LCM: 11, CM: 5, RCM: 8, LW: 7, ST: 9, RW: 10 },
    '4-4-2': { GK: 1, LB: 3, LCB: 6, RCB: 2, RB: 4, LM: 11, LCM: 10, RCM: 5, RM: 8, LS: 7, RS: 9 },
    '4-3-1-2': {
      GK: 1,
      LB: 3,
      LCB: 6,
      RCB: 2,
      RB: 4,
      LCM: 11,
      DM: 5,
      RCM: 8,
      AM: 10,
      LS: 7,
      RS: 9,
    },
  },
  // Boca, 2000 Libertadores final. The visiting side mirrors only across the halfway
  // line, so its "L" positions sit on its right: Ibarra at LB is Boca's right back.
  BOC: {
    '4-3-1-2': {
      GK: 1,
      LB: 4,
      LCB: 2,
      RCB: 6,
      RB: 3,
      LCM: 8,
      DM: 5,
      RCM: 11,
      AM: 10,
      LS: 7,
      RS: 9,
    },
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
