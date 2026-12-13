import { passMap } from './passMap.js';
import { canUseTechnique } from './techniques.js';
import { passTargets } from './actions.js';
import { canCommand, newAttack, switchDefender } from './simulation.js';
import { bindings } from './mapControls.js';
import { checkEncounter, commands, finishEncounter } from './encounters.js';
import { element, menuLabel } from './hud.js';
import { roster } from './roster.js';

/** @param {import('phaser').Scene} scene
 * @param {ReturnType<typeof import('./simulation.js').createMatch>} match
 * @param {()=>void} clearMovement
 * @param {()=>void} playAction */
export function commandMenu(scene, match, clearMovement, playAction) {
  const dialog = element('encounter');
  const trigger = element('command');
  if (!(dialog instanceof HTMLDialogElement) || !(trigger instanceof HTMLButtonElement))
    throw new Error('Missing command controls');
  const receiver = element('pass-target');
  if (!(receiver instanceof HTMLSelectElement)) throw new Error('Missing receiver');
  const changePlayer = element('switch-player');
  const cancel = element('cancel');
  const choices = element('choices');
  const listeners = new AbortController();
  const { signal } = listeners;

  element('new-attack').addEventListener(
    'click',
    () => {
      clearMovement();
      newAttack(match);
    },
    { signal },
  );

  /** @param {typeof commands[number] | null} command @param {number} [target] */
  const finish = (command, target = Number(receiver.value)) => {
    if (!finishEncounter(match, command, target)) return;
    dialog.close();
    if (map.active) map.close();
    clearMovement();
    if (command) playAction();
  };
  const map = passMap(match, dialog, signal, finish);
  const buttons = commands.map((command) => {
    const button = document.createElement('button');
    const cost = document.createElement('span');
    cost.textContent = `${command.cost} energy`;
    if ('title' in command) button.className = 'special';
    if (command.name === 'Shoot') button.className = 'shoot';
    button.append('title' in command ? command.title : command.name, cost);
    button.addEventListener(
      'click',
      () => {
        if (command.name === 'Pass') map.open(command, Number(receiver.value), button);
        else finish(command);
      },
      { signal },
    );
    return button;
  });
  const passButton = buttons[commands.findIndex((c) => c.name === 'Pass' && !('title' in c))];
  choices.replaceChildren(...buttons);
  changePlayer.addEventListener('click', () => switchDefender(match), { signal });
  /** @type {number | undefined} */
  let selected;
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
    clearMovement();
    const player = match.players[match.controlledId];
    const { defenderIds } = match.encounter;
    const opponents = defenderIds.map((id) => '#' + match.players[id].number);
    const rival = defenderIds
      .map((id) => roster[match.away.name]?.[match.players[id].number]?.concept)
      .find((art) => art !== undefined);
    element('rival-name').textContent = rival?.name ?? '';
    menuLabel('rival-art', '', rival?.src);
    const menu = roster[match.home.name]?.[player.number]?.menu;
    menuLabel('attack', `${match.home.name} · ${player.name} #${player.number}`, menu?.portrait);
    element('available').textContent = `${Math.floor(player.energy)} energy`;
    element('challenge').textContent = opponents.length
      ? `${match.away.name} ${opponents.join(' + ')} ${opponents.length === 1 ? 'closes' : 'close'} in!`
      : 'Choose your play';
    receiver.replaceChildren(
      ...passTargets(match).map((p) => {
        const metres = Math.round(Math.hypot(player.x - p.x, player.y - p.y));
        return new Option(`#${p.number} · ${p.role} · ${metres} m`, String(p.id));
      }),
    );
    buttons.forEach((button, i) => {
      const command = commands[i];
      button.disabled =
        'title' in command ? !canUseTechnique(player, command) : command.cost > player.energy;
    });
    element('command-tip').textContent = buttons.every((b) => b.disabled)
      ? 'Low energy · Rest to recover'
      : '← → Choose · Enter Confirm';
    dialog.showModal();
    // Enter the same picker as a manual pass, retaining Back and low-energy recovery.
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
  cancel.addEventListener('click', () => finish(null), { signal });
  dialog.addEventListener(
    'cancel',
    (event) => {
      event.preventDefault();
      if (map.active) map.back();
      else finish(null);
    },
    { signal },
  );
  dialog.addEventListener(
    'keydown',
    (event) => {
      if (event.repeat && ['Enter', 'Space'].includes(event.code)) event.preventDefault();
      if (map.active || event.target === receiver) return;
      const direction = bindings.get(event.code);
      if (!direction) return;
      event.preventDefault();
      if (event.repeat) return;
      const offset = direction === 'left' || direction === 'up' ? -1 : 1;
      const enabled = [...buttons.filter((button) => !button.disabled), cancel];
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
