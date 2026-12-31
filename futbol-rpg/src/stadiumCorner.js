import { stadiumCornerMs } from './director.js';
import { drawCell } from './stadiumIntercept.js';
import { aerialRadius, drawBallCell, fit, screenX } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' esquina.js, in its 800 × 600 frame (see stadiumPass.js): six
// drawings of the kick beside the flag, each starting this many ms into the scene, then the
// cross against the sky.
const starts = [0, 95, 205, 260, 305, 365];
const contactMs = starts[4];
export const stadiumCornerContact = contactMs / stadiumCornerMs;
const skyMs = 550;
const footX = 474;
const footY = 554;
// test-animations' stadium fills its 800 px frame. Enlarging it about the turf line keeps the
// horizon in place and fills the game's 1280 px frame, as in stadiumCelebration.js.
const standGrowth = 1.63;
const turfY = 501;

/** @param {Context} ctx @param {number} heading @param {string} colour
 * @param {...[number, number]} points */
function triangle(ctx, heading, colour, ...points) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(screenX(x, heading), y * fit);
  ctx.fill();
}

/** @param {Context} ctx @param {number} x On the canvas. @param {number} width
 * @param {number} height @param {number} alpha */
function shadow(ctx, x, width, height, alpha) {
  ctx.fillStyle = `rgba(23,41,23,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, footY * fit, (width / 2) * fit, (height / 2) * fit, 0, 0, 2 * Math.PI);
  ctx.fill();
}

/** The taker crosses from the flag. @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumCorner(ctx, kit, t) {
  const art = kit.cornerAnimation;
  if (!art) return;
  // Boca's drawings face left: only the positions are mirrored, never the drawing or the stand.
  const heading = art.facesLeft ? -1 : 1;
  const ms = t * stadiumCornerMs;
  const out = Math.max(0, ms - contactMs);
  const spin = Math.floor(out / 26) % art.ballCells;
  if (ms >= skyMs) {
    const u = (ms - skyMs) / (stadiumCornerMs - skyMs);
    const skyX = screenX(500 - 250 * u, heading) - 1300 * fit;
    ctx.drawImage(art.stadium, skyX, 0, 2600 * fit, 1950 * fit);
    const x = screenX(240 + 280 * u, heading);
    const y = (440 - 250 * u - 125 * Math.sin(Math.PI * u)) * fit;
    drawBallCell(ctx, art.ball, art.ballSize, spin, x, y, 0.12 * 18 ** u * fit);
    return;
  }

  const width = 800 * standGrowth;
  const height = 600 * standGrowth;
  const standY = turfY + standGrowth * (300 - turfY) - height / 2;
  ctx.drawImage(art.stadium, screenX(400 - width / 2), standY * fit, width * fit, height * fit);
  // The goal line runs on to the edge of the wider frame; the touchline comes at the camera.
  const chalk = 'rgba(255,255,255,0.92)';
  triangle(ctx, heading, chalk, [202, 529], [1060, 587.8], [1060, 602.2]);
  triangle(ctx, heading, chalk, [202, 529], [67, 600], [85, 600]);
  triangle(ctx, heading, chalk, [198, 532], [206, 532], [202, 134]);
  triangle(ctx, heading, '#e52538', [200, 134], [200, 201], [104, 164]);

  const u = out / (skyMs - contactMs);
  const ballX = screenX(433 + 371 * u, heading);
  shadow(ctx, screenX(footX, heading), 148, 22, 0.29);
  shadow(ctx, ballX, 70, 18, 0.25 * Math.max(0, 1 - out / 90));
  let cell = 0;
  while (cell + 1 < starts.length && starts[cell + 1] <= ms) cell++;
  // Keep the standing boot in place and both takers equally tall.
  const scale = 500 / art.height;
  const x = footX + heading * (art.src.naturalHeight / 2 - art.bootX[cell]) * scale;
  drawCell(ctx, art.src, cell, x, footY + 22 * scale, scale, heading);
  const y = (510 - 775 * u + 65 * u * u) * fit;
  const size = ((44 + 145 * u ** 2) / aerialRadius) * fit;
  drawBallCell(ctx, art.ball, art.ballSize, spin, ballX, y, size);
}
