/** What the player reads for the words the match works with. The rules, the tests of those rules
 * and the CPU match keep the English words; only the River–Boca screen shows these. */

/** @type {Record<import('./actions.js').Action|'Header'|'One-two', string>} */
export const playNames = {
  Dribble: 'Gambeta',
  Pass: 'Pase',
  'One-two': 'Pared',
  Shoot: 'Tiro',
  Header: 'Cabezazo',
};

/** @type {Record<import('./actions.js').Save, string>} */
export const saveNames = { Catch: 'Atajar', Punch: 'Despejar' };

/** @type {Record<import('./penalties.js').Aim, string>} */
export const aimNames = { Left: 'Izquierda', Center: 'Centro', Right: 'Derecha' };

/** @type {Record<import('./actions.js').Outcome, string>} */
export const outcomeNames = {
  'Beat tackle': 'Gambeta ganada',
  'Kept possession': 'Sigue con la pelota',
  Tackled: 'Quite',
  'Pass complete': 'Pase completo',
  Intercepted: 'Pase cortado',
  Blocked: 'Tiro bloqueado',
  Saved: 'Atajada',
  Punched: 'Despeje',
  Wide: 'Afuera',
  Goal: 'Gol',
  'Loose ball': 'Pelota suelta',
};

/** @type {Record<import('./formations.js').Role, string>} */
export const roleNames = {
  keeper: 'arquero',
  defender: 'defensor',
  midfielder: 'mediocampista',
  forward: 'delantero',
};

/** @type {Record<import('./director.js').Call, string>} */
export const callNames = { Corner: '¡Córner!', 'Free kick': '¡Tiro libre!', Penalty: '¡Penal!' };

/** @type {Record<string, string>} */
export const halfNames = { '1st': '1T', '2nd': '2T', FT: 'Final' };
