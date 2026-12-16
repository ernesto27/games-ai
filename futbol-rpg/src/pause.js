/** A pause the user can toggle at any moment with the Pause button, P, or Escape to resume.
 * No overlay covers the game: the button turns into Resume and the clock blinks.
 * While paused, key presses other than P and Escape never reach the game, so no
 * command, switch or skip can start. Key releases still pass, so held keys don't stick.
 * @param {(paused: boolean) => void} onChange @param {AbortSignal} [signal] */
export function createPause(onChange, signal) {
  const buttons = [...document.querySelectorAll('[data-pause]')];
  let paused = false;
  /** @param {boolean} next */
  const set = (next) => {
    if (next === paused) return;
    paused = next;
    document.body.classList.toggle('paused', paused);
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(paused));
      button.textContent = paused ? 'Resume · P' : 'Pause · P';
    }
    onChange(paused);
  };
  for (const button of buttons) button.addEventListener('click', () => set(!paused), { signal });
  window.addEventListener(
    'keydown',
    (event) => {
      const plainP =
        event.code === 'KeyP' && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey;
      if (plainP) {
        // The command menu and pass map already freeze play.
        if (!paused && document.querySelector('dialog[open]')) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        set(!paused);
      } else if (paused && event.code === 'Escape') {
        event.stopImmediatePropagation();
        set(false);
      } else if (paused) event.stopImmediatePropagation();
    },
    { capture: true, signal },
  );
  return { isPaused: () => paused };
}
