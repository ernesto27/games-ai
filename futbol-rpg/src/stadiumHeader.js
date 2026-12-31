import { stadiumHeaderMs } from './director.js';
import { drawCell, jumpStreaks } from './stadiumIntercept.js';
import { aerialRadius, drawBallCell, fit, screenX } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' cabezazo.js, in its 800 × 600 frame (see stadiumPass.js).
// Cut points at 60 fps: the leap, then four drawings of the header. Drawing 75 is the contact.
const cuts = [0, 45, 75, 86, 96, 120].map((n) => (n * 1000) / 60);
const contactMs = cuts[2];
export const stadiumHeaderContact = contactMs / stadiumHeaderMs;

/** One drawing of the 2 × 2 grid, with the bottom centre of its cell at (x, y).
 * @param {Context} ctx @param {HTMLImageElement} grid @param {number} cell
 * @param {number} x @param {number} y @param {number} scale @param {number} heading */
function drawGridCell(ctx, grid, cell, x, y, scale, heading) {
  const width = grid.naturalWidth / 2;
  const height = grid.naturalHeight / 2;
  ctx.drawImage(
    grid,
    (cell % 2) * width,
    Math.floor(cell / 2) * height,
    width,
    height,
    screenX(x, heading) - (width * scale * fit) / 2,
    y * fit - height * scale * fit,
    width * scale * fit,
    height * scale * fit,
  );
}

/** The ball drops onto the forehead, squashes against it and flies off toward the camera.
 * @param {Context} ctx @param {NonNullable<Kit['headerAnimation']>} art @param {number} ms
 * Milliseconds from the contact. @param {number} heading */
function drawBall(ctx, art, ms, heading) {
  const arrive = Math.max(0, -ms);
  const touch = Math.min(25, Math.max(0, ms));
  const leave = Math.max(0, ms - 25);
  const squash = ms >= 0 && ms < 40 ? 0.065 * Math.sin((Math.PI * ms) / 40) : 0;
  // The same perspective drives the ball's advance and its size as it nears the camera.
  const perspective = 1 / (1 - leave / 615);
  const radius = 52 * perspective;
  const x = 410 + 0.52 * arrive + 0.2 * touch - radius * squash + 0.62 * leave * perspective;
  const y = 134 - 0.6 * arrive + 0.16 * touch + 0.41 * leave * perspective;
  const spin = Math.floor(8 - arrive / 46 + leave / 34);
  // test-animations squashes the width and stretches the height; drawBallCell takes the mean
  // scale and a stretch that splits the difference.
  const wide = radius * (1 - squash);
  const tall = radius * (1 + squash * 0.5);
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    ((spin % art.ballCells) + art.ballCells) % art.ballCells,
    screenX(x, heading),
    y * fit,
    ((wide + tall) / 2 / aerialRadius) * fit,
    (wide - tall) / (wide + tall),
  );
}

/** An outfielder leaps and heads the ball he has just received in the area: the jump
 * against streaks, then four low-angle drawings in front of the stand.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumHeader(ctx, kit, t) {
  const art = kit.headerAnimation;
  const jump = kit.interceptAnimation;
  if (!art || !jump) return;
  // Boca's drawings face left: positions are mirrored, the drawings and the stand are not.
  const heading = art.facesLeft ? -1 : 1;
  const time = t * stadiumHeaderMs;
  let drawing = 0;
  while (drawing < cuts.length - 2 && cuts[drawing + 1] <= time) drawing++;
  const ms = time - cuts[drawing];
  const u = ms / (cuts[drawing + 1] - cuts[drawing]);

  if (drawing === 0) {
    jumpStreaks(ctx, ms, heading);
    drawCell(ctx, jump.src, 0, 345 + 25 * u, 837 - 136 * u, 0.98, heading);
    return;
  }

  // The low angle rises past the stand as the header goes up.
  const width = 2160 * fit;
  const height = 1620 * fit;
  const standY = (806 - (time - cuts[1]) * 0.11) * fit;
  ctx.drawImage(art.stadium, screenX(405) - width / 2, standY - height / 2, width, height);

  const cell = drawing - 1;
  if (drawing === 1) {
    const rise = Math.max(0, 1 - ms / 340) ** 2;
    drawGridCell(
      ctx,
      art.src,
      cell,
      148 - 78 * rise + 12 * u,
      648 + 210 * rise - 16 * u,
      1,
      heading,
    );
  } else if (drawing === 2)
    drawGridCell(ctx, art.src, cell, 122 + 37 * u, 614 + 30 * u, 1.14, heading);
  else if (drawing === 3)
    drawGridCell(ctx, art.src, cell, 130 + 94 * u, 645 + 28 * u, 1.13, heading);
  else drawGridCell(ctx, art.src, cell, 322 + 24 * u, 644 + 29 * u * u, 1.13, heading);

  if (time >= 925 && time < 1690) drawBall(ctx, art, time - contactMs, heading);
}
