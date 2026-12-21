import { stadiumSlideMs } from './director.js';
import { fit, screenX } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' barridaEstadio.js, from 37:54.30 in the reference, in its
// 800 × 600 frame (see stadiumPass.js). Each row of the sheet has its own resolution to keep
// the boot's detail: three close-ups of the run, four jump drawings and the long slide. The
// sheet is 1728 × 1860, which appearances.js checks on loading.
const cells = [
  ...[0, 1, 2].map((i) => ({ x: i * 576, y: 0, width: 576, height: 576 })),
  ...[0, 1, 2, 3].map((i) => ({ x: i * 432, y: 576, width: 432, height: 420 })),
  { x: 0, y: 996, width: 1728, height: 864 },
];
// The close-up run alternates its three drawings, 125 ms each.
const run = [0, 2, 1, 2, 0, 2, 1, 2];
const runCellMs = 125;
const runMs = run.length * runCellMs;
// The jump in the wide shot: how long each drawing holds and where the bottom centre of its
// cell stands. The last entry is where the fourth drawing ends up.
const jump = [
  { ms: 155, x: 181, y: 543 },
  { ms: 165, x: 223, y: 543 },
  { ms: 120, x: 290, y: 522 },
  { ms: 110, x: 348, y: 493 },
  { ms: 0, x: 413, y: 523 },
];
const jumpMs = jump.reduce((sum, { ms }) => sum + ms, 0);
const slideMs = stadiumSlideMs - runMs - jumpMs;
// test-animations' stadium fills its 800 × 600 frame. Enlarging it about the turf line keeps
// the horizon in place and fills the game's 1280 px frame, as in stadiumShot.js.
const standGrowth = 1.63;
const turfY = 501;

/** Speed streaks over a gradient: diagonal across the sky while he runs, flat along the turf
 * while he slides. test-animations spreads them over 1350 px; 1850 covers the wider frame.
 * Facing left, the streaks run the other way; the gradient stays put.
 * @param {Context} ctx @param {number} ms @param {boolean} grass @param {number} heading */
function speedStreaks(ctx, ms, grass, heading) {
  const fill = ctx.createLinearGradient(0, 0, 0, 592);
  fill.addColorStop(0, grass ? '#256726' : '#398aca');
  fill.addColorStop(1, grass ? '#75ae22' : '#c8eac6');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 1280, 592);
  const slope = grass ? 0 : 0.56;
  for (let i = 0; i < 132; i++) {
    const x = ((i * 137 + ms * (0.8 + (i % 7) * 0.21)) % 1850) - 750;
    const length = 70 + ((i * 113) % 420);
    const y = ((i * 79) % (grass ? 600 : 1080)) + (x - 800) * slope;
    const start = 800 - x;
    const alpha = 0.06 + (i % 5) * 0.022;
    ctx.strokeStyle = i % 2 ? `rgba(255,255,255,${alpha})` : `rgba(8,43,67,${alpha})`;
    ctx.lineWidth = (1 + (i % 9)) * fit;
    ctx.beginPath();
    ctx.moveTo(screenX(start, heading), y * fit);
    ctx.lineTo(screenX(start - length, heading), (y + length * slope) * fit);
    ctx.stroke();
  }
}

/** One drawing with the bottom centre of its cell at (x, y) in the 800 × 600 frame.
 * @param {Context} ctx @param {HTMLImageElement} sheet @param {number} index
 * @param {number} x @param {number} y @param {number} scale @param {number} heading */
function drawCell(ctx, sheet, index, x, y, scale, heading) {
  const cell = cells[index];
  const width = cell.width * scale * fit;
  const height = cell.height * scale * fit;
  ctx.drawImage(
    sheet,
    cell.x,
    cell.y,
    cell.width,
    cell.height,
    screenX(x, heading) - width / 2,
    y * fit - height,
    width,
    height,
  );
}

/** A defender's run, jump and slide before a rival's duels.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumSlide(ctx, kit, t) {
  const art = kit.slideAnimation;
  if (!art) return;
  const heading = art.facesLeft ? -1 : 1;
  const ms = t * stadiumSlideMs;
  if (ms < runMs) {
    // A bobbing close-up, the camera running alongside him.
    speedStreaks(ctx, ms, false, heading);
    const phase = (ms * Math.PI) / 250;
    const x = 325 + 10 * Math.sin(phase);
    const y = 724 - 10 * Math.cos(2 * phase);
    drawCell(ctx, art.src, run[Math.floor(ms / runCellMs)], x, y, 1.2, heading);
    return;
  }
  if (ms < runMs + jumpMs) {
    const width = 800 * standGrowth * fit;
    const height = 600 * standGrowth * fit;
    const standY = (turfY + standGrowth * (300 - turfY)) * fit;
    ctx.drawImage(art.stadium, screenX(400) - width / 2, standY - height / 2, width, height);
    let index = 0;
    let start = runMs;
    while (index < jump.length - 2 && ms >= start + jump[index].ms) start += jump[index++].ms;
    const from = jump[index];
    const to = jump[index + 1];
    const u = (ms - start) / from.ms;
    const x = from.x + (to.x - from.x) * u;
    const y = from.y + (to.y - from.y) * u;
    // The shadow stays on the turf and fades as he leaves the ground.
    ctx.fillStyle = `rgba(23,41,23,${0.29 * (index < 2 ? 0.85 : 0.45)})`;
    ctx.beginPath();
    ctx.ellipse(
      screenX(x, heading),
      534 * fit,
      74 * (1 + index * 0.14) * fit,
      7.7 * fit,
      0,
      0,
      2 * Math.PI,
    );
    ctx.fill();
    drawCell(ctx, art.src, 3 + index, x, y, 0.94, heading);
    return;
  }
  // The slide starts on the studs and brakes as it reaches his gaze.
  const slid = ms - runMs - jumpMs;
  const u = Math.min(1, slid / slideMs);
  const advance = u < 0.8 ? u : 0.9 - 2.5 * (1 - u) ** 2;
  speedStreaks(ctx, slid, true, heading);
  drawCell(ctx, art.src, 7, -103 + 864 * advance, 584 + 66 * advance, 0.82, heading);
}
