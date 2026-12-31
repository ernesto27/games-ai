import { stadiumShotMs } from './director.js';
import { aerialRadius, drawBallCell, fit, screenX, smoothstep } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' disparoEstadio.js, in its 800 × 600 frame (see stadiumPass.js).
// When each volley drawing starts after the cut to the shooter. After contact on the fourth,
// the leg crosses the body, extends and comes down; the standing boot stays at each cell's centre.
const starts = [0, 600, 683, 767, 850, 933, 1033, 1380];
export const stadiumShotContact = starts[3] / stadiumShotMs;
// test-animations' stand only spans its 800 px frame. Enlarging it about the turf line keeps
// the horizon in place and still fills the game's 1280 px frame at the widest pull-back.
const standGrowth = 1.62;
const turfY = 460;

/** The volley in front of the stand. The ball drops onto the instep and flies over the camera,
 * which pulls back as the shooter follows through.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumShot(ctx, kit, t) {
  const art = kit.stadiumShot;
  if (!art) return;
  // Boca's drawings face left: only the positions are mirrored, never the drawing or the stand.
  const heading = art.facesLeft ? -1 : 1;
  const ms = t * stadiumShotMs;
  const back = smoothstep((ms - starts[4]) / (stadiumShotMs - 110 - starts[4]));

  const standScale = (0.94 - 0.26 * back) * standGrowth * fit;
  const standWidth = art.stadium.naturalWidth * standScale;
  const standHeight = art.stadium.naturalHeight * standScale;
  const standX = screenX(400 + standGrowth * (345 + 55 * back - 400), heading);
  const standY = (turfY + standGrowth * (202 + 98 * back - turfY)) * fit;
  ctx.drawImage(
    art.stadium,
    standX - standWidth / 2,
    standY - standHeight / 2,
    standWidth,
    standHeight,
  );

  // Following the ball, the shooter shrinks toward the side of the frame.
  const scale = 0.93 - 0.46 * back;
  const footX = screenX(512 - 212 * back, heading);
  const footY = (560 - 24 * back) * fit;
  ctx.fillStyle = 'rgba(23,41,23,0.29)';
  ctx.beginPath();
  ctx.ellipse(footX, footY, 74 * scale * fit, 9.24 * scale * fit, 0, 0, 2 * Math.PI);
  ctx.fill();

  // The drop onto the instep, then the flight once the boot has held it for 42 ms.
  const drop = Math.min(ms / starts[3], 1);
  const out = Math.max(0, ms - (starts[3] + 42));
  const flight = Math.min(out / 250, 1);
  const x = screenX(371 - 36 * drop + 120 * flight, heading);
  if (out < 100) {
    const shadow = 0.7 + 0.45 * drop;
    ctx.fillStyle = `rgba(23,41,23,${0.25 * (0.3 + 0.7 * drop) * (1 - out / 100)})`;
    ctx.beginPath();
    ctx.ellipse(x, 552 * fit, 35 * shadow * fit, 9 * shadow * fit, 0, 0, 2 * Math.PI);
    ctx.fill();
  }

  let cell = 0;
  while (cell + 1 < starts.length && starts[cell + 1] <= ms) cell++;
  const size = art.src.naturalHeight;
  const drawn = size * scale * fit;
  ctx.drawImage(
    art.src,
    cell * size,
    0,
    size,
    size,
    footX - drawn / 2,
    footY + 16 * scale * fit - drawn,
    drawn,
    drawn,
  );

  const lunge = smoothstep(out / 55);
  const near = smoothstep((out - 105) / 205);
  const lift = 597 * flight + 70 * Math.sin(Math.PI * flight);
  const rise = 115 * smoothstep((ms - 1740) / (stadiumShotMs - 1740));
  const y = (402 + 106 * drop ** 1.5 - lift - rise) * fit;
  const radius = (35 + 8 * drop + 32 * flight + 120 * near) * fit;
  // test-animations widens the ball by 32% as it leaves the boot. drawBallCell stretches
  // both ways, so grow the scale and stretch it to the same width and height.
  const stretch = 0.16 * lunge;
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    Math.floor(ms / 92 + out / 30) % art.ballCells,
    x,
    y,
    (radius / aerialRadius) * (1 + stretch),
    stretch / (1 + stretch),
    -9 * lunge * (1 - near) * heading,
  );
}
