// The duel's tracking shot, shared by the dribble scenes and the run-up of a stadium pass.
import { monumentalTurf } from './environment.js';

/** The tracking shot behind a duel: sky or the Monumental's stands, tilted grass and speed
 * lines. It leaves the tilt applied so the players stand on the grass; the caller saves and
 * restores.
 * @param {CanvasRenderingContext2D} ctx @param {import('./passArt.js').Backdrop} backdrop
 * @param {number} travel @param {number} tilt Radians.
 * @param {number} [heading] 1 when the camera tracks toward the right of the screen, -1 toward the left. */
export function trackingPitch(ctx, { sky, stands }, travel, tilt, heading = 1) {
  // Toward the left the backdrop slides the other way: the same 200 px, from the other end.
  const slide = heading > 0 ? -200 * travel : -200 + 200 * travel;
  if (stands) {
    // As wide as the sky it replaces, with its turf line just below the grass edge.
    const scale = 1700 / stands.naturalWidth;
    const top = 300 - monumentalTurf * scale;
    ctx.drawImage(stands, slide, top, 1700, stands.naturalHeight * scale);
  } else ctx.drawImage(sky, slide, -86, 1700, 790);
  ctx.translate(640, 390);
  ctx.rotate(tilt);
  ctx.translate(-640, -390);
  // Long strips of grass move behind the players as the camera tracks the run.
  ctx.fillStyle = '#359347';
  ctx.fillRect(-100, 298, 1500, 420);
  for (let i = 0; i < 9; i++) {
    const y = 298 + i * i * 5;
    ctx.fillStyle = i % 2 ? '#66bd42' : '#46a63e';
    ctx.fillRect(-100, y, 1500, 5 + 10 * i);
  }
  ctx.fillStyle = '#fcffe6';
  ctx.fillRect(-100, 298, 1500, 5);
  // The streaks fly past the other way when he runs to the left.
  // Only the streaks are mirrored: whatever the caller draws next keeps its own direction.
  ctx.save();
  if (heading < 0) {
    ctx.translate(1280, 0);
    ctx.scale(-1, 1);
  }
  for (let i = 0; i < 38; i++) {
    const y = 36 + ((i * 109) % 560);
    const start = 1400 - ((i * 239 + travel * 820) % 1850);
    ctx.fillStyle = y < 298 ? '#fffce5aa' : '#e8ff9899';
    ctx.beginPath();
    ctx.moveTo(start, y);
    ctx.lineTo(start + 150 + (i % 6) * 66, y - 2);
    ctx.lineTo(start + 80, y + 3);
    ctx.fill();
  }
  ctx.restore();
}
