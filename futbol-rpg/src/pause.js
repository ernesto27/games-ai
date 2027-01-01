/** A pause the user can toggle at any moment with the Pause button, P, or Escape to resume.
 * While paused, a dialog handles its own keys. Elsewhere, only P and Escape can resume
 * the game. Key releases still pass, so held keys don't stick.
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
      if (button.getAttribute('data-pause') !== 'options')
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
      if (paused && document.querySelector('dialog[open]')) return;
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
  return { isPaused: () => paused, resume: () => set(false) };
}
