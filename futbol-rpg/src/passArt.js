import { drawBall } from './ball.js';
import { radius } from './dribble.js';
import { gait, kneePosition, touchPhase } from './gait.js';
import { drawPlayer } from './player.js';
import { drawRunCell, runFrameRate } from './runnerSprites.js';
import { portrait } from './portrait.js';
import { topSpeed } from './scroll.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */
/** @typedef {NonNullable<ReturnType<typeof import('./director.js').playback>['frame']>} Frame */
/** @typedef {{sky:HTMLImageElement,cloud:HTMLImageElement}} Backdrop */
const ink = '#081631';
const ivory = '#fff8dc';
const gold = '#ffce43';

/** @param {number} t */
function ease(t) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

/** Tapered ink strokes converge beyond the leading edge of the ball.
 * @param {Context} ctx @param {number} x @param {number} y @param {number} t */
function rush(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 68; i++) {
    ctx.rotate(2.4);
    const start = 190 + ((i * 71 + t * 620) % 460);
    ctx.fillStyle = i % 3 ? '#fffbe6a8' : '#14256680';
    ctx.beginPath();
    ctx.moveTo(start, 0);
    ctx.lineTo(1550, -6 - (i % 5) * 5);
    ctx.lineTo(1550, 3);
    ctx.fill();
  }
  ctx.restore();
}

/** @param {Context} ctx @param {Kit} passer @param {Kit} receiver @param {number} t */
function look(ctx, passer, receiver, t) {
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1280, 592);
  // Opposing diagonals connect the two eye lines before cutting out to the field.
  for (const [i, kit] of [passer, receiver].entries()) {
    const sign = i ? -1 : 1;
    ctx.save();
    ctx.clip(new Path2D(i ? 'M748 0H1280V592H545Z' : 'M0 0H728L525 592H0Z'));
    ctx.fillStyle = i ? '#1260b4' : kit.sash;
    ctx.fillRect(0, 0, 1280, 592);
    rush(ctx, i ? 905 : 375, 235, t);
    ctx.translate((i ? 992 : 278) - sign * 95 * (1 - ease(t * 2.8)), 208);
    const zoom = (typeof kit.portrait === 'string' ? 7.6 : 6.6) + t * 0.65;
    ctx.scale(zoom, zoom);
    portrait(ctx, sign * 0.5, i ? 'Focused' : 'Calling', kit.portrait);
    ctx.restore();
  }
  ctx.fillStyle = gold;
  ctx.fill(new Path2D('M729 0H746L542 592H526Z'));
  ctx.fillStyle = ink;
  ctx.fill(new Path2D('M0 469L1280 399V592H0Z'));
  ctx.fillStyle = ivory;
  ctx.fill(new Path2D('M0 463L1280 389V400L0 470Z'));
  // Leave the lower left clear for the playback buttons on narrow screens.
  ctx.translate(155, 0);
  ctx.font = 'italic 800 68px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${passer.player.name.toUpperCase()} #${passer.player.number}`, 540, 541, 335);
  ctx.fillStyle = gold;
  ctx.fill(new Path2D('M568 494H625L612 467L688 503L603 540L622 512H562Z'));
  ctx.textAlign = 'left';
  ctx.font = 'italic 800 86px "Barlow Condensed", sans-serif';
  ctx.fillText(`${receiver.player.name.toUpperCase()} #${receiver.player.number}`, 716, 530, 372);
}

/** @param {Context} ctx @param {Kit} kit @param {number} t */
function kick(ctx, kit, t) {
  const drawnKick = Boolean(kit.animations.pass);
  const contact = drawnKick ? 0.5 : 0.56;
  // The drawn support boot is already down in the second pose. The joint-based
  // kick takes a longer step and holds contact for 76 ms before release.
  const plant = ease(t / (drawnKick ? 0.17 : 0.42));
  const swing = ease((t - 0.32) / 0.24);
  const releaseAt = drawnKick ? contact : 0.66;
  const release = Math.max(0, (t - releaseAt) / (1 - releaseAt));
  const follow = ease(release);
  const pose = gait(0.6, topSpeed, 0);
  const leg = pose.legs[0];
  // The boot sweeps low through the ball, then rises on the follow-through.
  leg.ankle = {
    z: -85 - 85 * plant + 282 * swing + 92 * follow,
    y: 42 + 118 * plant - 126 * swing + 125 * follow - 52 * Math.sin(Math.PI * swing),
  };
  leg.knee = kneePosition(pose.hip, leg.ankle);
  leg.arm = 1.2 - 2.25 * swing;
  pose.legs[1].arm = -leg.arm;
  const x = 464 + 112 * plant;
  ctx.save();
  const zoom = 1 + (drawnKick ? 0.07 : 0.17) * swing - (drawnKick ? 0.07 : 0.2) * follow;
  ctx.translate(713, 460);
  ctx.scale(zoom, zoom);
  ctx.translate(-713, -460);
  ctx.save();
  ctx.translate(x, 510);
  drawPlayer(ctx, 1.16, pose, 'Focused', kit, undefined, { motion: 'pass', progress: t });
  ctx.restore();
  if (!drawnKick && t >= contact) {
    ctx.save();
    ctx.globalAlpha = 1 - ease((t - 0.65) / 0.22);
    rush(ctx, 695, 474, t);
    ctx.translate(695, 474);
    for (let i = 0; i < 16; i++) {
      ctx.rotate(Math.PI / 8);
      ctx.fillStyle = i % 2 ? gold : ivory;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo((i % 3 ? 116 : 190) * (1 + release), 0);
      ctx.lineTo(0, 14);
      ctx.fill();
    }
    ctx.restore();
  }
  drawBall(
    ctx,
    { lead: 0, side: 0, lift: release * (drawnKick ? 60 : 280), roll: plant * 1.4 + release * 9 },
    Math.PI / 2,
    725 + release * 700,
    510,
    1.1,
  );
  ctx.restore();
}

/** @param {Context} ctx @param {Backdrop} backdrop @param {number} t @param {number} metres */
function flight(ctx, { sky, cloud }, t, metres) {
  const height = Math.min(1, metres / 40);
  const arc = Math.sin(Math.PI * t);
  const x = 150 + 970 * t;
  const y = 377 - (95 + height * 126) * arc;
  ctx.drawImage(sky, -310 * t, -120 + 105 * arc, 1640, 760);
  for (let i = 0; i < 6; i++) {
    const near = i % 2;
    const size = near ? 900 : 560;
    ctx.drawImage(
      cloud,
      ((i * 573) % 2100) - 400 - t * (near ? 660 : 260),
      ((i * 197) % 580) - 220 + arc * 150,
      size,
      size / 2,
    );
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(-Math.PI * (95 + height * 126) * Math.cos(Math.PI * t), 970));
  for (let i = 0; i < 25; i++) {
    const offset = (i % 2 ? 1 : -1) * (55 + ((i * 31) % 190));
    const tail = (i * 113 + t * 1400) % 940;
    ctx.fillStyle = i % 4 ? '#ffffeea8' : '#103b8970';
    ctx.beginPath();
    ctx.moveTo(-tail, offset);
    ctx.lineTo(-tail - 520, offset - 3);
    ctx.lineTo(-tail - 300, offset + 3);
    ctx.fill();
  }
  ctx.restore();
  const scale = 1.15 + 2.45 * arc;
  drawBall(
    ctx,
    { lead: 0, side: 0, lift: 592 - y - radius * scale, roll: 1.4 + 9 + 12 * t },
    Math.PI / 2,
    x,
    592,
    scale,
  );
}

/** @param {Context} ctx @param {Kit} kit @param {Frame} frame */
function receive(ctx, kit, frame) {
  const t = frame.progress;
  // Face the live camera throughout, where play resumes, as the ball reaches his feet.
  // The stride still ends at contact, so the first live step continues it.
  ctx.save();
  ctx.translate(640, 534);
  ctx.scale(1.08, 1.08);
  const strips = kit.runAnimation;
  if (strips) {
    // Count drawings back from contact at the live rate. The clip ends on the drawing
    // before the standing one, where the live Phaser animation starts.
    const before = Math.ceil((((1 - t) * frame.durationMs) / 1000) * runFrameRate);
    const cell = (((strips.stand - before) % strips.frames) + strips.frames) % strips.frames;
    drawRunCell(ctx, strips, cell);
  } else {
    const phase = (touchPhase + 2 - (1 - t) * (kit.runner ? 1 : 1.35)) % 1;
    const pose = gait(phase, topSpeed, 0);
    // The drawn receive strip turns in from the side, which reads as running sideways on
    // the spot here. Use the front running sheet so the receiver meets the ball as in play.
    drawPlayer(ctx, 0, pose, 'Focused', kit, undefined, { motion: 'run', progress: t });
  }
  ctx.restore();
  const lift = (1 - t) * 215 + 32 * Math.sin(Math.PI * t);
  drawBall(
    ctx,
    { lead: 0, side: 0, lift, roll: 22.4 + 8 * t },
    Math.PI / 2,
    630 * t,
    565,
    1.7 - 0.46 * t,
  );
}

/** @param {Context} ctx @param {Kit} passer @param {Kit} receiver @param {Frame} frame
 * @param {number} metres @param {Backdrop} backdrop */
export function drawPass(ctx, passer, receiver, frame, metres, backdrop) {
  const t = frame.progress;
  ctx.save();
  if (frame.scene === 'closeup') look(ctx, passer, receiver, t);
  if (frame.scene === 'strike') kick(ctx, passer, t);
  if (frame.scene === 'flight') flight(ctx, backdrop, t, metres);
  if (frame.scene === 'receive') receive(ctx, receiver, frame);
  ctx.restore();
}
