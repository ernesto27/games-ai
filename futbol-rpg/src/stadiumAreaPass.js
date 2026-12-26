import { stadiumAreaPassMs } from './director.js';
import { aerialRadius, drawBallCell, fit, screenX } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' actualizarAreaPase, in its 800 × 600 frame (see stadiumPass.js):
// the receiver holds one pose with his boot planted while the pass drops across the stand.
const turfY = 326;
// Its stadium fills 800 px. Enlarging it about the turf line keeps the horizon in place and
// fills the game's 1280 px frame, as in stadiumCorner.js.
const standGrowth = 1.63;
// Stands him beside the tactical map and the menu, which would cover him in the middle.
const asideX = 330;
const crossingMs = 740;

/** The receiver waits in the area as the ball arrives. @param {Context} ctx @param {Kit} kit
 * @param {number} t */
export function drawStadiumAreaPass(ctx, kit, t) {
  const art = kit.areaPassAnimation;
  if (!art) return;
  // Boca's drawing faces left: only the positions are mirrored, never the drawing or the stand.
  const heading = art.facesLeft ? -1 : 1;
  const ms = t * stadiumAreaPassMs;
  const width = 800 * standGrowth * fit;
  const height = 600 * standGrowth * fit;
  const standY = (turfY + standGrowth * (126 - turfY)) * fit;
  ctx.drawImage(art.stadium, 640 - width / 2, standY - height / 2, width, height);
  const turf = ctx.createLinearGradient(0, turfY * fit, 0, 600 * fit);
  turf.addColorStop(0, '#56871e');
  turf.addColorStop(1, '#77af35');
  ctx.fillStyle = turf;
  ctx.fillRect(0, turfY * fit, 1280, (600 - turfY) * fit);

  ctx.fillStyle = 'rgba(23,41,23,0.29)';
  ctx.beginPath();
  ctx.ellipse(screenX(337 - asideX, heading), 450 * fit, 36 * fit, 5.5 * fit, 0, 0, 2 * Math.PI);
  ctx.fill();
  const drawnWidth = art.src.naturalWidth * 0.59 * fit;
  const drawnHeight = art.src.naturalHeight * 0.59 * fit;
  const x = screenX(367 - asideX, heading) - drawnWidth / 2;
  ctx.drawImage(art.src, x, 465 * fit - drawnHeight, drawnWidth, drawnHeight);

  // The ball keeps falling until the cut, instead of stopping in the air.
  const u = ms / crossingMs;
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    Math.floor(ms / 55) % art.ballCells,
    screenX(325 + 245 * u - asideX, heading),
    (-42 + 55 * u + 50 * u * u) * fit,
    (31 / aerialRadius) * fit,
  );
}
