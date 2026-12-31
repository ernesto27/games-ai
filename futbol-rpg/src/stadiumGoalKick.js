import { stadiumGoalKickMs } from './director.js';
import { aerialRadius, drawBallCell, fit, screenX } from './stadiumPass.js';
import { segment } from './stadiumPunch.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' saque.js, in its 800 × 600 frame (see stadiumPass.js): the keeper
// drops the ball, volleys it out of the top of the frame, and the shot cuts to the sky.
// Six drawings from a 3 × 2 sheet, each starting this many ms into the scene.
const cell = { width: 418, height: 634, columns: 3 };
const starts = [0, 200, 350, 470, 555, 640];
// Where each drawing stands, so the planted boot does not slide.
const centres = [359, 385, 391, 374, 396, 360];
const contactMs = starts[3];
export const stadiumGoalKickContact = contactMs / stadiumGoalKickMs;
const skyMs = 850;
const groundY = 510;
const scale = 0.61;
// The game's wider frame starts at x = -249: the goal goes on past it.
const netStart = -255;

/** The goal behind him, seen from the front. @param {Context} ctx */
function goal(ctx) {
  /** @param {string} colour @param {number} width @param {() => void} path */
  function stroke(colour, width, path) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * fit;
    ctx.beginPath();
    path();
    ctx.stroke();
  }
  stroke('rgba(255,255,255,0.6)', 1.5, () => {
    for (let x = netStart; x <= 450; x += 15) {
      segment(ctx, x, 184, x, 389);
      segment(ctx, x, 184, x + 40, 135);
    }
    for (let y = 184; y < 390; y += 14) {
      segment(ctx, netStart, y, 450, y);
      segment(ctx, 450, y, 490, y + 8);
    }
  });
  stroke('#d1dfe6', 5, () => {
    segment(ctx, 450, 184, 490, 135);
    segment(ctx, 450, 184, 450, 389);
  });
  stroke('#ffffff', 12, () => {
    segment(ctx, netStart, 135, 496, 135);
    segment(ctx, 490, 135, 490, 397);
  });
  stroke('rgba(255,255,255,0.85)', 3, () => segment(ctx, netStart, 397, 1055, 397));
}

/** @param {Context} ctx @param {number} x @param {number} y @param {number} width
 * @param {number} height @param {number} alpha */
function shadow(ctx, x, y, width, height, alpha) {
  ctx.fillStyle = `rgba(23,41,23,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(screenX(x), y * fit, (width / 2) * fit, (height / 2) * fit, 0, 0, 2 * Math.PI);
  ctx.fill();
}

/** One of his standing drawings with the boots at the origin: 0 holds the ball, 1 has just
 * dropped it. The live view and the duels use them.
 * @param {Context} ctx @param {HTMLImageElement} sheet @param {0|1} index
 * @param {number} height Crown to boots, in the caller's units. */
export function drawKeeper(ctx, sheet, index, height) {
  // Both stand 586 px tall over a boot line at 621, with the body centred on 216.
  const size = height / 586;
  ctx.drawImage(
    sheet,
    index * cell.width,
    0,
    cell.width,
    cell.height,
    -216 * size,
    -621 * size,
    cell.width * size,
    cell.height * size,
  );
}

/** The keeper puts the ball back into play with a volley.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumGoalKick(ctx, kit, t) {
  const art = kit.goalKickAnimation;
  if (!art) return;
  const ms = t * stadiumGoalKickMs;
  const spin = Math.floor(ms / 70 + Math.max(0, ms - contactMs) / 32) % art.ballCells;
  if (ms >= skyMs) {
    const u = (ms - skyMs) / (stadiumGoalKickMs - skyMs);
    ctx.drawImage(
      art.stadium,
      screenX(400 - 90 * u - 1050),
      (740 - 787.5) * fit,
      2100 * fit,
      1575 * fit,
    );
    // test-animations' ball enters at x = -60, already inside the game's wider frame.
    const size = ((12 + 125 * u) / aerialRadius) * fit;
    const x = screenX(-280 + 1270 * u);
    drawBallCell(ctx, art.ball, art.ballSize, spin, x, (430 - 175 * u) * fit, size);
    return;
  }

  ctx.drawImage(art.stadium, screenX(400 - 900), (-60 - 675) * fit, 1800 * fit, 1350 * fit);
  goal(ctx);
  let index = 0;
  while (index + 1 < starts.length && starts[index + 1] <= ms) index++;
  // He leaves the ground on the follow-through.
  const leap = Math.min(1, Math.max(0, (ms - starts[4]) / 210));
  const lift = 41 * scale * leap * (2 - leap);
  const shade = 0.84 - 0.22 * leap;
  shadow(ctx, 398, groundY, 148 * shade, 22 * shade, 0.29 * (1 - 0.6 * leap));

  const drop = Math.min(1, Math.max(0, (ms - starts[1]) / (contactMs - starts[1])));
  const out = Math.max(0, ms - contactMs - 36);
  const ballX = 365 + 0.64 * out;
  if (index === 1 || index === 2)
    shadow(ctx, ballX, groundY - 5, 70 * 0.72, 18 * 0.72, 0.25 * (0.3 + 0.45 * drop));
  ctx.drawImage(
    art.src,
    (index % cell.columns) * cell.width,
    Math.floor(index / cell.columns) * cell.height,
    cell.width,
    cell.height,
    screenX(centres[index] - (cell.width * scale) / 2),
    (groundY + 15 * scale - lift - cell.height * scale) * fit,
    cell.width * scale * fit,
    cell.height * scale * fit,
  );
  // The first drawing already holds the ball between his gloves.
  if (index === 0) return;

  const squash = Math.max(0, 1 - Math.abs(ms - contactMs - 18) / 38);
  const radius = (43 + 7 * drop) * scale + 0.29 * out;
  const wide = 1 + 0.42 * squash;
  const flat = 1 - 0.32 * squash;
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    spin,
    screenX(ballX),
    (groundY - (297 - 154 * drop ** 2) * scale - 2.26 * out) * fit,
    (radius / aerialRadius) * fit * ((wide + flat) / 2),
    (wide - flat) / (wide + flat),
  );
}
