import { distance, passDelivery, passTargets } from './actions.js';
import { element, menuLabel } from './hud.js';
import { roster } from './roster.js';
import { bindings, nextReceiver } from './mapControls.js';
import { playNames, roleNames } from './spanish.js';

/** @typedef {import('./encounters.js').Command} Command */
/** Keep tentative aim out of the match until the player confirms.
 * @param {ReturnType<typeof import('./simulation.js').createMatch>} match
 * @param {HTMLDialogElement} dialog @param {AbortSignal} signal
 * @param {(choice:Command,id:number)=>void} confirm */
export function passMap(match, dialog, signal, confirm) {
  const options = element('play-options');
  const picker = element('pass-picker');
  const line = element('pass-line');
  const ring = element('pass-ring');
  const spots = element('pass-spots');
  const send = element('pass-confirm');
  /** @type {{choice:Command,targets:ReturnType<typeof passTargets>,index:number,button:HTMLButtonElement}|null} */
  let aim = null;

  /** @param {number} index */
  function select(index) {
    if (!aim) return;
    aim.index = index;
    const target = aim.targets[index];
    ring.setAttribute('cx', String(target.x));
    ring.setAttribute('cy', String(target.y));
    line.setAttribute('x2', String(target.x));
    line.setAttribute('y2', String(target.y));
    const carrier = match.players[match.controlledId];
    const metres = Math.round(distance(carrier, target));
    const menu = roster[match.home.name]?.[target.number]?.menu;
    menuLabel(
      'pass-info',
      `#${target.number} · ${menu ? target.name : roleNames[target.role]} · ${metres} m`,
      menu?.avatar,
    );
    send.textContent =
      aim.choice.name === 'One-two'
        ? `Pared con #${target.number}`
        : `${passDelivery(carrier) === 'Kick' ? 'Sacar' : 'Pasar'} al #${target.number}`;
    send.focus({ preventScroll: true });
  }

  function close() {
    aim = null;
    picker.hidden = true;
    options.hidden = false;
    spots.replaceChildren();
    dialog.setAttribute('aria-labelledby', 'challenge');
    dialog.setAttribute('aria-describedby', 'command-tip');
  }
  function back() {
    const button = aim?.button;
    close();
    button?.focus();
  }

  element('pass-back').addEventListener('click', back, { signal });
  send.addEventListener(
    'click',
    () => {
      if (aim) confirm(aim.choice, aim.targets[aim.index].id);
    },
    { signal },
  );
  dialog.addEventListener(
    'keydown',
    (event) => {
      if (!aim || event.ctrlKey || event.metaKey || event.altKey) return;
      if (
        event.code === 'Enter' &&
        event.target !== send &&
        event.target !== element('pass-back')
      ) {
        event.preventDefault();
        if (!event.repeat) send.click();
        return;
      }
      if (!bindings.has(event.code) && event.code !== 'KeyQ' && event.code !== 'KeyE') return;
      event.preventDefault();
      if (!event.repeat) select(nextReceiver(aim.targets, aim.index, event.code));
    },
    { signal },
  );
  spots.addEventListener(
    'click',
    (event) => {
      if (event.target instanceof SVGCircleElement) select(Number(event.target.dataset.index));
    },
    { signal },
  );
  signal.addEventListener('abort', close, { once: true });

  return {
    back,
    close,
    get active() {
      return aim !== null;
    },
    /** Aim at the closest teammate first. @param {Command} choice @param {HTMLButtonElement} button */
    open(choice, button) {
      const carrier = match.players[match.controlledId];
      const targets = passTargets(match);
      aim = { choice, targets, button, index: 0 };
      options.hidden = true;
      picker.hidden = false;
      const corner = match.corner === 'kick';
      element('pass-heading').textContent =
        choice.name === 'One-two' ? 'Pared con' : corner ? 'Córner · Pasar a' : 'Pasar a';
      element('pass-back').hidden = corner;
      dialog.setAttribute('aria-labelledby', 'pass-heading');
      dialog.setAttribute('aria-describedby', 'pass-tip');
      const name = 'title' in choice ? choice.title : playNames[choice.name];
      element('pass-cost').textContent =
        name +
        ' · ' +
        (carrier.energy < choice.cost ? 'cansado, menos preciso' : choice.cost + ' de energía');
      line.setAttribute('x1', String(carrier.x));
      line.setAttribute('y1', String(carrier.y));
      spots.replaceChildren(
        ...targets.map((p, i) => {
          const spot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          spot.setAttribute('cx', String(p.x));
          spot.setAttribute('cy', String(p.y));
          spot.setAttribute('r', '5');
          spot.dataset.index = String(i);
          return spot;
        }),
      );
      select(0);
    },
  };
}
