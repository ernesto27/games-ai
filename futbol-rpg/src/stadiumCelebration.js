import { celebrateMs } from './director.js';
import { fit, screenX } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' festejo.js, in its 800 × 600 frame (see stadiumPass.js): a
// pause with the fists low, the arms opening and a salute to the stand. Six drawings from a
// 3 × 2 sheet of 512 px cells, each starting this many ms into the scene.
const cellSize = 512;
const columns = 3;
const starts = [0, 200, 340, 465, 600, 870];
// The arms open on the fourth drawing, where the confetti starts.
const armsUpMs = starts[3];
// He stands still in the middle of the frame. Every drawing leaves 24 px below the boots.
const scale = 1.05;
const footX = 400;
const footY = 554;
const bootMargin = 24;
// test-animations' stadium fills its 800 × 600 frame. Enlarging it about the turf line keeps
// the horizon in place and fills the game's 1280 px frame, as in stadiumShot.js.
const standGrowth = 1.63;
const turfY = 501;

/** Paper falling and turning, in the team's two colours (River's red and white by default).
 * test-animations spreads 95 pieces over 800 px; 154 over 1300 px keep that density across the
 * wider frame.
 * @param {Context} ctx @param {number} seconds Since the arms went up.
 * @param {[string, string]} colours */
function confetti(ctx, seconds, colours) {
  for (let i = 0; i < 154; i++) {
    const t = seconds - ((i * 137) % 1300) / 1000;
    if (t < 0) continue;
    const y = -10 + t * (145 + (i % 8) * 17) + 32 * t * t;
    if (y > 550) continue;
    const x = ((i * 317) % 1300) - 250 + 25 * Math.sin(4 * t + i) + 20 * t;
    const width = 1 + 6 * Math.abs(Math.sin(i + t * 8));
    const twist = Math.cos(i + t * 5) * 5;
    ctx.fillStyle = colours[i % 2];
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.moveTo(screenX(x), y * fit);
    ctx.lineTo(screenX(x + width), y * fit);
    ctx.lineTo(screenX(x + twist + width), (y + 10) * fit);
    ctx.lineTo(screenX(x + twist), (y + 10) * fit);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** A scorer celebrates in front of the Monumental. The last drawing holds for the rest
 * of the clip.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumCelebration(ctx, kit, t) {
  const art = kit.celebration;
  if (!art) return;
  const ms = t * celebrateMs;
  const width = 800 * standGrowth * fit;
  const height = 600 * standGrowth * fit;
  const standY = (turfY + standGrowth * (300 - turfY)) * fit;
  ctx.drawImage(art.stadium, screenX(400) - width / 2, standY - height / 2, width, height);

  // test-animations draws the confetti behind him.
  confetti(ctx, (ms - armsUpMs) / 1000, art.confetti ?? ['#f32239', '#ffffff']);
  ctx.fillStyle = 'rgba(23,41,23,0.29)';
  ctx.beginPath();
  ctx.ellipse(screenX(footX), footY * fit, 74 * 1.65 * fit, 11 * 0.8 * fit, 0, 0, 2 * Math.PI);
  ctx.fill();

  let index = 0;
  while (index + 1 < starts.length && starts[index + 1] <= ms) index++;
  const drawn = cellSize * scale * fit;
  ctx.drawImage(
    art.src,
    (index % columns) * cellSize,
    Math.floor(index / columns) * cellSize,
    cellSize,
    cellSize,
    screenX(footX) - drawn / 2,
    (footY + bootMargin * scale) * fit - drawn,
    drawn,
    drawn,
  );
}
