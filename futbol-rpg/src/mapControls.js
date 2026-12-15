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
      // A key the command menu or pass map used for navigation never moves the player.
      if (event.target instanceof HTMLSelectElement || event.defaultPrevented) return;
      if (event.altKey || event.metaKey || event.ctrlKey || !bindings.has(event.code)) return;
      event.preventDefault();
      // Held keys stay held through menus and cinematics; repeats also restore a key
      // after a blur cleared it.
      held.add(event.code);
    },
    { signal },
  );
  window.addEventListener('keyup', (event) => held.delete(event.code), { signal });
  window.addEventListener('blur', () => held.clear(), { signal });
  document.addEventListener('visibilitychange', () => held.clear(), { signal });

  scene.events.once('shutdown', () => listeners.abort());
  return { readInput: () => direction(held) };
}

/** Prefer nearby teammates in the pressed direction, penalizing sideways distance.
 * @param {ReturnType<typeof import('./actions.js').passTargets>} targets
 * @param {number} current @param {string} code */
export function nextReceiver(targets, current, code) {
  if (code === 'KeyQ' || code === 'KeyE') {
    const offset = code === 'KeyQ' ? -1 : 1;
    return (current + offset + targets.length) % targets.length;
  }
  const axis = direction(new Set([code]));
  const origin = targets[current];
  let best = current;
  let score = Infinity;
  for (const [i, p] of targets.entries()) {
    const dx = p.x - origin.x;
    const dy = p.y - origin.y;
    if (dx * axis.x + dy * axis.y <= 0) continue;
    const sideways = Math.abs(dx * axis.y - dy * axis.x);
    const cost = Math.hypot(dx, dy) + sideways;
    if (cost < score) {
      best = i;
      score = cost;
    }
  }
  return best;
}
