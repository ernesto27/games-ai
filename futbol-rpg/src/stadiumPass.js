import { oneTwoRunMs, runUpMs, stadiumKickMs, stadiumReturnMs } from './director.js';
import { skyPan } from './passArt.js';
import { pushedBall } from './sideRun.js';
import { trackingPitch } from './trackingShot.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */
/** @typedef {import('./passArt.js').Backdrop} Backdrop */

// Ported from test-animations' paseEstadio.js, which frames an 800 × 600 view. `fit` scales
// its height to the 592 px scene and `screenX` centres its width in the 1280 px one.
export const fit = 592 / 600;
/** @param {number} x @param {number} [heading] -1 frames the whole shot mirrored, as for a
 * runner who faces left. */
export const screenX = (x, heading = 1) => 640 + heading * (x - 400) * fit;

// Kick drawings: when each starts after the cut to the passer, and where the bottom centre
// of its cell stands in the 800 × 600 frame. The boot meets the ball on the third.
const poses = [
  { ms: 0, x: 338, y: 796 },
  { ms: 210, x: 351, y: 785 },
  { ms: 350, x: 369, y: 770 },
  { ms: 430, x: 364, y: 771 },
  { ms: 600, x: 352, y: 746 },
  { ms: 735, x: 344, y: 755 },
];
const contactMs = poses[2].ms;
export const stadiumPassContact = contactMs / stadiumKickMs;
export const stadiumReturnContact = (contactMs - poses[1].ms) / stadiumReturnMs;
// The ball leaves the frame this long after contact.
const releaseMs = 225;
// The aerial ball's drawn radius inside its square cell, which has a 2 px margin.
export const aerialRadius = 238;

/** @param {number} x */
export const smoothstep = (x) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};

/** One cell of a square-celled ball sheet, centred on (x, y) with the given on-screen radius.
 * @param {Context} ctx @param {HTMLImageElement} sheet @param {number} size Cell size.
 * @param {number} cell @param {number} x @param {number} y @param {number} scale
 * @param {number} [stretch] Lengthens the ball along its path. @param {number} [angle] Degrees. */
export function drawBallCell(ctx, sheet, size, cell, x, y, scale, stretch = 0, angle = 0) {
  const columns = Math.floor(sheet.naturalWidth / size);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.scale(scale * (1 + stretch), scale * (1 - stretch));
  const sx = (cell % columns) * size;
  const sy = Math.floor(cell / columns) * size;
  ctx.drawImage(sheet, sx, sy, size, size, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/** A side-on run, with a ball for the wind-up or without one during a one-two.
 * @param {Context} ctx @param {Kit} kit @param {number} t @param {Backdrop} backdrop
 * @param {boolean} [withBall] */
export function drawRunUp(ctx, kit, t, backdrop, withBall = true) {
  const run = kit.sideRun;
  if (!run) return;
  const heading = run.facesLeft ? -1 : 1;
  const drawings = (t * (withBall ? runUpMs : oneTwoRunMs) * run.fps) / 1000;
  ctx.save();
  trackingPitch(ctx, backdrop, t, 0, heading);
  ctx.restore();
  // test-animations stands the runner's cell on y 588 with his boots 40 px above it.
  const x = screenX(340, heading);
  const feet = (588 - (run.src.naturalHeight - run.sole)) * fit;
  ctx.fillStyle = 'rgba(23,41,23,0.29)';
  ctx.beginPath();
  ctx.ellipse(x - heading * 9 * fit, feet, 74 * fit, 9.4 * fit, 0, 0, 2 * Math.PI);
  ctx.fill();
  const width = run.src.naturalWidth / run.frames;
  const height = run.src.naturalHeight;
  const cell = Math.floor(drawings) % run.frames;
  ctx.drawImage(
    run.src,
    cell * width,
    0,
    width,
    height,
    x - (width * fit) / 2,
    feet - run.sole * fit,
    width * fit,
    height * fit,
  );
  if (!withBall) return;
  const ball = pushedBall(drawings, run);
  const ballX = x + heading * ball.ahead * fit;
  const ground = feet + ball.ground * fit;
  ctx.fillStyle = `rgba(23,41,23,${0.25 * (1 - ball.bounce / 20)})`;
  ctx.beginPath();
  ctx.ellipse(
    ballX,
    ground - 3 * fit,
    ball.radius * 0.78 * fit,
    ball.radius * 0.2 * fit,
    0,
    0,
    2 * Math.PI,
  );
  ctx.fill();
  drawBallCell(
    ctx,
    run.ball,
    run.ballSize,
    Math.floor(ball.turns * run.ballCells) % run.ballCells,
    ballX,
    ground - (ball.radius + ball.bounce) * fit,
    (ball.radius / 70) * fit,
  );
}

/** The low-angle kick under a tilted sky, with the ball rolling onto the boot.
 * @param {Context} ctx @param {Kit} kit @param {number} t @param {Backdrop} backdrop
 * @param {boolean} [firstTime] */
export function drawStadiumKick(ctx, kit, t, { sky, cloud, stands }, firstTime = false) {
  const art = kit.stadiumPass;
  if (!art) return;
  const ms = firstTime ? poses[1].ms + t * stadiumReturnMs : t * stadiumKickMs;
  const heading = art.facesLeft ? -1 : 1;
  ctx.save();
  if (stands) {
    // test-animations' stand, tilted 10° and sliding left through the kick. Enlarged ×1.3 so
    // its corners stay outside the wider frame, and not mirrored so the River lettering reads.
    ctx.translate(screenX(400 - 28 * t, heading), 318 * fit);
    ctx.rotate((heading * 10 * Math.PI) / 180);
    const width = 1120 * fit * 1.3;
    const height = 840 * fit * 1.3;
    ctx.drawImage(stands, -width / 2, -height / 2, width, height);
  } else {
    // Without the Monumental, the game's sky and clouds take the stand's place.
    ctx.translate(640, 314);
    ctx.rotate((heading * 10 * Math.PI) / 180);
    ctx.scale(heading, 1);
    ctx.drawImage(sky, -950 - 40 * t, -520, 1900, 1040);
    ctx.drawImage(cloud, -760 - 90 * t, -300, 900, 450);
    ctx.drawImage(cloud, 160 - 50 * t, -170, 560, 280);
  }
  ctx.restore();

  let index = 0;
  while (index + 1 < poses.length && poses[index + 1].ms <= ms) index++;
  const pose = poses[index];
  // After the last drawing the body keeps drifting left while the ball is gone.
  const drift = index === poses.length - 1 ? (ms - pose.ms) * 0.16 : 0;
  const cell = art.src.naturalHeight;
  const size = cell * 1.42 * fit;
  ctx.drawImage(
    art.src,
    index * cell,
    0,
    cell,
    cell,
    screenX(pose.x - drift, heading) - size / 2,
    pose.y * fit - size,
    size,
    size,
  );

  const out = ms - contactMs;
  if (out >= releaseMs) return;
  const spin = Math.floor(ms / 42) % art.ballCells;
  if (out < 0) {
    const step = smoothstep(ms / contactMs);
    const radius = (51 + 5 * step) * fit;
    const x = screenX(433 - 38 * step, heading);
    drawBallCell(
      ctx,
      art.ball,
      art.ballSize,
      spin,
      x,
      (514 + 95 * step) * fit,
      radius / aerialRadius,
    );
    return;
  }
  // The drawing change brings boot and ball together; then the ball leaves ahead of the leg.
  const u = out / releaseMs;
  const radius = (56 + 16 * u) * fit;
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    spin,
    screenX(597 + 435 * u, heading),
    (473 - 560 * u + 90 * u * u) * fit,
    radius / aerialRadius,
    0.16 * (1 - u),
    -32 * (1 - u) * heading,
  );
}

/** The ball rises across the Monumental, or the game's sky, and comes down toward the camera.
 * @param {Context} ctx @param {Kit} kit @param {number} t @param {Backdrop} backdrop */
export function drawStadiumFlight(ctx, kit, t, backdrop) {
  const art = kit.stadiumPass;
  if (!art) return;
  const heading = art.facesLeft ? -1 : 1;
  if (backdrop.stands) {
    // test-animations' stadium behind the flight, panning left as the ball crosses it.
    const width = 2300 * fit;
    const height = 1725 * fit;
    const x = screenX(645 - 270 * t, heading);
    const y = (87 + 22 * Math.sin(Math.PI * t)) * fit;
    ctx.drawImage(backdrop.stands, x - width / 2, y - height / 2, width, height);
  } else skyPan(ctx, backdrop, t);
  const x = 145 + 420 * t + 275 * t * t;
  const y = 420 - 210 * Math.sin(Math.PI * t) + 44 * t;
  const radius = 30 * 10 ** t * fit;
  const cell = Math.floor(t * 2 * art.ballCells) % art.ballCells;
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    cell,
    screenX(x, heading),
    y * fit,
    radius / aerialRadius,
  );
}
