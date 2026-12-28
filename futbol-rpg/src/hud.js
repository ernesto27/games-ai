import { elapsedSeconds } from './simulation.js';
import { clock, energyLevel, pitch } from './match.js';
import { aimNames, halfNames, outcomeNames } from './spanish.js';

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

/** @param {{score:number}} home @param {{score:number}} away */
export function showScore(home, away) {
  for (const [id, { score }] of /** @type {const} */ ([
    ['home-goals', home],
    ['away-goals', away],
  ])) {
    const goals = element(id);
    goals.textContent = String(score);
    // The match scoreboard pads a single digit with a zero, as stadium boards do.
    goals.classList.toggle('single', score < 10);
  }
}

/** @param {typeof import('./match.js').preview} match */
export function renderHud({ player, half, seconds, home, away }) {
  element('number').textContent = String(player.number);
  element('name').textContent = player.name;
  setEnergy(player.energy, player.capacity);
  element('half').textContent = halfNames[half] ?? half;
  element('clock').textContent = clock(seconds);
  element('home').textContent = home.name;
  element('away').textContent = away.name;
  showScore(home, away);
}

/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {{x:number,y:number}} Spot */
const svg = 'http://www.w3.org/2000/svg';
// Markers have a 3 m radius, so centres this far apart only touch.
const markerGapMetres = 6;
const spreadPasses = 12;
// How far a marker's offset from its player may change per redraw: 9 m takes about
// 0.15 s at 60 frames per second.
const offsetStepMetres = 1;
// The carrier's arrow needs this much pitch above him.
const arrowRoomMetres = 5;

/** Where to draw each map marker: its real position, nudged apart wherever two circles
 * would overlap. Rivals in contact stand 4 m apart or less, closer than the markers are
 * wide, so the map spreads them instead of the match. Pinned markers (the ball carrier and
 * the selected player) keep their real spot unless they overlap each other or a marker
 * pressed into a corner has nowhere else to go.
 * @param {Spot[]} positions @param {Set<number>} pinned @returns {Spot[]} */
export function spreadMarkers(positions, pinned) {
  const spots = positions.map(({ x, y }) => ({ x, y }));
  /** Move a spot along a unit direction, staying on the pitch, and return how far it got
   * along that direction. Clamping inside the loop lets the next pass slide markers along
   * the touchline. @param {Spot} spot @param {number} ux @param {number} uy @param {number} metres */
  const shift = (spot, ux, uy, metres) => {
    const { x, y } = spot;
    spot.x = Math.max(0, Math.min(pitch.width, x + ux * metres));
    spot.y = Math.max(0, Math.min(pitch.height, y + uy * metres));
    return (spot.x - x) * ux + (spot.y - y) * uy;
  };
  for (let pass = 0; pass < spreadPasses; pass++) {
    let overlapped = false;
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        const a = spots[i];
        const b = spots[j];
        const gap = Math.hypot(b.x - a.x, b.y - a.y);
        if (gap >= markerGapMetres) continue;
        overlapped = true;
        // Markers on the same spot separate vertically, away from the nearer touchline,
        // so the layout is deterministic and the moved marker has room.
        const ux = gap > 0 ? (b.x - a.x) / gap : 0;
        const uy = gap > 0 ? (b.y - a.y) / gap : a.y > pitch.height / 2 ? -1 : 1;
        // A pinned marker stays put and the other one moves the whole way.
        const shareA = pinned.has(i) === pinned.has(j) ? 0.5 : pinned.has(i) ? 0 : 1;
        const push = markerGapMetres - gap;
        // Whatever the touchline stops one marker from moving, the other takes, even if
        // pinned. Otherwise a marker in a corner would stay buried under its neighbour.
        const movedA = shift(a, -ux, -uy, push * shareA);
        const movedB = shift(b, ux, uy, push - movedA);
        if (movedA + movedB < push) shift(a, -ux, -uy, push - movedA - movedB);
      }
    }
    if (!overlapped) break;
  }
  return spots;
}

/** Spread markers that slide into place instead of jumping. Real movement is drawn at
 * once; only each marker's offset from its player eases, for example when the ball changes
 * hands and a different marker becomes pinned. Pinned markers always sit on their player.
 * A marker's first layout, and any layout with `settle`, is drawn in place at once.
 * @returns {(positions: Spot[], pinned: Set<number>, settle?: boolean) => Spot[]} */
export function markerLayout() {
  /** @type {Spot[]} */
  const offsets = [];
  return (positions, pinned, settle = false) =>
    spreadMarkers(positions, pinned).map((spot, id) => {
      const player = positions[id];
      const last = offsets[id];
      let x = spot.x - player.x;
      let y = spot.y - player.y;
      const change = last ? Math.hypot(x - last.x, y - last.y) : 0;
      if (last && !settle && !pinned.has(id) && change > offsetStepMetres) {
        x = last.x + ((x - last.x) / change) * offsetStepMetres;
        y = last.y + ((y - last.y) / change) * offsetStepMetres;
      }
      offsets[id] = { x, y };
      return { x: player.x + x, y: player.y + y };
    });
}

/** @param {Match} match */
export function drawFormation(match) {
  const group = element('players');
  const ball = element('map-ball');
  const carrier = element('carrier');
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
  const layout = markerLayout();
  let drawnTick = NaN;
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
    const pinned = new Set([selectedId]);
    if (ownerId !== null) pinned.add(ownerId);
    // While the match stands still (a command menu, a stoppage) nothing slides, so the
    // frozen map shows every marker settled.
    const spots = layout(match.players, pinned, match.tick === drawnTick);
    drawnTick = match.tick;
    let path = '';
    for (const player of match.players) {
      const m = markers[player.id];
      if (m.number !== player.number) {
        m.number = player.number;
        m.label.textContent = String(player.number);
      }
      const spot = spots[player.id];
      if (m.lastX !== spot.x || m.lastY !== spot.y) {
        m.lastX = spot.x;
        m.lastY = spot.y;
        m.dot.setAttribute('cx', String(spot.x));
        m.dot.setAttribute('cy', String(spot.y));
        m.label.setAttribute('x', String(spot.x));
        m.label.setAttribute('y', String(spot.y));
      }
      if (!debug.hidden) path += `M${player.anchor.x} ${player.anchor.y}L${player.x} ${player.y}`;
    }
    if (path || lines.hasAttribute('d')) {
      if (path) lines.setAttribute('d', path);
      else lines.removeAttribute('d');
    }
    // Offset only possessed balls so the owner’s number stays visible. A possessed ball
    // follows the owner's marker, which leaves his spot only to make room for the selected
    // player's marker.
    const { x: bx, y: by } = ownerId === null ? { x, y } : spots[ownerId];
    ball.setAttribute(
      'cx',
      String(ownerId === null ? bx : bx + (bx > pitch.width - 2.5 ? -2.5 : 2.5)),
    );
    ball.setAttribute('cy', String(ownerId === null ? by : by + (by > pitch.height - 2 ? -2 : 2)));
    // A loose ball has no carrier to point at.
    carrier.style.display = ownerId === null ? 'none' : '';
    // Near the top touchline the arrow points up from below, so it stays on the map.
    const flip = by < arrowRoomMetres ? ' scale(1 -1)' : '';
    carrier.setAttribute('transform', `translate(${bx} ${by})${flip}`);
  }
  render();
  return render;
}

/** The rival nearest the controlled player, whom the scene's runner faces.
 * @param {Match} match */
export function nearestRival({ players, controlledId }) {
  const player = players[controlledId];
  return players
    .filter((p) => p.team !== player.team)
    .reduce((a, b) =>
      Math.hypot(a.x - player.x, a.y - player.y) <= Math.hypot(b.x - player.x, b.y - player.y)
        ? a
        : b,
    );
}

/** @param {Match} match */
export function liveHud(match) {
  let player = match.players[match.controlledId];
  const rivalTag = element('rival-tag');
  const rivalNumber = element('rival-number');
  const rivalName = element('rival-name-tag');
  rivalTag.hidden = false;
  /** @type {Match['players'][number] | null} */
  let rival = null;
  const time = element('clock');
  const half = element('half');
  // Start from the match, not the static preview's 2nd-half 78:24 header.
  let seconds = -1;
  /** @type {string | null} */
  let period = null;
  let energy = player.energy;
  const outcome = element('outcome');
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
        player.name + ' #' + player.number + ' en la cancha',
      );
    }
    const nearest = nearestRival(match);
    if (nearest !== rival || rivalNumber.textContent !== String(nearest.number)) {
      rival = nearest;
      rivalNumber.textContent = String(rival.number);
      rivalName.textContent = rival.name;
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
      showScore(match.home, match.away);
      if (!action) outcome.textContent = '';
      else {
        const loose = action.outcome === 'Loose ball' || action.outcome === 'Punched';
        const recoveryId = loose ? owner : null;
        const actor = match.players[recoveryId ?? action.playerId];
        const team = actor.team === 'home' ? match.home : match.away;
        const moves = [action.technique, action.counter?.title].filter(Boolean).join(' vs ');
        const taker = match.players[match.controlledId];
        const side = taker.team === 'home' ? match.home : match.away;
        outcome.textContent =
          match.corner === 'kick'
            ? `Córner · ${side.name} #${taker.number}`
            : `${action.penalty ? `Tiro: ${aimNames[action.penalty.aim]}, arquero: ${aimNames[action.penalty.dive]} · ` : ''}${moves ? moves + ' · ' : ''}${action.critical ? 'Crítico · ' : ''}${recoveryId !== null ? 'Recuperada' : action.foul ? (match.penalty ? 'Penal' : 'Falta') : outcomeNames[action.outcome]} · ${team.name} #${actor.number}`;
      }
    }
    if (period !== match.half) {
      period = match.half;
      half.textContent = halfNames[period] ?? period;
      if (period === 'FT')
        outcome.textContent = `Final · ${match.home.name} ${match.home.score} – ${match.away.score} ${match.away.name}`;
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
  image.src = '.' + src;
  label.prepend(image);
}
