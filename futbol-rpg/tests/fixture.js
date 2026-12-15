import { preview as game } from '../src/match.js';

/** Rule tests play against a neutral rival with role ratings and the default 4-3-3,
 * so editing a real team in players.json or formations.js keeps seeded outcomes. */
export const preview = {
  ...game,
  away: {
    ...game.away,
    name: 'TST',
    formation: /** @type {import('../src/formations.js').Formation} */ ('4-3-3'),
  },
};
