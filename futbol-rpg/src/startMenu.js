import { modes } from './difficulty.js';
import { element } from './hud.js';
import { bindings } from './mapControls.js';

/** The title, instructions, difficulty and Start button shown before the match.
 * Until Start is pressed nothing behind it can be clicked, and no key reaches the game.
 * @param {(mode: import('./difficulty.js').Mode) => void} onStart Gets the chosen difficulty. */
export function startMenu(onStart) {
  const screen = element('start-menu');
  const start = element('start');
  const page = element('stage').closest('main');
  if (!page) throw new Error('Missing main');
  const options = [...screen.querySelectorAll('input')];
  // Every match asks again, even if the browser restores the last choice on reload.
  for (const option of options) option.checked = option.value === 'regular';
  const listeners = new AbortController();
  const { signal } = listeners;
  // Only propagation stops, so Enter and Space still press the focused button.
  window.addEventListener(
    'keydown',
    (event) => {
      event.stopImmediatePropagation();
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const direction = bindings.get(event.code);
      if (direction !== 'left' && direction !== 'right') return;
      event.preventDefault();
      const current = options.findIndex((option) => option.checked);
      const next = options[current + (direction === 'left' ? -1 : 1)];
      if (next) next.checked = true;
      start.focus();
    },
    { capture: true, signal },
  );
  // Keep Start focused after a click on a difficulty, so Enter always starts the match.
  for (const option of options) option.addEventListener('click', () => start.focus(), { signal });
  const close = () => {
    listeners.abort();
    screen.hidden = true;
    page.inert = false;
  };
  start.addEventListener(
    'click',
    () => {
      const chosen = options.find((option) => option.checked)?.value;
      const name = chosen === 'easy' || chosen === 'hard' ? chosen : 'regular';
      close();
      onStart(modes[name]);
    },
    { signal },
  );
  screen.hidden = false;
  page.inert = true;
  start.focus();
  return { isOpen: () => !screen.hidden, close };
}
