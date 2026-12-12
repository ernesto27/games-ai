const mapSpeed = 9; // metres per second

const bindings = new Map([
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
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

/** @param {{x:number,y:number}} position @param {{x:number,y:number}} input @param {number} seconds */
export function move(position, input, seconds) {
  const distance = mapSpeed * seconds;
  return {
    x: Math.max(0, Math.min(105, position.x + input.x * distance)),
    y: Math.max(0, Math.min(68, position.y + input.y * distance)),
  };
}

/** @param {import('phaser').Scene} scene @param {{x:number,y:number}} start
 * @param {(position:{x:number,y:number})=>void} render */
export function controlMap(scene, start, render) {
  const held = new Set();
  let position = start;
  const listeners = new AbortController();
  const { signal } = listeners;
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.altKey || event.metaKey || event.ctrlKey || !bindings.has(event.code)) return;
      event.preventDefault();
      if (!event.repeat) held.add(event.code);
    },
    { signal },
  );
  window.addEventListener('keyup', (event) => held.delete(event.code), { signal });
  window.addEventListener('blur', () => held.clear(), { signal });
  document.addEventListener('visibilitychange', () => held.clear(), { signal });

  /** @param {number} _time @param {number} deltaMs */
  function update(_time, deltaMs) {
    if (!held.size) return;
    position = move(position, direction(held), deltaMs / 1000);
    render(position);
  }
  scene.events.on('update', update);
  scene.events.once('shutdown', () => {
    listeners.abort();
    scene.events.off('update', update);
  });
}
