import { element } from './hud.js';
import { clock } from './match.js';
import { createRunner, elapsedSeconds } from './simulation.js';

/** @param {ReturnType<typeof import('./simulation.js').createMatch>} match
 * @param {import('./ai.js').AI} ai @param {()=>void} renderMap */
export function watchMatch(match, ai, renderMap) {
  document.body.classList.add('spectator');
  element('ai-tools').hidden = false;
  const level = element('difficulty');
  const rate = element('rate');
  if (!(level instanceof HTMLSelectElement && rate instanceof HTMLSelectElement))
    throw new Error('Missing AI controls');
  level.value = ai.difficulty;
  level.onchange = () => {
    const url = new URL(location.href);
    url.searchParams.set('difficulty', level.value);
    location.assign(url);
  };
  element('restart').onclick = () => location.reload();
  const run = createRunner(match);
  let previous = performance.now();
  let frame = 0;
  function render() {
    renderMap();
    element('half').textContent = match.half;
    element('clock').textContent = clock(elapsedSeconds(match));
    element('score').textContent = `${match.home.score} – ${match.away.score}`;
    const action = match.lastAction;
    element('latest').textContent = ai.finished ? 'Full time' : (action?.outcome ?? 'First half');
    for (const side of /** @type {const} */ (['home', 'away'])) {
      const { passes, shots } = ai[side];
      element(side + '-stats').textContent =
        `${match[side].name} · ${passes} passes · ${shots} shots`;
    }
  }
  /** @param {number} now */
  const advance = (now) => {
    // Limit catch-up work when a background tab becomes visible again.
    run(Math.max(0, Math.min(now - previous, 250)) * Number(rate.value));
    previous = now;
    render();
    if (!ai.finished) frame = requestAnimationFrame(advance);
  };
  render();
  frame = requestAnimationFrame(advance);
  window.addEventListener('pagehide', () => cancelAnimationFrame(frame));
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && !ai.finished) {
      previous = performance.now();
      frame = requestAnimationFrame(advance);
    }
  });
}
