import { clock, energyLevel } from './match.js';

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

// Starting formation in metres on a 105 × 68 pitch.
const formation = [
  [5, 34],
  [21, 9],
  [19, 25],
  [19, 43],
  [21, 59],
  [35, 16],
  [37, 34],
  [35, 52],
  [48, 8],
  [52.5, 34],
  [48, 60],
];
const opposition = [
  [100, 34],
  [84, 9],
  [86, 25],
  [86, 43],
  [84, 59],
  [70, 16],
  [68, 34],
  [70, 52],
  [57, 8],
  [62, 37],
  [57, 60],
];
const controlledIndex = 9;
const [x, y] = formation[controlledIndex];
export const kickoff = { x, y };

export function drawFormation() {
  const group = element('players');
  for (const [i, [x, y]] of [...formation, ...opposition].entries()) {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('cx', String(x));
    dot.setAttribute('cy', String(y));
    dot.setAttribute('r', i === controlledIndex ? '2.6' : '2');
    dot.setAttribute(
      'fill',
      i === controlledIndex ? '#ffbb28' : i < formation.length ? '#fff6de' : '#ac70ff',
    );
    if (i === controlledIndex) dot.id = 'controlled';
    group.append(dot);
  }
  // Keep the controlled marker visible when it crosses another player.
  group.append(element('controlled'));
}

/** @param {{x:number,y:number}} position */
export function renderMapPosition({ x, y }) {
  const player = element('controlled');
  const ball = element('map-ball');
  player.setAttribute('cx', String(x));
  player.setAttribute('cy', String(y));
  ball.setAttribute('cx', String(x + (x > 102.5 ? -2.5 : 2.5)));
  ball.setAttribute('cy', String(y + (y > 66 ? -2 : 2)));
}
