import { placeKickoff } from './competition.js';
import { specials, canUseTechnique } from './techniques.js';
import { passTargets, resolveAction } from './actions.js';
import { recoveringFromDribble } from './match.js';
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** `shot`: a rival shot waits for the user's keeper to choose Catch or Punch.
 * @typedef {{defenderIds: number[], manual: boolean, shot?: boolean}} Encounter */

/** @typedef {{name:import('./actions.js').Action,cost:number}|import('./techniques.js').Special} Command */
/** @type {ReadonlyArray<Command>} */
export const commands = [
  { name: 'Dribble', cost: 6 },
  { name: 'Pass', cost: 4 },
  { name: 'Shoot', cost: 12 },
  ...specials,
];

export const contactMetres = 4;
const releaseMetres = 5;
// A carrier without the energy for a pass may still make one, so he is never stuck on the
// ball. It spends what energy he has left and loses this many rating points.
export const tiredPassPenalty = 20;

/** Whether the player can afford a command. The plain Pass is always available: short of
 * energy it becomes a tired pass. @param {{energy:number}} player @param {Command} command */
export function affordable(player, command) {
  return player.energy >= command.cost || (command.name === 'Pass' && !('title' in command));
}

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
    if (distance > contactMetres || recoveringFromDribble(player, match.tick)) continue;
    defenderIds.push(player.id);
    if (!engaged.has(player.id)) newContact = true;
    engaged.add(player.id);
  }
  if (manual || newContact) {
    match.touchStartTick = null;
    match.encounter = { defenderIds, manual };
  }
}

/** A null choice cancels. Validate before spending energy or drawing randomness.
 * @param {Match} match @param {typeof commands[number] | null} choice @param {number} [targetId]
 * @param {import('./actions.js').Save} [save] */
export function finishEncounter(match, choice, targetId, save) {
  if (!match.encounter) return false;
  // A pending rival shot can only be resolved as that shot, never cancelled.
  if (match.encounter.shot && choice?.name !== 'Shoot') return false;
  if (choice) {
    const player = match.players[match.controlledId];
    if (
      !commands.includes(choice) ||
      !affordable(player, choice) ||
      match.ball.ownerId !== player.id
    )
      return false;
    // Dribbling beats an opponent, so it needs one within contact range.
    if (choice.name === 'Dribble' && !match.encounter.defenderIds.length) return false;
    let target = player;
    const special = 'title' in choice ? choice : undefined;
    if (choice.name === 'Pass') {
      const receivers = passTargets(match);
      const receiver =
        targetId === undefined ? receivers[0] : receivers.find((p) => p.id === targetId);
      if (!receiver) return false;
      target = receiver;
    }
    if (special && !canUseTechnique(player, special)) return false;
    match.lastAction = resolveAction(
      match,
      choice.name,
      match.encounter.defenderIds,
      target,
      special,
      save,
      player.energy < choice.cost ? tiredPassPenalty : 0,
    );
    player.energy = Math.max(0, player.energy - choice.cost);
    if (match.cpu && match.lastAction.outcome === 'Goal') {
      placeKickoff(match, player.team === 'home' ? 'away' : 'home');
    }
    if (!match.ai && match.lastAction.outcome === 'Pass complete') {
      match.controlledId = target.id;
      match.touchStartTick = match.tick;
      target.moving = false;
    }
    // A teammate who collects the rebound of the user's play takes over the controls.
    const collector = match.players[match.ball.ownerId ?? player.id];
    if (!match.ai && collector.team === player.team && collector.id !== match.controlledId) {
      match.controlledId = collector.id;
      match.touchStartTick = null;
    }
  }
  match.encounter = null;
  return true;
}
