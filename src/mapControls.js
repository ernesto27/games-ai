export const bindings = new Map([
  ['ArrowLeft', 'left'],
  ['KeyA', 'left'],
  ['ArrowRight', 'right'],
  ['KeyD', 'right'],
  ['ArrowUp', 'up'],
  ['KeyW', 'up'],
  ['ArrowDown', 'down'],
  ['KeyS', 'down'],
]);

/** @param {Set<string>} held */
export function direction(held) {
  const active = new Set(Array.from(held, (code) => bindings.get(code)));
  const x = Number(active.has('right')) - Number(active.has('left'));
  const y = Number(active.has('down')) - Number(active.has('up'));
  return { x, y };
}

/** @param {import('phaser').Scene} scene */
export function keyboard(scene) {
  /** @type {Set<string>} */
  const held = new Set();
  const listeners = new AbortController();
  const { signal } = listeners;
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.target instanceof HTMLSelectElement || event.defaultPrevented) return;
      if (event.altKey || event.metaKey || event.ctrlKey || !bindings.has(event.code)) return;
      event.preventDefault();
      if (!event.repeat) held.add(event.code);
    },
    { signal },
  );
  window.addEventListener('keyup', (event) => held.delete(event.code), { signal });
  window.addEventListener('blur', () => held.clear(), { signal });
  document.addEventListener('visibilitychange', () => held.clear(), { signal });

  scene.events.once('shutdown', () => listeners.abort());
  return { readInput: () => direction(held), clear: () => held.clear() };
}
