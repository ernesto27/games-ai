import { element } from './hud.js';
import { createPause } from './pause.js';
import { clock } from './match.js';
import { createRunner, elapsedSeconds } from './simulation.js';

/** @param {ReturnType<typeof import('./simulation.js').createMatch>} match
 * @param {import('./ai.js').AI} ai @param {()=>void} renderMap */
export function watchMatch(match, ai, renderMap) {
  document.body.classList.add('spectator');
  element('ai-tools').hidden = false;

  const rate = element('rate');
  if (!(rate instanceof HTMLSelectElement)) throw new Error('Missing AI controls');
  for (const [id, value] of [
    ['difficulty', ai.difficulty],
    ['format', ai.knockout ? 'knockout' : 'regulation'],
  ]) {
    const select = element(id);
    if (!(select instanceof HTMLSelectElement)) throw new Error('Missing ' + id);
    select.value = value;
    select.onchange = () => {
      const url = new URL(location.href);
      url.searchParams.set(id, select.value);
      location.assign(url);
    };
  }
  const techniques = element('techniques');
  if (!(techniques instanceof HTMLInputElement)) throw new Error('Missing specials control');
  techniques.checked = ai.techniques;
  techniques.onchange = () => {
    const url = new URL(location.href);
    if (techniques.checked) url.searchParams.set('specials', 'on');
    else url.searchParams.delete('specials');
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
    const events = element('events');
    while (events.childElementCount < ai.log.length) {
      const entry = document.createElement('li');
      entry.textContent = ai.log[events.childElementCount];
      events.prepend(entry);
    }
    element('latest').textContent = status(match, ai);
    if (ai.finished) showReport(match, ai);
    for (const side of /** @type {const} */ (['home', 'away'])) {
      const { passes, shots } = ai[side];
      element(side + '-stats').textContent =
        `${match[side].name} · ${passes} passes · ${shots} shots`;
    }
  }
  const pause = createPause(() => {});
  /** @param {number} now */
  const advance = (now) => {
    // Limit catch-up work when a background tab becomes visible again.
    // A paused match keeps its clock; resuming must not catch up on the paused time.
    if (!pause.isPaused()) run(Math.max(0, Math.min(now - previous, 250)) * Number(rate.value));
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

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {import('./ai.js').AI} AI */
/** @param {AI} ai */
function penalties(ai) {
  return ai.home.kicks.filter(Boolean).length + ' – ' + ai.away.kicks.filter(Boolean).length;
}

/** @param {Match} match @param {AI} ai */
function status(match, ai) {
  if (ai.finished) return 'Full time';
  if (ai.stop === 'Interval') return match.half === 'HT' ? 'Halftime' : 'Extra time';
  if (ai.stop === 'Shootout')
    return (
      'Pens · ' +
      penalties(ai) +
      ' · ' +
      match[ai.side].name +
      ' #' +
      match.players[match.controlledId].number
    );
  if (ai.stop)
    return (
      (match.lastAction?.outcome === 'Goal' ? 'Goal! · ' : '') + match[ai.side].name + ' ' + ai.stop
    );
  if (match.lastAction?.technique)
    return match.lastAction.technique + ' · ' + match.lastAction.outcome;
  return match.lastAction?.outcome ?? 'In play';
}

/** @param {Match} match @param {AI} ai */
function showReport(match, ai) {
  const { home, away, winner } = ai;
  const result = winner ? match[winner].name + ' win' : 'Draw';
  const decidedBy = home.kicks.length
    ? ' · ' + penalties(ai) + ' on penalties'
    : match.tick > ai.fullTime
      ? ' after extra time'
      : '';
  element('verdict').textContent = result + decidedBy;
  const stats = element('totals');
  /** @param {string} label @param {string|number} left @param {string|number} right */
  function row(label, left, right) {
    const tr = document.createElement('tr');
    for (const value of [left, label, right]) {
      const cell = document.createElement(value === label ? 'th' : 'td');
      cell.textContent = String(value);
      tr.append(cell);
    }
    stats.append(tr);
  }
  const share = Math.round(
    (100 * home.possessionTicks) / (home.possessionTicks + away.possessionTicks),
  );
  if (home.kicks.length) {
    /** @param {boolean[]} kicks */
    const marks = (kicks) => kicks.map((scored) => (scored ? '●' : '×')).join(' ');
    row('Shootout', marks(home.kicks), marks(away.kicks));
  }
  row('Possession', share + '%', 100 - share + '%');
  row('Shots', home.shots, away.shots);
  row('Passes', home.passes, away.passes);
  row('Dribbles', home.dribbles, away.dribbles);
  row('Corners', home.corners, away.corners);
  row('Throw-ins', home.throws, away.throws);
  row('Goal kicks', home.goalKicks, away.goalKicks);
  row('Free kicks', home.freeKicks, away.freeKicks);
  row('Penalties', home.penalties, away.penalties);
  row('Substitutions', home.substitutions.length, away.substitutions.length);
  element('report').hidden = false;
}
