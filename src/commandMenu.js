import { techniqueIssue } from './techniques.js';
import { passTargets } from './actions.js';
import { newAttack } from './simulation.js';
import { bindings } from './mapControls.js';
import { checkEncounter, commands, finishEncounter } from './encounters.js';
import { element } from './hud.js';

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
  const cancel = element('cancel');
  const choices = element('choices');
  const listeners = new AbortController();
  const { signal } = listeners;
  const player = match.players[match.controlledId];

  element('new-attack').addEventListener(
    'click',
    () => {
      clearMovement();
      newAttack(match);
    },
    { signal },
  );

  /** @param {typeof commands[number] | null} command */
  const finish = (command) => {
    const target = Number(receiver.value);
    if (!finishEncounter(match, command, target)) return;
    dialog.close();
    clearMovement();
    if (command) playAction();
  };
  const buttons = commands.map((command) => {
    const button = document.createElement('button');
    const cost = document.createElement('span');
    cost.textContent = `${command.cost} energy`;
    if ('title' in command) {
      button.className = 'special';
      if ('partnerCost' in command) {
        button.classList.add('combination');
        cost.textContent = 'Shot · You ' + command.cost + ' + partner ' + command.partnerCost;
        button.setAttribute('aria-describedby', 'partner-hint');
      }
    }
    button.append('title' in command ? command.title : command.name, cost);
    button.addEventListener('click', () => finish(command), { signal });
    return button;
  });
  choices.replaceChildren(...buttons);
  const hint = element('partner-hint');
  const refreshChoices = () => {
    const target = match.players[Number(receiver.value)];
    buttons.forEach((button, i) => {
      const command = commands[i];
      if (!('title' in command)) {
        button.disabled = command.cost > player.energy;
        return;
      }
      const issue = techniqueIssue(player, command, target);
      button.disabled = !!issue;
      if ('partnerCost' in command) {
        hint.textContent = issue
          ? 'Twin Arc · ' + issue
          : 'Twin Arc ready with #' + target.number + ' · ' + Math.floor(target.energy) + ' energy';
        hint.classList.toggle('blocked', !!issue);
      }
    });
    element('command-tip').textContent = buttons.every((b) => b.disabled)
      ? 'Low energy · Rest to recover'
      : '← → Choose · Enter Confirm';
  };
  receiver.addEventListener('change', refreshChoices, { signal });

  const sync = () => {
    trigger.disabled = match.ball.ownerId !== match.controlledId;
    if (!match.encounter || dialog.open) return;
    clearMovement();
    const { defenderIds } = match.encounter;
    const opponents = defenderIds.map((id) => '#' + match.players[id].number);
    element('attack').textContent = `${match.home.name} · ${player.name} #${player.number}`;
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
    refreshChoices();
    dialog.showModal();
  };
  const open = () => {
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
        event.code !== 'KeyC' ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target instanceof HTMLSelectElement ||
        dialog.open ||
        event.repeat
      )
        return;
      event.preventDefault();
      open();
    },
    { signal },
  );
  cancel.addEventListener('click', () => finish(null), { signal });
  dialog.addEventListener(
    'cancel',
    (event) => {
      event.preventDefault();
      finish(null);
    },
    { signal },
  );
  dialog.addEventListener(
    'keydown',
    (event) => {
      if (event.repeat && ['Enter', 'Space'].includes(event.code)) event.preventDefault();
      if (event.target === receiver) return;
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
