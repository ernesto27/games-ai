import { refereeWatchMs, refereeWhistleMs } from './director.js';

/** @typedef {CanvasRenderingContext2D} Context */

// test-animations' "Reloj y silbato": two 624 × 504 drawings side by side, checking his watch
// and then blowing the whistle. Both are cut at the waist, and the second at the raised
// forearm, so the figure always fills the frame between the black bars.
const cellWidth = 624;
const cellHeight = 504;
const floorY = 570;
// Right of centre, so his name clears the scoreboard.
const centreX = 660;

/** Javier Castrilli checks his watch, then whistles.
 * @param {Context} ctx @param {import('./passArt.js').Backdrop} backdrop
 * @param {'watch'|'whistle'} pose @param {number} t */
export function drawReferee(ctx, { referee, stands }, pose, t) {
  if (!referee) return;
  const whistling = pose === 'whistle';
  // The camera creeps in across both drawings.
  const totalMs = refereeWatchMs + refereeWhistleMs;
  const zoom = (whistling ? refereeWatchMs + t * refereeWhistleMs : t * refereeWatchMs) / totalMs;
  if (stands) {
    const width = 1500 + 60 * zoom;
    const height = (width * stands.naturalHeight) / stands.naturalWidth;
    ctx.drawImage(stands, 640 - width / 2, -60 - 30 * zoom, width, height);
  }
  ctx.fillStyle = 'rgba(16,25,50,0.35)';
  ctx.fillRect(0, 0, 1280, 592);
  const scale = 1.12 + 0.05 * zoom;
  const width = cellWidth * scale;
  const height = cellHeight * scale;
  ctx.drawImage(
    referee,
    whistling ? cellWidth : 0,
    0,
    cellWidth,
    cellHeight,
    centreX - width / 2,
    floorY - height,
    width,
    height,
  );

  ctx.fillStyle = 'rgba(11,42,102,0.92)';
  ctx.fillRect(centreX - 190, 490, 380, 58);
  ctx.strokeStyle = '#fcfcfc';
  ctx.lineWidth = 4;
  ctx.strokeRect(centreX - 190, 490, 380, 58);
  ctx.fillStyle = '#fcfcfc';
  ctx.font = '20px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('JAVIER CASTRILLI', centreX, 521);
}
