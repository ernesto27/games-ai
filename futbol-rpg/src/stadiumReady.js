import { stadiumReadyMs } from './director.js';
import { fit, screenX } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' previaArquero.js, in its 800 × 600 frame (see stadiumPass.js):
// the keeper clasps his gloves in front of the net, then opens his arms on the second drawing.
const cell = { width: 1120, height: 896 };
const armsOpenMs = 500;
// test-animations' stand is 1120 px wide and its net starts at x = 0. The game's frame shows
// x from -249 to 1049, so enlarge the stand and carry the net on to the left.
const standWidth = 1310;
const standCentreY = 412;
const netStart = -273;

/** The crossbar falls away to the right, toward the near post. @param {number} x */
const barY = (x) => 14 + x * 0.24;

/** @param {Context} ctx */
function goal(ctx) {
  /** @param {...[number, number]} points */
  function line(...points) {
    points.forEach(([x, y], i) =>
      i === 0 ? ctx.moveTo(screenX(x), y * fit) : ctx.lineTo(screenX(x), y * fit),
    );
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2 * fit;
  ctx.beginPath();
  // Each cord runs back from the bar over the roof, then hangs down the back of the net.
  for (let x = netStart; x <= 780; x += 39)
    line([x, barY(x)], [x - 96, barY(x) + 126], [x - 96, 610]);
  for (let i = 1; i <= 5; i++) {
    const end = 780 - 19.2 * i;
    const left = barY(0) + 30 * i;
    const slope = (barY(780) + 25.2 * i - left) / end;
    line([netStart, left + slope * netStart], [end, left + slope * end]);
  }
  for (let y = 188; y < 680; y += 38)
    line([netStart, y + (164 / 684) * netStart], [684, y + 164], [780, y + 38]);
  ctx.stroke();
  // The bar and the near post: a shaded tube with a lit face.
  for (const { colour, width, rise, post } of [
    { colour: '#c7dfed', width: 18, rise: 0, post: 780 },
    { colour: '#ffffff', width: 11, rise: 3, post: 783 },
  ]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * fit;
    ctx.beginPath();
    line([netStart, barY(netStart) - rise], [780, barY(780) - rise]);
    line([post, barY(780) - 9], [post, 610]);
    ctx.stroke();
  }
}

/** The keeper braces for a rival's shot, before the user picks a save.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumReady(ctx, kit, t) {
  const art = kit.readyAnimation;
  if (!art) return;
  const ms = t * stadiumReadyMs;
  const { width, height } = cell;
  const standHeight = (standWidth * art.stadium.naturalHeight) / art.stadium.naturalWidth;
  ctx.drawImage(
    art.stadium,
    screenX(400 - standWidth / 2),
    (standCentreY - standHeight / 2) * fit,
    standWidth * fit,
    standHeight * fit,
  );
  goal(ctx);

  const open = ms >= armsOpenMs;
  const step = open ? Math.min((ms - armsOpenMs) / 150, 1) : 0;
  const scale = 0.63 + 0.02 * step;
  // Both drawings keep the hips 430 px from the cell's edge, so he does not jump between them.
  const x = 315 + 130 * scale + 10 * step;
  ctx.drawImage(
    art.src,
    open ? width : 0,
    0,
    width,
    height,
    screenX(x - (width * scale) / 2),
    (604 - height * scale) * fit,
    width * scale * fit,
    height * scale * fit,
  );
}
