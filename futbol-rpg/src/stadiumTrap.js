import { feetY, runnerBackX } from './sideRun.js';
import { drawBallCell } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' "Recepción de pase", which has no background: six drawings on a
// 3 × 2 sheet and the ball on each, from the bottom centre of the cell in the sheet's pixels.
const columns = 3;
const cellWidth = 420;
const cellHeight = 672;
// The boots' row in each cell.
const soleY = 649;
const ballPath = [
  { x: -266, y: -473, angle: 0 },
  { x: -151, y: -380, angle: 32 },
  { x: -63, y: -366, angle: 70 },
  { x: -76, y: -250, angle: 96 },
  { x: -107, y: -135, angle: 124 },
  { x: -61, y: -53, angle: 138 },
  // On the last drawing it rolls on to where the live run pushes it.
  { x: 141, y: -62, angle: 300 },
];
const ballRadius = 38;
// The rolling ball's drawn radius inside its 144 px cell.
const cellBallRadius = 70;
// The runner of the live side-on view stands here at this height, so the cut to it is smooth.
const scale = 0.768;
const cellBottomY = feetY + (cellHeight - soleY) * scale;

/** He lifts a boot to a dropping pass, cushions it and sets it down. It paints no background:
 * the live stadium stays in view behind him.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumTrap(ctx, kit, t) {
  const art = kit.trapAnimation;
  if (!art) return;
  // Boca's drawings face left: only the positions are mirrored, never the drawing.
  const heading = art.facesLeft ? -1 : 1;
  const standX = 640 - heading * runnerBackX;
  const position = Math.min(t, 0.999) * (ballPath.length - 1);
  const cell = Math.floor(position);
  ctx.fillStyle = 'rgba(23,41,23,0.29)';
  ctx.beginPath();
  ctx.ellipse(standX, feetY, 100, 11, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.drawImage(
    art.src,
    (cell % columns) * cellWidth,
    Math.floor(cell / columns) * cellHeight,
    cellWidth,
    cellHeight,
    standX - (cellWidth * scale) / 2,
    cellBottomY - cellHeight * scale,
    cellWidth * scale,
    cellHeight * scale,
  );
  // The ball glides to its place on the next drawing.
  const from = ballPath[cell];
  const to = ballPath[cell + 1];
  const u = position - cell;
  const between = (/** @type {'x'|'y'|'angle'} */ key) => from[key] + (to[key] - from[key]) * u;
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    0,
    standX + heading * between('x') * scale,
    cellBottomY + between('y') * scale,
    (ballRadius * scale) / cellBallRadius,
    0,
    heading * between('angle'),
  );
}
