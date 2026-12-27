import { stadiumInterceptMs, stadiumMissMs } from './director.js';
import { aerialRadius, drawBallCell, fit, screenX } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' intercepcion.js, in its 800 × 600 frame (see stadiumPass.js).
// At 60 fps the cut to the low angle comes on frame 34 and the boot meets the ball 15 frames on.
const cutMs = (34 * 1000) / 60;
const contactMs = (15 * 1000) / 60;
// Where the bottom centre of the stretching drawing settles in the low angle.
const stretchX = 347;
const stretchY = 682;
// test-animations' stadium only spans its 800 px frame on the right. Moved this far left it
// also fills the game's 1280 px frame, at its own size, through the pan either way.
const standShift = 240;

/** @type {HTMLCanvasElement|undefined} */
let corners;
/** A 2 × 2 canvas of the jump's corner colours: drawn stretched, the browser's smoothing
 * blends them like test-animations' four-corner gradient. */
function cornerGradient() {
  if (corners) return corners;
  corners = document.createElement('canvas');
  corners.width = 2;
  corners.height = 2;
  const ctx = corners.getContext('2d');
  if (!ctx) throw new Error('Missing gradient canvas context');
  for (const [x, y, colour] of /** @type {const} */ ([
    [0, 0, '#288ccc'],
    [1, 0, '#cbe1d2'],
    [0, 1, '#98cce4'],
    [1, 1, '#41b98f'],
  ])) {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, 1, 1);
  }
  return corners;
}

/** Streaks falling past the leap. test-animations spreads them over 1120 px; 1450 covers the
 * wider frame. Facing left, the streaks lean the other way; the gradient stays put.
 * @param {Context} ctx @param {number} ms @param {number} [heading] */
export function jumpStreaks(ctx, ms, heading = 1) {
  // Texel centres land on the 800 × 600 frame's corners.
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(cornerGradient(), screenX(-400), -300 * fit, 1600 * fit, 1200 * fit);
  ctx.restore();
  for (let i = 0; i < 124; i++) {
    const y = ((i * 59 + ms * (1 + (i % 5) * 0.3)) % 1150) - 550;
    const x = ((i * 137) % 1450) - 245 - y * 0.33;
    const length = 190 + ((i * 83) % 355);
    const alpha = 0.06 + (i % 4) * 0.035;
    ctx.strokeStyle = i % 3 ? `rgba(255,255,255,${alpha})` : `rgba(23,86,132,${alpha})`;
    ctx.lineWidth = (2 + (i % 12)) * fit;
    ctx.beginPath();
    ctx.moveTo(screenX(x, heading), y * fit);
    ctx.lineTo(screenX(x - length * 0.33, heading), (y + length) * fit);
    ctx.stroke();
  }
}

/** One square drawing with the bottom centre of its cell at (x, y) in the 800 × 600 frame.
 * @param {Context} ctx @param {HTMLImageElement} strip @param {number} cell
 * @param {number} x @param {number} y @param {number} scale @param {number} [heading] */
export function drawCell(ctx, strip, cell, x, y, scale, heading = 1) {
  const size = strip.naturalHeight;
  const drawn = size * scale * fit;
  ctx.drawImage(
    strip,
    cell * size,
    0,
    size,
    size,
    screenX(x, heading) - drawn / 2,
    y * fit - drawn,
    drawn,
    drawn,
  );
}

/** He hangs in the air at full stretch while the ball goes under his raised leg and behind the
 * other one. The camera stands further back than for a clean interception, to show the gap.
 * @param {Context} ctx @param {NonNullable<Kit['interceptAnimation']>} art
 * @param {number} low Milliseconds since the cut. @param {number} heading */
function drawMiss(ctx, art, low, heading) {
  const u = low / (stadiumMissMs - cutMs);
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    Math.floor(low / 26) % art.ballCells,
    screenX(1080 - 1400 * u, heading),
    (455 + 70 * u) * fit,
    (36 / aerialRadius) * fit,
  );
  // Rising into the leap, then starting to fall.
  const y = 562 + 46 * (2 * u - 0.9) ** 2;
  drawCell(ctx, art.src, 1, 385 + 30 * u, y, 480 / 704, heading);
}

/** An outfielder leaps and stretches a boot into a rival's pass.
 * @param {Context} ctx @param {Kit} kit @param {number} t
 * @param {boolean} [missed] The ball slips under him instead. */
export function drawStadiumIntercept(ctx, kit, t, missed = false) {
  const art = kit.interceptAnimation;
  if (!art) return;
  const heading = art.facesLeft ? -1 : 1;
  const ms = t * (missed ? stadiumMissMs : stadiumInterceptMs);
  if (ms < cutMs) {
    const u = ms / cutMs;
    jumpStreaks(ctx, ms, heading);
    drawCell(ctx, art.src, 0, 350 + 18 * u, 816 - 112 * u, 0.98, heading);
    return;
  }

  // Low angle: the camera follows him as he reaches the pass.
  const low = ms - cutMs;
  const width = 1520 * fit;
  const height = 1140 * fit;
  // The stand stays where it is, drawn the right way round; only its pan follows the heading.
  const standX = screenX(700 - standShift) - 0.08 * low * heading * fit;
  const standY = (545 - 0.07 * low) * fit;
  ctx.drawImage(art.stadium, standX - width / 2, standY - height / 2, width, height);
  if (missed) return drawMiss(ctx, art, low, heading);
  const reach = Math.min(low / contactMs, 1);
  const after = Math.max(0, low - contactMs);
  const x = stretchX - 226 * (1 - reach) + 18 * (1 - Math.exp(-after / 80));
  const y = stretchY - 57 * (1 - reach) + 0.00042 * after ** 2;
  drawCell(ctx, art.src, 1, x, y, 610 / 704, heading);

  // The boot's outer edge sits at (+242, −301) from the drawing's anchor. The ball squashes
  // against it, then flies off up and to the right.
  const delta = low - contactMs;
  const squash = Math.max(0, 1 - Math.abs(delta - 8) / 36);
  const ballX = stretchX + 242 + 39 + Math.max(-delta, delta - 12, 0) * 1.56;
  const ballY = stretchY - 301 - delta * 0.99;
  // test-animations widens the ball by 26% and flattens it by 29%; drawBallCell takes a
  // mean scale and a stretch that splits the difference.
  const wide = 1 + 0.26 * squash;
  const flat = 1 - 0.29 * squash;
  const scale = (47 / aerialRadius) * fit * ((wide + flat) / 2);
  const stretch = (wide - flat) / (wide + flat);
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    Math.floor(low / 26) % art.ballCells,
    screenX(ballX, heading),
    ballY * fit,
    scale,
    stretch,
    26 * squash * heading,
  );
}
