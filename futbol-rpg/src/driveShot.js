import { aerialRadius, drawBallCell, fit, screenX, smoothstep } from './stadiumPass.js';
import { driveShotMs } from './director.js';
import { driveShot } from './techniques.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' driveShot.js, in its 800 × 600 frame (see stadiumPass.js). The
// game's wider frame shows it from x = -249 to x = 1049.
const left = -249;
const right = 1049;
// When each part starts: his face, the wind-up, a white and a black flash, the boot on the ball,
// the shot leaving with the camera pulling back, and the ball climbing away.
const windUpMs = 1950;
const swingMs = 3510;
const whiteMs = 3700;
const blackMs = 3750;
const bootMs = 3800;
const releaseMs = 4300;
const flightMs = 5900;
// When each volley drawing starts. The first four wind up and swing; the rest follow through.
const starts = [windUpMs, swingMs, 3590, 3650, releaseMs, 4430, 4620, 4900];

/** @param {number} x */
const clamp = (x) => Math.max(0, Math.min(1, x));

/** Blue speed lines over the whole frame, steeper while the ball climbs.
 * @param {Context} ctx @param {number} ms @param {boolean} climbing */
function speedLines(ctx, ms, climbing) {
  const blue = ctx.createLinearGradient(0, 0, 1280, 592);
  blue.addColorStop(0, '#020f51');
  blue.addColorStop(0.5, '#0749c5');
  blue.addColorStop(1, '#001560');
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, 1280, 592);
  const slope = climbing ? 1.15 : 0.26;
  for (let i = 0; i < 190; i++) {
    const y = ((i * 131 + ms * (0.5 + (i % 5) * 0.27)) % 1200) - 600;
    const x = ((i * 379) % 2100) - 350 - slope * y;
    const length = 130 + ((i * 97) % 470);
    ctx.strokeStyle = i % 3 ? '#001047' : '#42caff';
    ctx.globalAlpha = 0.08 + (i % 6) * 0.037;
    ctx.lineWidth = (1 + (i % 12)) * fit;
    ctx.beginPath();
    ctx.moveTo(screenX(x), y * fit);
    ctx.lineTo(screenX(x - slope * length), (y + length) * fit);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The instant of contact: rays out of a ring. @param {Context} ctx @param {boolean} white */
function flash(ctx, white) {
  ctx.fillStyle = white ? '#fff' : '#000';
  ctx.fillRect(0, 0, 1280, 592);
  ctx.fillStyle = ctx.strokeStyle = white ? '#000' : '#fff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(640, 296, 161, 0, 2 * Math.PI);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const angle = (i * Math.PI * 2) / 7 + 0.25;
    ctx.beginPath();
    ctx.moveTo(640 + 47 * Math.cos(angle), 296 + 47 * Math.sin(angle));
    for (const edge of [angle - 0.06, angle + 0.06])
      ctx.lineTo(640 + 760 * Math.cos(edge), 296 + 760 * Math.sin(edge));
    ctx.fill();
  }
}

/** His face in a slanted panel, which hides the drawing's cut-off left edge, beside the name of
 * the shot. @param {Context} ctx @param {Kit} kit @param {number} t */
function face(ctx, { driveDetails: details, portrait }, t) {
  const scale = (1.72 + 0.18 * t) * fit;
  const top = 204 * fit - 484 * scale;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(screenX(420), 0);
  ctx.lineTo(screenX(right), 0);
  ctx.lineTo(screenX(right), 592);
  ctx.lineTo(screenX(320), 592);
  ctx.closePath();
  ctx.fillStyle = '#0a2f9a';
  ctx.fill();
  ctx.clip();
  if (details) {
    ctx.drawImage(
      details,
      0,
      0,
      512,
      1024,
      screenX(705) - 256 * scale,
      top,
      512 * scale,
      1024 * scale,
    );
  } else if (typeof portrait !== 'string') {
    const height = 550 + 60 * t;
    const width = (portrait.front.naturalWidth / portrait.front.naturalHeight) * height;
    ctx.drawImage(portrait.front, 930 - width / 2, 25, width, height);
  }
  ctx.restore();
  ctx.strokeStyle = '#fff5da';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(screenX(420), 0);
  ctx.lineTo(screenX(320), 592);
  ctx.stroke();
  ctx.fillStyle = '#fff5da';
  ctx.font = 'italic 800 120px "Barlow Condensed", sans-serif';
  // The name slides in and stays above the scoreboard.
  ctx.fillText(driveShot.title.toUpperCase(), 60 - 600 * (1 - smoothstep(t * 5)), 290);
}

/** A special shot: his face, the wind-up, the boot sinking into the ball and the ball leaving in
 * a glow. It never shows how the shot ends.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawDriveShot(ctx, kit, t) {
  const { driveDetails: details, stadiumShot: art } = kit;
  if (!art) return;
  const heading = art.facesLeft ? -1 : 1;
  const ms = t * driveShotMs;
  if (ms >= whiteMs && ms < bootMs) return flash(ctx, ms < blackMs);
  speedLines(ctx, ms, ms >= flightMs);
  if (ms < windUpMs) return face(ctx, kit, ms / windUpMs);
  const since = (/** @type {number} */ start, /** @type {number} */ length) =>
    clamp((ms - start) / length);

  /** One drawing of the volley, standing on the bottom centre of its cell.
   * @param {number} x @param {number} y @param {number} scale @param {number} [cell] */
  const shooter = (x, y, scale, cell = starts.filter((start) => start <= ms).length - 1) => {
    const size = art.src.naturalHeight;
    const drawn = size * scale * fit;
    ctx.drawImage(
      art.src,
      cell * size,
      0,
      size,
      size,
      screenX(x, heading) - drawn / 2,
      y * fit - drawn,
      drawn,
      drawn,
    );
  };
  /** @param {number} x @param {number} y @param {number} radius @param {number} width How much
   * wider than tall the ball is. @param {number} angle Degrees. @param {boolean} [glowing] */
  const ball = (x, y, radius, width, angle, glowing = false) => {
    ctx.save();
    if (glowing) {
      for (let i = 20; i >= 0; i--) {
        const glow = radius * (1 + i * 0.02125) * fit;
        ctx.fillStyle = i ? 'rgba(0,234,255,0.07)' : '#dfffff';
        ctx.beginPath();
        ctx.ellipse(screenX(x, heading), y * fit, glow * width, glow, 0, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 0.43;
    }
    // drawBallCell stretches both ways, so grow the scale to keep the height.
    const stretch = (width - 1) / 2;
    drawBallCell(
      ctx,
      art.ball,
      art.ballSize,
      Math.floor(ms / (glowing ? 32 : 95)) % art.ballCells,
      screenX(x, heading),
      y * fit,
      ((radius * fit) / aerialRadius) * (1 + stretch),
      stretch / (1 + stretch),
      angle * heading,
    );
    ctx.restore();
  };

  if (ms < whiteMs) {
    const load = since(windUpMs, swingMs - windUpMs);
    const swing = since(swingMs, whiteMs - swingMs);
    shooter(330 - 20 * load, 918 + 54 * load - 322 * swing, 2.03 + 0.13 * load - 1.12 * swing);
    ball(510 - 252 * swing, 451 + 57 * load + 9 * swing, 65, 1, 0);
  } else if (ms < releaseMs) {
    const push = since(bootMs, releaseMs - bootMs);
    if (details) {
      const scale = 0.97 * fit;
      const x = screenX(314 + 28 * push) - 256 * scale;
      ctx.drawImage(
        details,
        512,
        0,
        512,
        1024,
        x,
        560 * fit - 1024 * scale,
        512 * scale,
        1024 * scale,
      );
    } else {
      // Riquelme holds the contact drawing from his stadium volley for the close-up.
      shooter(314 + 28 * push, 610, 1.55, 3);
    }
    ball(470 + 28 * push, 366, 125, 1.42 + 0.1 * Math.sin(Math.PI * push), 18);
  } else if (ms < flightMs) {
    // The camera pulls back with the ball. His standing boot stays on the edge of the grass.
    const back = 1 - (1 - since(releaseMs, 470)) ** 3;
    const out = since(4400, 480);
    const foot = 445 - 280 * back;
    const scale = 1.09 - 0.84 * back;
    ctx.fillStyle = '#518e18';
    ctx.beginPath();
    ctx.moveTo(screenX(left, heading), (457 + left * 0.199) * fit);
    ctx.lineTo(screenX(720, heading), 592);
    ctx.lineTo(screenX(left, heading), 592);
    ctx.fill();
    shooter(foot, 457 + foot * 0.199 + 16 * scale, scale);
    ball(345 + 345 * out, 367 - 410 * out, 71 + 75 * out, 1.48, -15, true);
  } else {
    const climb = since(flightMs, driveShotMs - flightMs);
    ball(-75 + 710 * climb, 630 - 550 * climb, 100 * (1 - climb) ** 2 + 5, 1.42, -15, true);
  }
}
