import { stadiumCatchMs } from './director.js';
import { drawCell } from './stadiumIntercept.js';
import { aerialRadius, drawBallCell, fit, screenX } from './stadiumPass.js';
import { drawPunchDive, impactLines, segment } from './stadiumPunch.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' catch.js, in its 800 × 600 frame (see stadiumPass.js): he
// stretches for the ball with open gloves, then holds it against the net.
const holdMs = 450;
const scale = 0.83;
const footX = 364;
const footY = 745;
// The second 887 px drawing already holds the ball, centred on (740, 195).
const ballX = footX + (740 - 443.5) * scale;
const ballY = footY + (195 - 887) * scale;

/** The dive of his punch, flying in from the left. @param {Context} ctx @param {Kit} kit
 * @param {number} t */
export function drawCatchDive(ctx, kit, t) {
  ctx.save();
  ctx.translate(1280, 0);
  ctx.scale(-1, 1);
  drawPunchDive(ctx, kit, t);
  ctx.restore();
}

/** The net seen from the front, across the game's wider frame. @param {Context} ctx */
export function frontNet(ctx) {
  ctx.fillStyle = 'rgba(228,241,255,0.42)';
  ctx.fillRect(0, 0, 1280, 592);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2 * fit;
  ctx.beginPath();
  for (let x = -252; x <= 1049; x += 36) {
    segment(ctx, x, 0, x, 600);
    for (let y = 0; y < 600; y += 32) {
      segment(ctx, x, y, x + 18, y + 4);
      segment(ctx, x + 18, y + 4, x + 36, y);
    }
  }
  ctx.stroke();
}

/** He catches the shot with both hands.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumCatch(ctx, kit, t) {
  const art = kit.catchAnimation;
  if (!art) return;
  const ms = t * stadiumCatchMs;
  ctx.drawImage(art.stadium, screenX(400 - 1200), -1020 * fit, 2400 * fit, 1800 * fit);
  frontNet(ctx);

  const held = ms - holdMs;
  const away = Math.max(0, -held / holdMs);
  // The gloves give a little as the ball arrives.
  const give = held > 0 ? Math.sin(Math.PI * Math.min(1, held / 200)) : 0;
  const x = footX - 295 * away + 10 * give;
  const y = footY + 215 * away - 6 * give;
  if (held >= 0) impactLines(ctx, ballX, ballY);
  drawCell(ctx, art.src, held >= 0 ? 1 : 0, x, y, scale);
  if (held >= 0) return;
  // The ball comes from beside the camera, shrinking. test-animations starts it 820 px away;
  // the wider frame needs 1010 for it to enter from outside.
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    Math.floor(ms / 30) % art.ballCells,
    screenX(ballX - 1010 * away),
    (ballY + 300 * away) * fit,
    ((94 + 85 * away) / aerialRadius) * fit * (1 + 0.125 * away),
    (-0.125 * away) / (1 + 0.125 * away),
    -32 * away,
  );
}
