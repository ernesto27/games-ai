import { passMap } from './passMap.js';
import { answerShot, canCommand, newAttack, switchDefender } from './simulation.js';
import { bindings } from './mapControls.js';
import { affordable, canHeader, checkEncounter, commands, finishEncounter } from './encounters.js';
import { element } from './hud.js';
import { roster } from './roster.js';

// The player chooses only the standard plays. AI matches can still use the techniques.
const plays = commands.filter((command) => !('title' in command));
const energyBlocks = 10;
// The keeper's answers to a rival shot, with the keys that pick them, as on the NES.
/** @type {ReadonlyArray<{save: import('./actions.js').Save, keys: string}>} */
const saves = [
  { save: 'Catch', keys: 'Left/Right' },
  { save: 'Punch', keys: 'Up' },
];

/** Fill a face-off frame with the player's artwork, or his shirt number when he has none.
 * @param {string} id @param {string | undefined} src @param {number} number */
function portraitFrame(id, src, number) {
  const frame = element(id);
  const fallback = document.createElement('span');
  fallback.textContent = String(number);
  if (!src) {
    frame.replaceChildren(fallback);
    return;
  }
  const image = new Image();
  image.alt = '';
  image.onerror = () => image.replaceWith(fallback);
  image.src = src;
  frame.replaceChildren(image);
}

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
  const rival = element('rival-art').parentElement;
  const vs = dialog.querySelector('.vs');
  if (!(rival instanceof HTMLElement) || !(vs instanceof HTMLElement))
    throw new Error('Missing face-off layout');
  const listeners = new AbortController();
  const { signal } = listeners;

  element('new-attack').addEventListener('click', () => newAttack(match), { signal });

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
    button.append(cursor, command.name, cost);
    button.addEventListener(
      'click',
      () => {
        if (command.name === 'Pass') map.open(command, button);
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
  const saveButtons = saves.map(({ save, keys }) => {
    const button = document.createElement('button');
    const cursor = document.createElement('span');
    cursor.className = 'cursor';
    const hint = document.createElement('span');
    hint.className = 'cost';
    hint.textContent = keys;
    button.append(cursor, save, hint);
    button.addEventListener('click', () => answer(save), { signal });
    return button;
  });
  choices.replaceChildren(...buttons, ...saveButtons);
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
      if (id !== undefined) changePlayer.textContent = `#${match.players[id].number} · Switch (X)`;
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
    // A rival shot puts the user's keeper in the left frame, facing the shooter.
    const shooter = shot ? match.players[match.controlledId] : null;
    const keeper = match.players.find((p) => p.team === 'home' && p.role === 'keeper');
    const player = shooter && keeper ? keeper : match.players[match.controlledId];
    const team = (/** @type {typeof player} */ p) => (p.team === 'home' ? match.home : match.away);
    const opponents = defenderIds.map((id) => '#' + match.players[id].number);
    const art = (/** @type {typeof player} */ p) => {
      const profile = roster[team(p).name]?.[p.number];
      return profile?.menu?.portrait ?? profile?.concept?.src;
    };
    portraitFrame('attack-art', art(player), player.number);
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
      portraitFrame('rival-art', art(challenger), challenger.number);
      element('rival-name').textContent = `${challenger.name} #${challenger.number}`;
      element('rival-team').textContent = team(challenger).name;
    }
    element('challenge').textContent = shooter
      ? `${team(shooter).name} #${shooter.number} shoots!`
      : challenger
        ? `${team(challenger).name} ${opponents.join(' + ')} ${opponents.length === 1 ? 'closes' : 'close'} in!`
        : 'Choose your play';
    buttons.forEach((button, i) => {
      // With no rival in range there is nobody to dribble past.
      button.hidden =
        Boolean(shooter) ||
        (plays[i].name === 'Dribble' && !defenderIds.length) ||
        // The header only appears after a pass received inside the rival's area.
        (plays[i].name === 'Header' && !canHeader(match));
      button.disabled = !affordable(player, plays[i]);
      // Short of energy, the pass is still on offer as a tired pass.
      costs[i].textContent = plays[i].cost > player.energy ? 'TIRED' : `${plays[i].cost} EN`;
    });
    for (const button of saveButtons) button.hidden = !shooter;
    element('command-tip').textContent = shooter
      ? 'Left/Right Catch · Up Punch'
      : '↑↓ Select · Enter OK';
    dialog.showModal();
    // Enter the same picker as a manual pass, retaining Back.
    if (player.role === 'keeper' && match.encounter.manual) passButton.click();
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
      if (match.encounter?.shot) return;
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
      // Against a shot a direction is the answer itself: up punches, left or right catches.
      if (match.encounter?.shot) {
        if (!event.repeat && direction !== 'down') answer(direction === 'up' ? 'Punch' : 'Catch');
        return;
      }
      const enabled = buttons.filter((button) => !button.disabled && !button.hidden);
      if (event.repeat || !enabled.length) return;
      const offset = direction === 'left' || direction === 'up' ? -1 : 1;
      const current = enabled.findIndex((button) => button === document.activeElement);
      enabled[(current + offset + enabled.length) % enabled.length].focus();
    },
    { signal },
  );
  scene.events.once('shutdown', () => {
    listeners.abort();
    dialog.close();
    choices.replaceChildren();
  });
  return sync;
}
