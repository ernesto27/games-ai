import { lineUp } from './formations.js';
import { element } from './hud.js';
import { changeHomeFormation } from './simulation.js';

const svg = 'http://www.w3.org/2000/svg';
const shapes = /** @type {const} */ (['4-4-2', '4-3-3', '4-3-1-2']);

/** The paused options and the three formation previews.
 * @param {ReturnType<typeof import('./simulation.js').createMatch>} match
 * @param {() => void} resumeMatch @param {AbortSignal} signal */
export function formationMenu(match, resumeMatch, signal) {
  const dialog = element('tactics-menu');
  const title = element('tactics-title');
  const options = element('pause-options');
  const formation = element('formation-options');
  const resume = element('resume-match');
  const openFormation = element('open-formation');
  if (!(dialog instanceof HTMLDialogElement && openFormation instanceof HTMLButtonElement))
    throw new Error('Missing match options');

  let selected = 0;
  const cards = shapes.map((shape, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'formation-card';
    const label = document.createElement('strong');
    label.textContent = shape;
    const badge = document.createElement('small');
    badge.textContent = 'Actual';
    badge.setAttribute('aria-hidden', 'true');
    const field = document.createElementNS(svg, 'svg');
    field.setAttribute('viewBox', '-4 -4 76 113');
    field.setAttribute('aria-hidden', 'true');
    // The live map faces right. Turn the pitch and its positions so this card faces up.
    const lines = document.createElementNS(svg, 'use');
    lines.setAttribute('href', '#pitch-lines');
    lines.setAttribute('transform', 'translate(0 105) rotate(-90)');
    field.append(lines);
    for (const { number, x, y } of lineUp(match.home.name, shape)) {
      const marker = document.createElementNS(svg, 'g');
      marker.setAttribute('transform', `translate(${y} ${105 - x})`);
      const circle = document.createElementNS(svg, 'circle');
      circle.setAttribute('r', '3.6');
      const shirt = document.createElementNS(svg, 'text');
      shirt.textContent = String(match.players[number - 1].number);
      marker.append(circle, shirt);
      field.append(marker);
    }
    button.append(label, badge, field);
    button.addEventListener('click', () => select(index), { signal });
    return { button, badge };
  });
  element('formation-cards').replaceChildren(...cards.map(({ button }) => button));

  /** @param {number} index */
  function select(index) {
    selected = (index + cards.length) % cards.length;
    cards.forEach(({ button }, i) => {
      button.tabIndex = i === selected ? 0 : -1;
      button.setAttribute('aria-pressed', String(i === selected));
    });
    cards[selected].button.focus();
  }

  function showOptions() {
    formation.hidden = true;
    options.hidden = false;
    title.textContent = 'Opciones';
  }

  function back() {
    showOptions();
    openFormation.focus();
  }

  function confirm() {
    changeHomeFormation(match, shapes[selected]);
    resumeMatch();
  }

  resume.addEventListener('click', resumeMatch, { signal });
  openFormation.addEventListener(
    'click',
    () => {
      options.hidden = true;
      formation.hidden = false;
      title.textContent = 'Formación';
      const active = shapes.indexOf(match.home.formation);
      cards.forEach(({ button, badge }, i) => {
        badge.hidden = i !== active;
        if (i === active) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
      select(active < 0 ? 0 : active);
    },
    { signal },
  );
  element('back-to-options').addEventListener('click', back, { signal });
  element('apply-formation').addEventListener('click', confirm, { signal });
  dialog.addEventListener(
    'cancel',
    (event) => {
      event.preventDefault();
      if (formation.hidden) resumeMatch();
      else back();
    },
    { signal },
  );
  dialog.addEventListener(
    'keydown',
    (event) => {
      event.stopPropagation();
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.repeat && ['Enter', 'Space', 'KeyP'].includes(event.code)) {
        event.preventDefault();
        return;
      }
      if (event.code === 'KeyP') {
        event.preventDefault();
        if (formation.hidden) resumeMatch();
        else back();
      } else if (formation.hidden && ['ArrowUp', 'ArrowDown'].includes(event.code)) {
        event.preventDefault();
        (document.activeElement === resume && !openFormation.disabled
          ? openFormation
          : resume
        ).focus();
      } else if (!formation.hidden && ['ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
        select(selected + (event.code === 'ArrowLeft' ? -1 : 1));
      } else if (event.code === 'Enter' && cards.some(({ button }) => button === event.target)) {
        event.preventDefault();
        confirm();
      }
    },
    { signal },
  );
  signal.addEventListener('abort', () => dialog.close(), { once: true });
  return {
    /** @param {boolean} canChange */
    open(canChange) {
      showOptions();
      openFormation.disabled = !canChange;
      dialog.showModal();
      resume.focus();
    },
    close: () => dialog.close(),
  };
}
