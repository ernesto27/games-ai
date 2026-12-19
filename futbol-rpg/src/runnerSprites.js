import { touchPhase } from './gait.js';

/** Draw a 512 px cell with both the runner and his illustrated ball.
 * @param {CanvasRenderingContext2D} ctx @param {HTMLImageElement} image
 * @param {'intercept'|'carry'|'decision'} action @param {number} [progress] */
export function drawPossessionArt(ctx, image, action, progress = 0) {
  let cell = 11;
  if (action === 'carry') cell = 4 + Math.min(6, Math.floor(progress * 7));
  if (action === 'intercept') {
    // Hold the boot on the incoming ball before playing the landing.
    cell = progress < 0.18 ? 0 : progress < 0.63 ? 1 : progress < 0.83 ? 2 : 3;
  }
  const x = (cell % 4) * 512;
  const y = Math.floor(cell / 4) * 512;
  ctx.drawImage(image, x, y, 512, 512, -256, -496, 512, 512);
}

/** @typedef {import('./appearances.js').Appearance} Appearance */

// Each row anchors a drawing by its horizontal centre, ground line and crown
// in source pixels. Airborne profile poses use the projected ground below the toe.
// The six new in-between drawings follow the original cells in each view.
const front = [
  [185, 496, 8],
  [184, 494, 18],
  [185, 496, 17],
  [181, 495, 20],
  [188, 498, 14],
  [186, 498, 14],
  [188, 498, 15],
  [188, 498, 18],
  [265, 502, 17],
  [254, 502, 17],
  [252, 492, 17],
  [270, 502, 17],
  [261, 502, 17],
  [244, 499, 17],
];
const side = [
  [241, 500, 14],
  [233, 497, 15],
  [246, 498, 19],
  [241, 495, 13],
  [233, 495, 14],
  [259, 484, 13],
  [238, 500, 14],
  [227, 502, 15],
  [268, 494, 15],
  [238, 495, 15],
  [229, 495, 14],
  [260, 490, 12],
];

// Contact, loading, support, push-off, knee lift and reach, then the other leg.
const frontStride = [3, 8, 1, 12, 6, 10, 7, 11, 5, 9, 2, 13];
const sideStride = [5, 9, 1, 7, 2, 8, 5, 6, 3, 10, 4, 11];
// The compact sheets place the two contacts half a stride apart and reuse the passing pose.
const compactStride = [1, 2, 3, 4, 5, 6, 7, 4];
// Like an anime run, show six held drawings per stride, three per step: contact, support
// and knee lift. Each holds for a sixth of the cycle, about 83 ms at full speed, instead of
// the sheet moving through every drawing.
const heldDrawings = 6;

/** On-screen height of a full-player runner drawing, in drawing units. The body
 * shortens as the stride opens; the gait supplies the vertical movement.
 * @param {number} swing */
export const runnerHeight = (swing) => 488 - 30 * swing;

// Drawings per second of a Phaser run animation at top speed: a six-drawing stride in 750 ms.
export const runFrameRate = 8;

/** Paint one cell of a run animation's ball-less strip on a canvas, with the boots at the
 * origin and the height of the drawn runner at full stride. Cinematics use it, because they
 * paint a whole scene on one canvas instead of showing Phaser sprites.
 * @param {CanvasRenderingContext2D} ctx
 * @param {NonNullable<Appearance['runAnimation']>} strips @param {number} cell */
export function drawRunCell(ctx, strips, cell) {
  const image = strips.run;
  const width = image.naturalWidth / strips.frames;
  const height = image.naturalHeight;
  const scale = runnerHeight(1) / strips.height;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.drawImage(image, cell * width, 0, width, height, -width / 2, -strips.sole, width, height);
  ctx.restore();
}

/** Choose the landing, passing or knee-up drawing for each half-stride.
 * @param {number} phase @param {number} swing @param {boolean} profile
 * @param {boolean} [compact] @param {number[]} [viewCycle] */
export function runnerCell(phase, swing, profile, compact = false, viewCycle) {
  if (swing < 0.12) return 0;
  const frames = viewCycle ?? (compact ? compactStride : profile ? sideStride : frontStride);
  // Centre the two sheet samples inside each hold so rounding a distance
  // to either side of the contact phase cannot select the preceding pose.
  const cycle = (phase + 1 - touchPhase + 0.25 / frames.length) % 1;
  const hold = Math.floor(cycle * heldDrawings);
  return frames[Math.floor((hold * frames.length) / heldDrawings)];
}

/** @param {CanvasRenderingContext2D} ctx
 * @param {NonNullable<Appearance['runner']>} images
 * @param {number} angle
 * @param {ReturnType<typeof import('./gait.js').gait>} pose
 * @param {number} lift Lower boot clearance in drawing units. */
export function drawRunner(ctx, images, angle, pose, lift) {
  const profile = Math.abs(Math.cos(angle)) < 0.1;
  if (!profile && Math.cos(angle) < 0.9) return false;

  const compact = !images.steps;
  const viewCycle = profile ? images.sideCycle : images.frontCycle;
  const cycleCell = runnerCell(pose.phase, pose.swing, profile, compact, viewCycle);
  const index = !profile && cycleCell === 0 ? (images.frontIdleCell ?? 0) : cycleCell;
  const [hipX, sole, crown] = compact ? [256, 496, 16] : (profile ? side : front)[index];
  const baseCount = profile ? 6 : 8;
  const steps = images.steps && index >= baseCount ? images.steps : undefined;
  const view = profile ? 'side' : 'front';
  const image = (steps ?? images)[view];
  const width = compact || profile || steps ? 512 : 384;
  const cell = steps ? index - baseCount : index;
  const x = (cell * width) % image.naturalWidth;
  const y = Math.floor((cell * width) / image.naturalWidth) * 512;
  // Remove changes in drawing height between sheets. The gait supplies
  // the vertical movement, leaving headroom during the airborne part of a step.
  const scale = runnerHeight(pose.swing) / (sole - crown);
  ctx.save();
  ctx.translate(0, -lift * (profile ? 0.3 : 0.12));
  ctx.scale(profile && Math.sin(angle) < 0 ? -scale : scale, scale);
  // The boots anchor the drawing while the upper body shifts over the planted foot.
  const stepAngle = (pose.phase - touchPhase) * 2 * Math.PI;
  const lean = (profile ? -0.018 : -0.018 * Math.sin(stepAngle)) * pose.swing;
  const load = (1 + Math.cos(2 * (stepAngle - Math.PI / 10))) / 2;
  ctx.transform(1, 0, lean, 1 - 0.018 * load * pose.swing, 0, 0);
  ctx.translate(-hipX, -sole);
  if (index === 0 && pose.breath !== 0) {
    // Shift the shoulder line between fixed chin and waist anchors, so the
    // face and boots stay still even though they share a sprite with the shirt.
    const chin = 88;
    const shoulders = 135;
    const waist = 210;
    const rise = pose.breath * 2;
    ctx.drawImage(image, x, y, width, chin, 0, 0, width, chin);
    ctx.drawImage(
      image,
      x,
      y + chin,
      width,
      shoulders - chin,
      0,
      chin,
      width,
      shoulders - chin - rise,
    );
    ctx.drawImage(
      image,
      x,
      y + shoulders,
      width,
      waist - shoulders,
      0,
      shoulders - rise,
      width,
      waist - shoulders + rise,
    );
    ctx.drawImage(image, x, y + waist, width, 512 - waist, 0, waist, width, 512 - waist);
  } else {
    ctx.drawImage(image, x, y, width, 512, 0, 0, width, 512);
  }
  ctx.restore();
  return true;
}
