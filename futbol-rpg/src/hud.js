import { elapsedSeconds } from './simulation.js';
import { clock, energyLevel, pitch } from './match.js';

/** @param {string} id */
export function element(id) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node;
}

/** @param {number} energy @param {number} capacity */
export function setEnergy(energy, capacity) {
  const value = energyLevel(energy, capacity);
  const meter = element('meter');
  meter.setAttribute('aria-valuemax', String(capacity));
  meter.setAttribute('aria-valuenow', String(value));
  meter.style.setProperty('--level', capacity > 0 ? (value / capacity) * 100 + '%' : '0%');
  element('energy').textContent = String(value);
  element('capacity').textContent = String(capacity);
}

/** @param {typeof import('./match.js').preview} match */
export function renderHud({ player, half, seconds, home, away }) {
  element('number').textContent = String(player.number);
  element('name').textContent = player.name;
  setEnergy(player.energy, player.capacity);
  element('half').textContent = half;
  element('clock').textContent = clock(seconds);
  element('home').textContent = home.name;
  element('away').textContent = away.name;
  element('score').textContent = `${home.score} – ${away.score}`;
}

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
const svg = 'http://www.w3.org/2000/svg';

/** @param {Match} match */
export function drawFormation(match) {
  const group = element('players');
  const ball = element('map-ball');
  const lines = element('displacement');
  const debug = element('debug');
  group.replaceChildren();
  const markers = match.players.map(({ team, number }) => {
    const marker = document.createElementNS(svg, 'g');
    const dot = document.createElementNS(svg, 'circle');
    const fill = team === 'home' ? '#fff6de' : '#9ebdff';
    dot.setAttribute('r', '3');
    dot.setAttribute('fill', fill);
    const label = document.createElementNS(svg, 'text');
    label.textContent = String(number);
    label.setAttribute('dy', '0.36em');
    marker.append(dot, label);
    group.append(marker);
    return { marker, dot, label, number, fill, lastX: NaN, lastY: NaN };
  });
  /** @type {number|null} */
  let previousControl = null;
  /** @type {number|null} */
  let previousOwner = null;
  function render() {
    const { ownerId, x, y } = match.ball;
    const selectedId = match.defenderOrder[0] ?? match.controlledId;
    if (!match.ai && previousControl !== selectedId) {
      if (previousControl !== null) {
        const old = markers[previousControl];
        old.dot.removeAttribute('id');
        old.dot.setAttribute('r', '3');
        old.dot.setAttribute('fill', old.fill);
      }
      const current = markers[selectedId];
      current.dot.id = 'controlled';
      current.dot.setAttribute('r', '3.45');
      current.dot.setAttribute('fill', '#ffbb28');
      group.append(current.marker);
      previousControl = selectedId;
    }
    if (ownerId !== previousOwner) {
      if (previousOwner !== null) markers[previousOwner].marker.classList.remove('owner');
      if (ownerId !== null) {
        const owner = markers[ownerId].marker;
        owner.classList.add('owner');
        group.append(owner);
      }
      previousOwner = ownerId;
    }
    // SVG viewBox units are metres. The browser scales pitch and markers together.
    let path = '';
    for (const player of match.players) {
      const m = markers[player.id];
      if (m.number !== player.number) {
        m.number = player.number;
        m.label.textContent = String(player.number);
      }
      if (m.lastX !== player.x || m.lastY !== player.y) {
        m.lastX = player.x;
        m.lastY = player.y;
        m.dot.setAttribute('cx', String(player.x));
        m.dot.setAttribute('cy', String(player.y));
        m.label.setAttribute('x', String(player.x));
        m.label.setAttribute('y', String(player.y));
      }
      if (!debug.hidden) path += `M${player.anchor.x} ${player.anchor.y}L${player.x} ${player.y}`;
    }
    if (path || lines.hasAttribute('d')) {
      if (path) lines.setAttribute('d', path);
      else lines.removeAttribute('d');
    }
    // Offset only possessed balls so the owner’s number stays visible.
    ball.setAttribute(
      'cx',
      String(ownerId === null ? x : x + (x > pitch.width - 2.5 ? -2.5 : 2.5)),
    );
    ball.setAttribute('cy', String(ownerId === null ? y : y + (y > pitch.height - 2 ? -2 : 2)));
  }
  render();
  return render;
}

/** @param {Match} match */
export function liveHud(match) {
  let player = match.players[match.controlledId];
  const time = element('clock');
  const half = element('half');
  // Start from the match, not the static preview's 2nd-half 78:24 header.
  let seconds = -1;
  /** @type {string | null} */
  let period = null;
  let energy = player.energy;
  const banner = element('result');
  const outcome = element('outcome');
  const restart = element('new-attack');
  /** @type {Match['lastAction']} */
  let shown = null;
  let owner = match.ball.ownerId;
  return (playing = false) => {
    const changedPlayer = !playing && player.id !== match.controlledId;
    if (changedPlayer) {
      player = match.players[match.controlledId];
      element('number').textContent = String(player.number);
      element('name').textContent = player.name;
      element('game').setAttribute(
        'aria-label',
        player.name + ' #' + player.number + ' on the stadium pitch',
      );
    }
    const level = Math.floor(player.energy);
    if (changedPlayer || energy !== level) {
      energy = level;
      setEnergy(energy, player.capacity);
    }
    // Commit the cost immediately, but reveal the outcome only after playback.
    if (playing) return;
    const action = match.lastAction;
    if (shown !== action || owner !== match.ball.ownerId) {
      owner = match.ball.ownerId;
      shown = action;
      element('score').textContent = `${match.home.score} – ${match.away.score}`;
      banner.hidden = !action;
      if (action) {
        const loose = action.outcome === 'Loose ball' || action.outcome === 'Punched';
        const recoveryId = loose ? owner : null;
        const actor = match.players[recoveryId ?? action.playerId];
        const team = actor.team === 'home' ? match.home : match.away;
        const moves = [action.technique, action.counter?.title].filter(Boolean).join(' vs ');
        outcome.textContent = `${moves ? moves + ' · ' : ''}${action.critical ? 'Critical · ' : ''}${recoveryId !== null ? 'Recovered' : action.outcome} · ${team.name} #${actor.number}`;
        restart.hidden =
          action.outcome !== 'Goal' &&
          action.outcome !== 'Pass complete' &&
          match.ball.ownerId === match.controlledId;
      }
    }
    if (period !== match.half) {
      period = match.half;
      half.textContent = period;
      if (period === 'FT') {
        banner.hidden = false;
        restart.hidden = true;
        outcome.textContent = `Full time · ${match.home.name} ${match.home.score} – ${match.away.score} ${match.away.name}`;
      }
    }
    const now = elapsedSeconds(match);
    if (now !== seconds) {
      seconds = now;
      time.textContent = clock(now);
    }
  };
}

/** Static artwork stays in the paused menu. The label remains usable if an image fails.
 * @param {string} id @param {string} text @param {string} [src] */
export function menuLabel(id, text, src) {
  const label = element(id);
  label.textContent = text;
  if (!src) return;
  const image = new Image();
  image.alt = '';
  image.onerror = () => image.remove();
  image.src = src;
  label.prepend(image);
}
