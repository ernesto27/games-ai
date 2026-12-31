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
const energyBlocks = 10;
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
  const choices = element('choices');
  const rival = element('rival-name').parentElement;
  const vs = dialog.querySelector('.vs');
  if (!(rival instanceof HTMLElement) || !(vs instanceof HTMLElement))
    throw new Error('Missing face-off layout');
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
    // The cursor shows on the focused row only.
    const cursor = document.createElement('span');
    cursor.className = 'cursor';
    const cost = document.createElement('span');
    cost.className = 'cost';
    cost.textContent = `${command.cost} EN`;
    costs.push(cost);
    button.append(cursor, 'title' in command ? command.title : playNames[command.name], cost);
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
    const cursor = document.createElement('span');
    cursor.className = 'cursor';
    button.append(cursor, saveNames[save]);
    button.addEventListener('click', () => answer(save), { signal });
    return button;
  });
  // A corner's receiver may bring the ball down instead of heading it.
  const controlButton = document.createElement('button');
  const controlCursor = document.createElement('span');
  controlCursor.className = 'cursor';
  controlButton.append(controlCursor, 'Control');
  controlButton.addEventListener('click', () => finish(null), { signal });
  const aimButtons = aims.map((aim) => {
    const button = document.createElement('button');
    const cursor = document.createElement('span');
    cursor.className = 'cursor';
    button.append(cursor, aimNames[aim]);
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
  choices.replaceChildren(...buttons, controlButton, ...saveButtons, ...aimButtons);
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
    // A rival shot or penalty puts the user's keeper in the left frame, facing the shooter.
    const shooter = shot || penalty === 'away' ? match.players[match.controlledId] : null;
    const keeper = match.players.find((p) => p.team === 'home' && p.role === 'keeper');
    const player = shooter && keeper ? keeper : match.players[match.controlledId];
    const team = (/** @type {typeof player} */ p) => (p.team === 'home' ? match.home : match.away);
    const opponents = defenderIds.map((id) => '#' + match.players[id].number);
    element('attack').textContent = `${player.name} #${player.number}`;
    const meter = element('available');
    const filled = Math.floor((energyBlocks * player.energy) / player.capacity);
    meter.replaceChildren(
      ...Array.from({ length: energyBlocks }, (_, i) => {
        const block = document.createElement('i');
        if (i < filled) block.className = 'on';
        return block;
      }),
    );
    meter.setAttribute('aria-valuemax', String(player.capacity));
    meter.setAttribute('aria-valuenow', String(Math.floor(player.energy)));
    // Face the shooter or the first challenger; a manual command has no rival frame.
    const challenger = shooter ?? (defenderIds.length ? match.players[defenderIds[0]] : null);
    rival.hidden = vs.hidden = !challenger;
    if (challenger) {
      element('rival-name').textContent = `${challenger.name} #${challenger.number}`;
      element('rival-team').textContent = team(challenger).name;
    }
    // Only the user's own receiver may bring a corner down.
    const receiving = match.corner === 'control' && !shot;
    element('challenge').textContent = penalty
      ? penalty === 'home'
        ? 'Lado del tiro'
        : 'Lado del arquero'
      : shooter
        ? `¡${pendingShot(match) === 'Header' ? 'Cabecea' : 'Patea'} ${team(shooter).name} #${shooter.number}!`
        : receiving
          ? '¡Córner! ¿Cabezazo o control?'
          : match.freeKick
            ? '¡Tiro libre! ¿Pase o tiro?'
            : challenger
              ? `¡Se ${opponents.length === 1 ? 'acerca' : 'acercan'} ${team(challenger).name} ${opponents.join(' + ')}!`
              : 'Tu jugada';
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
      costs[i].textContent = plays[i].cost > player.energy ? 'CANSADO' : `${plays[i].cost} EN`;
    });
    controlButton.hidden = !receiving;
    for (const button of saveButtons) button.hidden = !shot;
    for (const button of aimButtons) button.hidden = !penalty;
    element('command-tip').textContent = '↑↓ Elegir · Enter: confirmar';
    // Its three choices sit in a row under the goal, so the keeper stays in view.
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
      const enabled = [...buttons, controlButton, ...saveButtons, ...aimButtons].filter(
        (button) => !button.disabled && !button.hidden,
      );
      if (event.repeat || !enabled.length) return;
      const offset = direction === 'left' || direction === 'up' ? -1 : 1;
      const current = enabled.findIndex((button) => button === document.activeElement);
      enabled[(current + offset + enabled.length) % enabled.length].focus();
    },
    { signal },
  );
  scene.events.once('shutdown', () => {
    listeners.abort();
    restart.hidden = true;
    dialog.close();
    choices.replaceChildren();
  });
  return sync;
}
