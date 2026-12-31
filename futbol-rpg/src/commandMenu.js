import { passMap } from './passMap.js';
import { answerShot, canCommand, newAttack, switchDefender } from './simulation.js';
import { bindings } from './mapControls.js';
import {
  affordable,
  canHeader,
  canOneTwo,
  checkEncounter,
  commands,
  finishEncounter,
  pendingShot,
} from './encounters.js';
import { element } from './hud.js';
import { aims, takePenalty } from './penalties.js';
import { aimNames, playNames, saveNames } from './spanish.js';
import { driveShot } from './techniques.js';

// The player chooses the standard plays and Francescoli's special shot. AI matches can still use
// the other techniques.
const plays = commands.filter((command) => !('title' in command) || command === driveShot);
// Where each choice sits around the cross, and so the arrow that reaches it. Choices that share a
// side stack there, and the same arrow moves through them.
/** @typedef {'up'|'left'|'right'|'down'} Slot */
/** @param {typeof commands[number]} command @returns {Slot} */
function playSlot({ name }) {
  if (name === 'Dribble') return 'up';
  if (name === 'Pass') return 'left';
  return name === 'One-two' ? 'down' : 'right';
}
/** @type {Record<import('./actions.js').Save, Slot>} */
const saveSlots = { Catch: 'left', Punch: 'right' };
/** @type {Record<import('./penalties.js').Aim, Slot>} */
const aimSlots = { Left: 'left', Center: 'up', Right: 'right' };
// The keeper's answers to a rival shot.
/** @type {ReadonlyArray<import('./actions.js').Save>} */
const saves = ['Catch', 'Punch'];

/** Movement keys the player is still holding stay held across the menu, so a carrier
 * who wins a duel keeps running without pressing the key again.
 * @param {import('phaser').Scene} scene
 * @param {ReturnType<typeof import('./simulation.js').createMatch>} match
 * @param {()=>void} playAction
 * @param {()=>void} playShot Shows a pending rival shot in the air before the save menu. */
export function commandMenu(scene, match, playAction, playShot) {
  const dialog = element('encounter');
  const trigger = element('command');
  if (!(dialog instanceof HTMLDialogElement) || !(trigger instanceof HTMLButtonElement))
    throw new Error('Missing command controls');
  const changePlayer = element('switch-player');
  const slots = new Map(
    [...element('choices').querySelectorAll('[data-slot]')].map((slot) => [
      slot.getAttribute('data-slot'),
      slot,
    ]),
  );
  const listeners = new AbortController();
  const { signal } = listeners;

  const restart = element('new-attack');
  restart.hidden = false;
  restart.addEventListener('click', () => newAttack(match), { signal });

  /** Without a target, a pass goes to the closest teammate.
   * @param {typeof commands[number] | null} command @param {number} [target] */
  const finish = (command, target) => {
    if (!finishEncounter(match, command, target)) return;
    dialog.close();
    if (map.active) map.close();
    if (command) playAction();
  };
  const map = passMap(match, dialog, signal, finish);
  /** @type {HTMLSpanElement[]} */
  const costs = [];
  const buttons = plays.map((command) => {
    const button = document.createElement('button');
    const cost = document.createElement('span');
    cost.className = 'cost';
    costs.push(cost);
    button.append('title' in command ? command.title : playNames[command.name], ' (', cost, ')');
    slots.get(playSlot(command))?.append(button);
    button.addEventListener(
      'click',
      () => {
        if (command.name === 'Pass' || command.name === 'One-two') map.open(command, button);
        else finish(command);
      },
      { signal },
    );
    return button;
  });
  const passButton = buttons[plays.findIndex((c) => c.name === 'Pass')];
  /** @param {import('./actions.js').Save} save */
  const answer = (save) => {
    if (!answerShot(match, save)) return;
    dialog.close();
    playAction();
  };
  const saveButtons = saves.map((save) => {
    const button = document.createElement('button');
    button.textContent = saveNames[save];
    slots.get(saveSlots[save])?.append(button);
    button.addEventListener('click', () => answer(save), { signal });
    return button;
  });
  // A corner's receiver may bring the ball down instead of heading it.
  const controlButton = document.createElement('button');
  controlButton.textContent = 'Control';
  slots.get('left')?.append(controlButton);
  controlButton.addEventListener('click', () => finish(null), { signal });
  const aimButtons = aims.map((aim) => {
    const button = document.createElement('button');
    button.textContent = aimNames[aim];
    slots.get(aimSlots[aim])?.append(button);
    button.addEventListener(
      'click',
      () => {
        if (!takePenalty(match, aim)) return;
        document.body.classList.remove('penalty');
        dialog.close();
        playAction();
      },
      { signal },
    );
    return button;
  });
  // Moving the mouse selects like the arrows do, so only one play is ever lit. A still pointer that
  // the menu opens under selects nothing.
  element('choices').addEventListener(
    'pointermove',
    (event) => {
      const button = event.target instanceof Element ? event.target.closest('button') : null;
      if (button && !button.disabled) button.focus();
    },
    { signal },
  );
  // A click beside the plays keeps the lit one, so Enter still confirms it.
  element('play-options').addEventListener(
    'mousedown',
    (event) => {
      if (!(event.target instanceof Element && event.target.closest('button')))
        event.preventDefault();
    },
    { signal },
  );
  changePlayer.addEventListener('click', () => switchDefender(match), { signal });
  /** @type {number | undefined} */
  let selected;
  /** The pending rival shot whose flight has already played. */
  /** @type {import('./encounters.js').Encounter | null} */
  let shown = null;
  const sync = () => {
    const id = match.defenderOrder[0];
    if (selected !== id) {
      selected = id;
      changePlayer.hidden = id === undefined;
      trigger.hidden = id !== undefined;
      if (id !== undefined)
        element('switch-label').textContent = `Cambiar #${match.players[id].number}`;
    }
    trigger.disabled = !canCommand(match);
    if (!match.encounter || dialog.open) return;
    // Show the ball in the air first; the menu opens once that cinematic ends.
    if (match.encounter.shot && shown !== match.encounter) {
      shown = match.encounter;
      playShot();
      return;
    }
    const { defenderIds, shot } = match.encounter;
    const { penalty } = match;
    // Facing a rival shot or penalty, the panel is about the user's keeper.
    const shooter = shot || penalty === 'away' ? match.players[match.controlledId] : null;
    const keeper = match.players.find((p) => p.team === 'home' && p.role === 'keeper');
    const player = shooter && keeper ? keeper : match.players[match.controlledId];
    const team = (/** @type {typeof player} */ p) => (p.team === 'home' ? match.home : match.away);
    const opponents = defenderIds.map((id) => '#' + match.players[id].number);
    element('attack').textContent = `${player.number} ${player.name}`;
    const energy = String(Math.floor(player.energy));
    const meter = element('available');
    meter.textContent = energy;
    meter.setAttribute('aria-valuemax', String(player.capacity));
    meter.setAttribute('aria-valuenow', energy);
    element('skill-dribble').textContent = String(player.skills.dribble);
    element('skill-pass').textContent = String(player.skills.pass);
    // A keeper stops shots instead of taking them.
    const keeping = player.role === 'keeper';
    element('skill-last-name').textContent = keeping ? 'Atajada' : 'Tiro';
    element('skill-last').textContent = String(keeping ? player.skills.save : player.skills.shoot);
    const challenger = defenderIds.length ? match.players[defenderIds[0]] : null;
    // Only the user's own receiver may bring a corner down.
    const receiving = match.corner === 'control' && !shot;
    element('challenge').textContent = penalty
      ? penalty === 'home'
        ? 'Lado del tiro'
        : 'Lado del arquero'
      : shooter
        ? shot === driveShot.title
          ? `¡${shooter.name}: ${driveShot.title}!`
          : `¡${pendingShot(match).name === 'Header' ? 'Cabecea' : 'Patea'} ${shooter.name}!`
        : receiving
          ? '¡Córner! ¿Cabezazo o control?'
          : match.freeKick
            ? '¡Tiro libre! ¿Pase o tiro?'
            : challenger
              ? `¡Se ${opponents.length === 1 ? 'acerca' : 'acercan'} ${team(challenger).name} ${opponents.join(' + ')}!`
              : '¿Qué harás?';
    buttons.forEach((button, i) => {
      // With no rival in range there is nobody to dribble past.
      button.hidden =
        Boolean(shooter) ||
        Boolean(penalty) ||
        (receiving && plays[i].name !== 'Header') ||
        (plays[i].name === 'Dribble' && !defenderIds.length) ||
        // The header only appears after a pass received inside the rival's area.
        (plays[i].name === 'Header' && !canHeader(match)) ||
        (plays[i].name === 'One-two' && !canOneTwo(match)) ||
        (plays[i] === driveShot && !player.hasDriveShot);
      button.disabled = !affordable(player, plays[i]);
      // Short of energy, the pass is still on offer as a tired pass.
      costs[i].textContent = plays[i].cost > player.energy ? 'cansado' : String(plays[i].cost);
    });
    controlButton.hidden = !receiving;
    for (const button of saveButtons) button.hidden = !shot;
    for (const button of aimButtons) button.hidden = !penalty;
    // The map would cover the goal.
    document.body.classList.toggle('penalty', Boolean(penalty));
    dialog.showModal();
    // Enter the same picker as a manual pass. The keeper retains Back; a corner must be taken.
    if (penalty) return;
    if ((player.role === 'keeper' && match.encounter.manual) || match.corner === 'kick')
      passButton.click();
  };
  const open = () => {
    if (!canCommand(match)) return;
    checkEncounter(match, true);
    sync();
  };
  trigger.addEventListener('click', open, { signal });
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.repeat && event.target === trigger && event.code === 'Enter')
        event.preventDefault();
      if (
        (event.code !== 'KeyC' && event.code !== 'KeyX') ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target instanceof HTMLSelectElement ||
        dialog.open ||
        event.repeat
      )
        return;
      event.preventDefault();
      if (event.code === 'KeyX') switchDefender(match);
      else open();
    },
    { signal },
  );
  dialog.addEventListener(
    'cancel',
    (event) => {
      event.preventDefault();
      if (match.encounter?.shot || match.penalty || match.corner === 'kick') return;
      if (match.freeKick && !map.active) return;
      if (map.active) map.back();
      else finish(null);
    },
    { signal },
  );
  dialog.addEventListener(
    'keydown',
    (event) => {
      if (event.repeat && ['Enter', 'Space'].includes(event.code)) event.preventDefault();
      if (map.active) return;
      const direction = bindings.get(event.code);
      if (!direction) return;
      event.preventDefault();
      if (event.repeat) return;
      const side = [...(slots.get(direction)?.querySelectorAll('button') ?? [])].filter(
        (button) => !button.disabled && !button.hidden,
      );
      // From another side this is the first one; from this side, the next.
      const current = side.findIndex((button) => button === document.activeElement);
      side[(current + 1) % side.length]?.focus();
    },
    { signal },
  );
  scene.events.once('shutdown', () => {
    listeners.abort();
    restart.hidden = true;
    dialog.close();
    for (const slot of slots.values()) slot.replaceChildren();
  });
  return sync;
}
