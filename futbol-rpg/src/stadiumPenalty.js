import { netHitMs, penaltyFlightMs, penaltyHeldMs } from './director.js';
import { drawStruckNet } from './stadiumConceded.js';
import { aerialRadius, drawBallCell, smoothstep } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' esperaPenal and penalArquero, seen from the penalty spot in its 800 × 600 frame.
// The whole goal is enlarged and kept above the row of choices at the bottom of the screen.
const zoom = 1.2;
const barY = 110;
const barScreenY = 95;
const lineY = 360;
const waitingY = 373;
// He holds his ground, then leaps while the ball is on its way.
const leapMs = 400;
const leapingMs = 420;
// Where each dive ends, and the middle of its gloves.
const dives = {
  Left: { x: 238, y: 334, gloves: { x: 176, y: 160 } },
  Center: { x: 400, y: 356, gloves: { x: 400, y: 166 } },
  Right: { x: 562, y: 334, gloves: { x: 629, y: 160 } },
};
// A keeper with no drawing for the center stops it against his body.
const standingGloves = { x: 400, y: 262 };
// Where a goal crosses the line: into the side he left open, or past the tips of his gloves.
const open = { Left: { x: 65, y: 145 }, Center: { x: 400, y: 215 }, Right: { x: 735, y: 145 } };
const beaten = { ...open, Center: { x: 400, y: 130 } };

const toX = (/** @type {number} */ x) => 640 + (x - 400) * zoom;
const toY = (/** @type {number} */ y) => barScreenY + (y - barY) * zoom;

/** @param {Context} ctx @param {string} colour @param {number} width
 * @param {...[number, number, number, number]} lines */
function strokes(ctx, colour, width, ...lines) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width * zoom;
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of lines) {
    ctx.moveTo(toX(x1), toY(y1));
    ctx.lineTo(toX(x2), toY(y2));
  }
  ctx.stroke();
}

/** @param {Context} ctx @param {HTMLImageElement} stadium */
function goalFromTheSpot(ctx, stadium) {
  ctx.drawImage(stadium, toX(-800), toY(-1160), 2400 * zoom, 1800 * zoom);

  ctx.fillStyle = 'rgba(228,241,255,0.24)';
  ctx.fillRect(toX(50), toY(140), 700 * zoom, 200 * zoom);
  /** @type {[number, number, number, number][]} */
  const net = [];
  for (let i = 0; i <= 50; i++) {
    const x = 50 + i * 14;
    net.push([20 + i * 15.2, barY, x, 140], [x, 140, x, 340]);
  }
  for (let y = 140; y <= 340; y += 10) {
    const edge = barY + (y - 140) * 1.25;
    net.push([20, edge, 50, y], [50, y, 750, y], [750, y, 780, edge]);
  }
  strokes(ctx, 'rgba(255,255,255,0.64)', 1.5, ...net);
  strokes(ctx, 'rgba(255,255,255,0.85)', 3, [-200, lineY, 1000, lineY]);
  // A shaded frame with a lit face.
  for (const [width, colour] of /** @type {const} */ ([
    [15, '#b6cddd'],
    [10, '#ffffff'],
  ]))
    strokes(
      ctx,
      colour,
      width,
      [20, lineY, 20, barY],
      [14, barY, 786, barY],
      [780, barY, 780, lineY],
    );
}

/** One drawing of the keeper over his shadow on the line.
 * @param {Context} ctx @param {HTMLImageElement} src @param {number} scale
 * @param {number} x Its centre. @param {number} y Its bottom edge. @param {number} shadow Width. */
function keeper(ctx, src, scale, x, y, shadow) {
  ctx.fillStyle = 'rgba(23,41,23,0.29)';
  ctx.beginPath();
  ctx.ellipse(toX(x), toY(365), shadow * zoom, 6 * zoom, 0, 0, 2 * Math.PI);
  ctx.fill();
  const width = src.naturalWidth * scale * zoom;
  const height = src.naturalHeight * scale * zoom;
  ctx.drawImage(src, toX(x) - width / 2, toY(y) - height, width, height);
}

/** @param {Context} ctx @param {HTMLImageElement} src */
const waitingKeeper = (ctx, src) => keeper(ctx, src, 0.23, 400, waitingY, 85);

/** The keeper waits on his line for a penalty.
 * @param {Context} ctx @param {Kit} kit */
export function drawStadiumPenalty(ctx, kit) {
  const art = kit.penaltyAnimation;
  if (!art) return;
  goalFromTheSpot(ctx, art.stadium);
  waitingKeeper(ctx, art.src);
}

/** The ball flies in from the spot while he dives, seen by the kicker. He holds a stopped one.
 * @param {Context} ctx @param {Kit} kit
 * @param {NonNullable<import('./actions.js').ActionResult['penalty']>} penalty
 * @param {string|undefined} outcome @param {number} t */
export function drawPenaltyDive(ctx, kit, { aim, dive }, outcome, t) {
  const art = kit.penaltyAnimation;
  if (!art) return;
  const saved = outcome === 'Saved';
  const ms = t * (penaltyFlightMs + (saved ? penaltyHeldMs : 0));
  goalFromTheSpot(ctx, art.stadium);

  const leap = smoothstep((ms - leapMs) / leapingMs);
  const drawing = art.dives[dive];
  const end = dives[dive];
  const gloves = drawing ? end.gloves : standingGloves;
  if (ms < leapMs || !drawing) waitingKeeper(ctx, art.src);
  else {
    const x = 400 + (end.x - 400) * leap;
    keeper(ctx, drawing, 0.25, x, waitingY + (end.y - waitingY) * leap, 64);
  }

  // It crosses the foreground and shrinks as it leaves the camera.
  const u = Math.min(1, ms / penaltyFlightMs);
  const target = saved ? gloves : dive === aim ? beaten[aim] : open[aim];
  const radius = 15 + 174 * (1 - u);
  const wide = 1.32 - 0.32 * u;
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    Math.floor(Math.min(ms, penaltyFlightMs) / 32) % art.ballCells,
    toX(400 + (target.x - 400) * u),
    toY(650 + (target.y - 650) * u - 44 * Math.sin(Math.PI * u)),
    ((radius * (wide + 1)) / 2 / aerialRadius) * zoom,
    (wide - 1) / (wide + 1),
    22 * Math.sign(target.x - 400),
  );
}

/** It goes in: the net from behind, struck from the side he shot to.
 * @param {Context} ctx @param {Kit} kit @param {import('./penalties.js').Aim} aim
 * @param {number} t */
export function drawPenaltyNet(ctx, kit, aim, t) {
  const art = kit.penaltyAnimation;
  if (art) drawStruckNet(ctx, art, t * netHitMs, aim === 'Left' ? -1 : 1);
}
