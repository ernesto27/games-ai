import { countStoppage } from './addedTime.js';
import { placeKickoff } from './competition.js';
import { cornerChance, punchCornerChance, startCorner } from './corners.js';
import { kickoffNumber } from './formations.js';
import { canBeFoul, foulChance, startFreeKick } from './freeKicks.js';
import { keeperAgainst, startPenalty } from './penalties.js';
import { specials, canUseTechnique, driveShot } from './techniques.js';
import { distance, passTargets, resolveAction, resolveOneTwo } from './actions.js';
import { inPenaltyArea, pitch, random, recoveringFromDribble } from './match.js';
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** `shot`: a rival shot waits for the user's keeper to choose Catch or Punch.
 * @typedef {{defenderIds: number[], manual: boolean, shot?: true | typeof driveShot.title}} Encounter */

const shoot = /** @type {const} */ ({ name: 'Shoot', cost: 12 });
const headerShot = /** @type {const} */ ({ name: 'Header', cost: 12 });

/** `Header` is a shot with the head: the user is offered it only by `canHeader`.
 * @typedef {{name:import('./actions.js').Action|'Header'|'One-two',cost:number}|import('./techniques.js').Special} Command */
/** @type {ReadonlyArray<Command>} */
export const commands = [
  { name: 'Dribble', cost: 6 },
  { name: 'Pass', cost: 4 },
  shoot,
  { name: 'One-two', cost: 8 },
  ...specials,
  headerShot,
  driveShot,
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

/** Only an outfielder in live play can start a one-two.
 * @param {Match} match */
export function canOneTwo({ ai, corner, freeKick, players, controlledId }) {
  return !ai && !corner && !freeKick && players[controlledId].role !== 'keeper';
}

/** A header is offered to the carrier who has just received a pass inside the area he attacks.
 * @param {Match} match */
export function canHeader(match) {
  const carrier = match.players[match.controlledId];
  const received = match.lastAction;
  return (
    carrier.role !== 'keeper' &&
    match.ball.ownerId === carrier.id &&
    received?.outcome === 'Pass complete' &&
    received.playerId === carrier.id &&
    inPenaltyArea(carrier, carrier.team)
  );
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

/** The command a rival shot waiting for the keeper resolves as: the receiver of a corner heads it.
 * @param {Match} match */
export function pendingShot({ corner, encounter }) {
  if (corner === 'control') return headerShot;
  return encounter?.shot === driveShot.title ? driveShot : shoot;
}

/** A null choice cancels. Validate before spending energy or drawing randomness.
 * @param {Match} match @param {typeof commands[number] | null} choice @param {number} [targetId]
 * @param {import('./actions.js').Save} [save] */
export function finishEncounter(match, choice, targetId, save) {
  // `takePenalty` resolves a penalty.
  if (!match.encounter || match.penalty) return false;
  // A pending rival shot can only be resolved as that shot, never cancelled.
  if (match.encounter.shot && choice !== pendingShot(match)) return false;
  // A corner must be taken. Its receiver then heads the ball or, with null, brings it down.
  const { corner } = match;
  if (corner === 'kick' && choice?.name !== 'Pass') return false;
  if (corner === 'control' && choice && choice.name !== 'Header') return false;
  // So must a free kick.
  if (match.freeKick && !choice) return false;
  if (choice) {
    const player = match.players[match.controlledId];
    if (
      !commands.includes(choice) ||
      !affordable(player, choice) ||
      match.ball.ownerId !== player.id
    )
      return false;
    // A header is a shot, so it resolves as one; only the cinematic tells them apart.
    const header = choice.name === 'Header';
    if (header && !canHeader(match)) return false;
    // Dribbling beats an opponent, so it needs one within contact range.
    if (choice.name === 'Dribble' && !match.encounter.defenderIds.length) return false;
    let target = player;
    const special = 'title' in choice ? choice : undefined;
    const oneTwo = choice.name === 'One-two';
    if (oneTwo && !canOneTwo(match)) return false;
    if (choice.name === 'Pass' || oneTwo) {
      const receivers = passTargets(match);
      const receiver =
        targetId === undefined ? receivers[0] : receivers.find((p) => p.id === targetId);
      if (!receiver) return false;
      target = receiver;
    }
    if (special && !canUseTechnique(player, special)) return false;
    const resolved = oneTwo
      ? resolveOneTwo(match, player, target)
      : resolveAction(match, header ? 'Shoot' : choice.name, match.encounter.defenderIds, target, {
          special,
          save,
          penalty: player.energy < choice.cost ? tiredPassPenalty : 0,
        });
    match.lastAction = {
      ...resolved,
      ...(header && { header: true }),
      ...(corner === 'kick' && { corner: true }),
    };
    player.energy = Math.max(0, player.energy - choice.cost);
    if (match.cpu && match.lastAction.outcome === 'Goal') {
      countStoppage(match, 'Goal');
      placeKickoff(match, player.team === 'home' ? 'away' : 'home');
    }
    if (!match.ai && match.lastAction.outcome === 'Pass complete') {
      const receiver = match.players[resolved.playerId];
      match.controlledId = receiver.id;
      match.touchStartTick = match.tick;
      receiver.moving = false;
    }
    // A teammate who collects the rebound of the user's play takes over the controls.
    const collector = match.players[match.ball.ownerId ?? player.id];
    if (!match.ai && collector.team === player.team && collector.id !== match.controlledId) {
      match.controlledId = collector.id;
      match.touchStartTick = null;
    }
  }
  match.encounter = null;
  match.corner = null;
  match.freeKick = false;
  if (match.cpu && choice) {
    callFoul(match);
    followCorner(match, corner === 'kick');
    offerAreaPlay(match);
  }
  return true;
}

/** The referee may give a lost dribble as a foul: the dribbler gets the ball back.
 * @param {Match} match */
function callFoul(match) {
  const { lastAction: action, players } = match;
  if (!action || !canBeFoul(action, players) || random(match) >= foulChance) return;
  const fouled = players[action.actorId];
  match.lastAction = { ...action, foul: true };
  if (inPenaltyArea(fouled, fouled.team)) return callPenalty(match, fouled);
  countStoppage(match, 'Foul');
  startFreeKick(match, fouled);
  if (match.freeKick) checkEncounter(match, true);
}

/** @param {Match} match @param {Match['players'][number]} taker */
function callPenalty(match, taker) {
  const keeper = keeperAgainst(match, taker.team);
  if (match.lastAction) match.lastAction.penaltyKeeperId = keeper.id;
  startPenalty(match, taker);
}

/** Debug tool: foul a team's #10 where he stands. Like the forced corners, this is a real one.
 * @param {Match} match @param {'home'|'away'} side
 * @param {boolean} [penalty] Give it as a penalty, wherever he stands. */
export function forceFoul(match, side, penalty = false) {
  if (!match.cpu || match.encounter || match.half === 'FT') return;
  // The starting #10, as for corners and kickoffs. Player IDs follow the starting numbers.
  const taker = match.players[kickoffNumber - 1 + (side === 'home' ? 0 : match.players.length / 2)];
  const rivals = match.players.filter((p) => p.team !== side && p.role !== 'keeper');
  const tackler = rivals.reduce((a, b) => (distance(a, taker) <= distance(b, taker) ? a : b));
  match.kickoffPass = false;
  match.corner = null;
  match.lastAction = {
    action: 'Dribble',
    outcome: 'Tackled',
    actorId: taker.id,
    playerId: tackler.id,
    faced: [tackler.id],
    critical: false,
    foul: true,
  };
  if (penalty) return callPenalty(match, taker);
  startFreeKick(match, taker);
  if (match.freeKick) checkEncounter(match, true);
}

/** A pass the user completes in the rival's area stops play, so he picks what to do with it.
 * @param {Match} match */
function offerAreaPlay(match) {
  const { lastAction: action, players } = match;
  if (match.encounter || action?.outcome !== 'Pass complete') return;
  const receiver = players[action.playerId];
  if (receiver.team === 'home' && inPenaltyArea(receiver, 'home')) checkEncounter(match, true);
}

/** Debug tool: give a team a corner now, on the side of the pitch where the ball is.
 * Unlike the other debug scenes this is a real one: it moves both teams and can end in a goal.
 * @param {Match} match @param {'home'|'away'} side */
export function forceCorner(match, side) {
  if (!match.cpu || match.encounter || match.half === 'FT') return;
  match.lastAction = null;
  // A pending kickoff gives way to the corner.
  match.kickoffPass = false;
  startCorner(match, side, match.ball.y);
  // The rival takes his own; the user's opens the receiver map.
  if (side === 'home') checkEncounter(match, true);
}

/** Whether the keeper punched a shot away: the user's Punch, or any save he could not hold,
 * which plays the same punch on screen.
 * @param {import('./actions.js').ActionResult} action @param {Match['players'][number]} player */
function punchedShot({ action, outcome }, player) {
  return (
    action === 'Shoot' &&
    player.role === 'keeper' &&
    (outcome === 'Punched' || outcome === 'Loose ball')
  );
}

/** Open the next step of a corner: his choice for a receiver in the area, or a new corner after
 * a blocked or punched shot. The user's steps stop play with their own menu; the CPU plays its own.
 * @param {Match} match @param {boolean} crossed Whether this action was the corner kick. */
function followCorner(match, crossed) {
  const { lastAction: action, players } = match;
  if (!action) return;
  const { team, y } = players[action.actorId];
  const side = team === 'home' ? 'home' : 'away';
  const receiver = players[action.playerId];
  /** @param {number} outY */
  const winCorner = (outY) => {
    match.lastAction = { ...action, cornerWon: true };
    startCorner(match, side, outY);
  };
  if (crossed && action.outcome === 'Pass complete' && inPenaltyArea(receiver, side))
    match.corner = 'control';
  else if (action.outcome === 'Blocked' && random(match) < cornerChance) winCorner(y);
  else if (punchedShot(action, receiver) && random(match) < punchCornerChance)
    // The fists send it away from the shooter's side.
    winCorner(pitch.height - y);
  if (match.corner && side === 'home') checkEncounter(match, true);
}
