import data from './data/players.json';

/** Ratings on a 0–100 scale.
 * @typedef {{dribble:number,pass:number,shoot:number,tackle:number,intercept:number,block:number,save:number}} Skills */
/** @typedef {{name?: string, skills?: Partial<Skills>}} PlayerData */
/** @typedef {Record<string, Record<string, PlayerData>>} Teams */

const skillNames = ['dribble', 'pass', 'shoot', 'tackle', 'intercept', 'block', 'save'];

/** Check the file once at load, so a typo shows a clear error instead of odd play.
 * @param {unknown} teams @returns {Teams} */
export function validatePlayers(teams) {
  const checked = /** @type {Teams} */ (teams);
  for (const [team, squad] of Object.entries(checked)) {
    for (const [number, player] of Object.entries(squad)) {
      const where = `players.json: ${team} #${number}`;
      if (player.name !== undefined && typeof player.name !== 'string')
        throw new Error(`${where} needs a text name`);
      for (const [skill, value] of Object.entries(player.skills ?? {})) {
        if (!skillNames.includes(skill)) throw new Error(`${where} has unknown skill "${skill}"`);
        if (!(typeof value === 'number' && value >= 0 && value <= 100))
          throw new Error(`${where} ${skill} must be 0–100`);
      }
    }
  }
  return checked;
}

// Names and rating overrides by team code, then shirt number. Edit data/players.json.
const players = validatePlayers(data);

/** @param {string} team @param {number} number */
export function playerName(team, number) {
  return players[team]?.[number]?.name;
}

/** A player's ratings: his role's defaults with his own values from players.json on top.
 * @param {Record<import('./formations.js').Role, Skills>} ratings
 * @param {import('./formations.js').Role} role @param {string} team @param {number} number
 * @returns {Skills} */
export function skillsFor(ratings, role, team, number) {
  return { ...ratings[role], ...players[team]?.[number]?.skills };
}
