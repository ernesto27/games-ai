import { stadiumPunchDiveMs, stadiumPunchMs } from './director.js';
import { drawCell } from './stadiumIntercept.js';
import { aerialRadius, drawBallCell, fit, screenX } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' puno.js, in its 800 × 600 frame (see stadiumPass.js). The game's
// wider frame starts at x = -249.
const left = -249;
// After the dive: the climb to the crossbar, the punch, then a cut to the ball in the sky.
const contactMs = 550;
const skyMs = 1000;
const scale = 0.72;
const footX = 480;
const footY = 666;
// The knuckles sit at (151, 18) in the third 724 px drawing.
const fistX = footX + (151 - 362) * scale;
const fistY = footY + (18 - 724) * scale;

/** Add a line between two points of the 800 × 600 frame to the path. @param {Context} ctx
 * @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2 */
export function segment(ctx, x1, y1, x2, y2) {
  ctx.moveTo(screenX(x1), y1 * fit);
  ctx.lineTo(screenX(x2), y2 * fit);
}

/** Dark lines bursting from where the gloves meet the ball.
 * @param {Context} ctx @param {number} x @param {number} y In the 800 × 600 frame. */
export function impactLines(ctx, x, y) {
  ctx.strokeStyle = 'rgba(16,32,57,0.7)';
  for (let i = 0; i < 28; i++) {
    const dx = Math.cos((i * Math.PI) / 14);
    const dy = Math.sin((i * Math.PI) / 14);
    const near = 145 + ((i * 71) % 230);
    ctx.lineWidth = (1 + (i % 3)) * fit;
    ctx.beginPath();
    segment(ctx, x + dx * near, y + dy * near, x + dx * 900, y + dy * 900);
    ctx.stroke();
  }
}

/** The keeper flies in from the right over speed lines. The ball stays out of the shot, so it
 * opens every punch without giving away how it ends. Mirrored, it opens every catch.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawPunchDive(ctx, kit, t) {
  const art = kit.punchAnimation;
  if (!art) return;
  const ms = t * stadiumPunchDiveMs;
  const sky = ctx.createLinearGradient(0, 0, 1280, 592);
  sky.addColorStop(0, '#388fc5');
  sky.addColorStop(0.5, '#94d5ca');
  sky.addColorStop(1, '#36b599');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 592);
  for (let i = 0; i < 192; i++) {
    const y = (i * 83) % 600;
    const x = ((i * 137 + ms * (1 + (i % 4) * 0.4)) % 1850) + left - 540;
    ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.15)' : 'rgba(18,57,99,0.15)';
    ctx.lineWidth = (1 + (i % 9)) * fit;
    ctx.beginPath();
    segment(ctx, x, y, x + 300 + (i % 7) * 40, y - 12);
    ctx.stroke();
  }
  // He stops with the drawing's cut-off right edge just outside the frame.
  const entry = Math.max(0, 1 - ms / 820) ** 1.4;
  drawCell(ctx, art.src, 0, 372 + 1358 * entry, 1080 + 35 * entry, 1.95);
}

/** The side of the net, closing on the far post. @param {Context} ctx */
function sideNet(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2 * fit;
  ctx.beginPath();
  // test-animations draws the 17 cords that converge on the post. Past them, the wider frame
  // needs cords that keep their distance, or they would merge into a white band.
  for (let i = 0; i <= 32; i++) {
    const foot = i <= 16 ? 400 - 8 * i : 272 - 32 * (i - 16);
    segment(ctx, 250 - 32 * i, 0, foot, 450);
    segment(ctx, foot, 450, foot, 610);
  }
  for (let y = 0; y <= 600; y += 18) segment(ctx, left, y, Math.min(400, 250 + y / 3), y);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14 * fit;
  ctx.beginPath();
  segment(ctx, 250, 0, 400, 450);
  segment(ctx, 400, 448, 400, 610);
  ctx.stroke();
}

/** He climbs to the crossbar and punches the ball away into the sky.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumPunch(ctx, kit, t) {
  const art = kit.punchAnimation;
  if (!art) return;
  const ms = t * stadiumPunchMs;
  const cell = Math.floor(ms / 32) % art.ballCells;
  const inSky = ms >= skyMs;
  ctx.drawImage(
    art.stadium,
    screenX(400 - 1080),
    ((inSky ? 810 : 725) - 810) * fit,
    2160 * fit,
    1620 * fit,
  );
  if (inSky) {
    const u = (ms - skyMs) / (stadiumPunchMs - skyMs);
    const x = screenX(930 - 715 * u);
    const y = (610 - 660 * u + 160 * u * u) * fit;
    const size = ((110 - 65 * u) / aerialRadius) * fit;
    drawBallCell(ctx, art.ball, art.ballSize, cell, x, y, size);
    return;
  }

  sideNet(ctx);
  const delta = ms - contactMs;
  const hit = delta >= 0;
  if (hit) impactLines(ctx, fistX, fistY);
  const climb = Math.max(0, -delta / contactMs);
  drawCell(ctx, art.src, hit ? 2 : 1, footX + 45 * climb, footY + 250 * climb ** 2, scale);

  // The ball drops in from the right, flattens on the knuckles for a moment and flies off.
  const incoming = Math.max(0, -delta);
  const outgoing = Math.max(0, delta - 55);
  const squash = hit ? Math.max(0, 1 - delta / 75) : 0;
  const radius = 54 + 0.07 * incoming;
  const wide = 1 + 0.23 * squash;
  const flat = 1 - 0.4 * squash;
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    cell,
    screenX(fistX + 1.32 * incoming + 1.1 * outgoing),
    (fistY - radius * flat + 6 - 0.31 * incoming - 2.4 * outgoing) * fit,
    (radius / aerialRadius) * fit * ((wide + flat) / 2),
    (wide - flat) / (wide + flat),
    -18 * squash,
  );
}
