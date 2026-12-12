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
  const markers = match.players.map(({ id, team, number }) => {
    const controlled = !match.ai && id === match.controlledId;
    const marker = document.createElementNS(svg, 'g');
    const dot = document.createElementNS(svg, 'circle');
    dot.setAttribute('r', controlled ? '3.45' : '3');
    dot.setAttribute('fill', controlled ? '#ffbb28' : team === 'home' ? '#fff6de' : '#c29aff');
    if (controlled) dot.id = 'controlled';
    const label = document.createElementNS(svg, 'text');
    label.textContent = String(number);
    label.setAttribute('dy', '0.36em');
    marker.append(dot, label);
    group.append(marker);
    return { marker, dot, label, number, lastX: NaN, lastY: NaN };
  });
  if (!match.ai) group.append(markers[match.controlledId].marker);
  /** @type {number|null} */
  let previousOwner = null;
  function render() {
    const { ownerId, x, y } = match.ball;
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
  const player = match.players[match.controlledId];
  const time = element('clock');
  let seconds = elapsedSeconds(match);
  let energy = player.energy;
  const banner = element('result');
  const outcome = element('outcome');
  const restart = element('new-attack');
  /** @type {Match['lastAction']} */
  let shown = null;
  let owner = match.ball.ownerId;
  return (playing = false) => {
    const level = Math.floor(player.energy);
    if (energy !== level) {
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
        const recoveryId = action.outcome === 'Loose ball' ? owner : null;
        const actor = match.players[recoveryId ?? action.playerId];
        const team = actor.team === 'home' ? match.home : match.away;
        const moves = [action.technique, action.counter?.title].filter(Boolean).join(' vs ');
        outcome.textContent = `${moves ? moves + ' · ' : ''}${action.critical ? 'Critical · ' : ''}${recoveryId !== null ? 'Recovered' : action.outcome} · ${team.name} #${actor.number}`;
        restart.hidden = match.ball.ownerId === match.controlledId;
      }
    }
    const now = elapsedSeconds(match);
    if (now !== seconds) {
      seconds = now;
      time.textContent = clock(now);
    }
  };
}
