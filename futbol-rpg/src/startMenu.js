import { element } from './hud.js';

/** The title, instructions and Start button shown before the match.
 * Until Start is pressed nothing behind it can be clicked, and no key reaches the game.
 * @param {() => void} onStart */
export function startMenu(onStart) {
  const screen = element('start-menu');
  const start = element('start');
  const page = element('stage').closest('main');
  if (!page) throw new Error('Missing main');
  const listeners = new AbortController();
  const { signal } = listeners;
  // Only propagation stops, so Enter and Space still press the focused button.
  window.addEventListener('keydown', (event) => event.stopImmediatePropagation(), {
    capture: true,
    signal,
  });
  const close = () => {
    listeners.abort();
    screen.hidden = true;
    page.inert = false;
  };
  start.addEventListener(
    'click',
    () => {
      close();
      onStart();
    },
    { signal },
  );
  screen.hidden = false;
  page.inert = true;
  start.focus();
  return { isOpen: () => !screen.hidden, close };
}
