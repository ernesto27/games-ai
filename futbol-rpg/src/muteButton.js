import { element } from './hud.js';

/** The speaker button over the match, and its M key. Both work at any moment after Start, even
 * during a scene or a pause. While a menu is open only the key does.
 * @param {(muted: boolean) => void} onChange @param {AbortSignal} signal */
export function muteButton(onChange, signal) {
  const button = element('mute');
  let muted = false;
  const toggle = () => {
    muted = !muted;
    button.setAttribute('aria-pressed', String(muted));
    onChange(muted);
  };
  button.addEventListener('click', toggle, { signal });
  // A click must not take the focus, or the next Space or Enter would press the button again.
  button.addEventListener('mousedown', (event) => event.preventDefault(), { signal });
  // Capture, and before the pause's own listener, which keeps other keys from the game.
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.code !== 'KeyM' || event.repeat) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      toggle();
    },
    { capture: true, signal },
  );
  button.hidden = false;
}
