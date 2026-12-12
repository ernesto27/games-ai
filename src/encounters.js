/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {{defenderIds: number[], manual: boolean}} Encounter */

export const commands = [
  { name: 'Dribble', cost: 6 },
  { name: 'Pass', cost: 4 },
  { name: 'Shoot', cost: 12 },
];

const contactMetres = 4;
const releaseMetres = 5;

/** @param {Match} match @param {boolean} manual */
export function checkEncounter(match, manual) {
  if (match.encounter) return;
  const { players, ball, controlledId, engaged } = match;
  if (ball.ownerId !== controlledId) {
    engaged.clear();
    return;
  }
  const carrier = players[controlledId];
  const defenderIds = [];
  let newContact = false;
  for (const player of players) {
    if (player.team === carrier.team) continue;
    const distance = Math.hypot(player.x - carrier.x, player.y - carrier.y);
    // Require separation before the same defender can interrupt play again.
    if (distance > releaseMetres) engaged.delete(player.id);
    if (distance > contactMetres) continue;
    defenderIds.push(player.id);
    if (!engaged.has(player.id)) newContact = true;
    engaged.add(player.id);
  }
  if (manual || newContact) match.encounter = { defenderIds, manual };
}

/** A null choice cancels. Football outcomes are resolved in Phase 9.
 * @param {Match} match @param {typeof commands[number] | null} choice */
export function finishEncounter(match, choice) {
  if (!match.encounter) return false;
  if (choice) {
    const player = match.players[match.controlledId];
    if (!commands.includes(choice) || player.energy < choice.cost) return false;
    player.energy -= choice.cost;
  }
  match.encounter = null;
  return true;
}
