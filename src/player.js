import { runningStance } from './gait.js';
/** @typedef {ReturnType<typeof import('./kits.js').selectKit>} Kit */
import { drawBall } from './ball.js';
import { portrait } from './portrait.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {{x:number,y:number}} Point */
const ink = '#17192b';
const cream = '#fff4da';
const skin = '#ffbd84';
const shade = '#d87858';

/** @param {Context} ctx @param {string} path @param {string} color @param {number} [width] */
function shape(ctx, path, color, width = 2.7) {
  const p = new Path2D(path);
  ctx.fillStyle = color;
  ctx.fill(p);
  if (width) {
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    ctx.stroke(p);
  }
}

/** @param {Context} ctx @param {Point} a @param {Point} b @param {number} start
 * @param {number} end @param {string} color @param {string} shadow */
function limb(ctx, a, b, start, end, color, shadow) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
  const h = Math.hypot(b.y - a.y, b.x - a.x);
  shape(
    ctx,
    `M-${start} 0 Q0 ${-1.72 * start} ${start} 0 L${end} ${h}
    Q0 ${h + 1.75 * end} -${end} ${h}Z`,
    color,
  );
  shape(
    ctx,
    `M${start - 1} 0 L${end - 1} ${h} Q0 ${h + end * 1.5} -${end - 1} ${h}
    L${end * 0.43} ${h * 0.89} L0 ${h * 0.56} L${start * 0.52} ${h * 0.62}Z`,
    shadow,
    0,
  );
  ctx.restore();
}

/** @param {Context} ctx @param {Point} a @param {Point} b @param {number} radius @param {string} color */
function trim(ctx, a, b, radius, color) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
  ctx.scale(radius / 20, 1);
  shape(ctx, 'M-20 -4 Q0 1 20 -4 L20 3 Q0 8 -20 3Z', color, 1.4);
  ctx.restore();
}

/** @param {Point} a @param {Point} b @param {number} t */
function between(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** @param {Context} ctx @param {Point} ankle @param {number} angle @param {number} lift */
function boot(ctx, ankle, angle, lift) {
  ctx.save();
  ctx.translate(ankle.x, ankle.y);
  ctx.scale(Math.sin(angle) < 0 ? -1 : 1, 1);
  const profile = Math.abs(Math.sin(angle));
  ctx.rotate(Math.min(lift / 80, 1) * profile * 1.04);
  ctx.scale(0.69 + 0.42 * profile, 1);
  ctx.translate(-11 * (1 - profile), 0);
  shape(ctx, 'M-16 -9 L6 -12 Q14 -4 33 1 Q44 3 41 14 Q31 20 -16 14Z', ink);
  shape(ctx, 'M-14 -5 L6 -9 L29 2 L8 0 L-12 8Z', '#45516a', 0);
  shape(ctx, 'M-9 6 L2 -4 L9 -2 L-2 7 M5 7 L15 -1 L20 1 L13 7', cream, 0);
  shape(ctx, 'M-14 11 Q24 15 40 9 L40 13 Q30 18 -14 14Z', '#b4b4bb', 0);
  ctx.fillStyle = ink;
  for (const x of [-12, 0, 20, 31]) ctx.fillRect(x, 14, 6, 4);
  ctx.restore();
}

/** @param {Context} ctx @param {number} angle @param {Kit} kit */
function shirt(ctx, angle, kit) {
  const face = Math.cos(angle);
  const { shirt: cream, sash, shadow: dark } = kit;
  shape(
    ctx,
    'M-30 -140 Q-64 -135 -66 -111 L-47 -66 L-51 -23 L-42 -20 L-51 -5 Q0 9 51 -5 L44 -19 L50 -24 L46 -68 L65 -115 Q62 -135 27 -140Z',
    cream,
  );
  shape(
    ctx,
    'M-61 -117 L-39 -91 L-33 -39 L-15 -29 L-44 -32 L-47 -22 L-22 -15 L-42 -13 L-46 -6 Q-2 5 45 -6 L38 -18 L8 -12 L42 -28 L45 -80 L22 -48 L34 -81 L53 -113 L27 -127Z',
    '#c3c8bd',
    0,
  );
  ctx.save();
  ctx.clip(new Path2D('M-58 -136H58L46 -65L50 -7H-50L-46 -64Z'));
  if (kit.river && face > 0) ctx.scale(-1, 1);
  shape(ctx, 'M-60 -4 L63 -139 L68 -103 L-38 5Z', sash, 0);
  shape(ctx, 'M-60 -4 L63 -139 L63 -132 L-56 0Z', kit.river ? '#ad1032' : dark, 0);
  ctx.restore();
  shape(ctx, 'M-30 -139 L0 -102 L30 -139 L16 -148 H-16Z', sash, 2);
  shape(ctx, 'M-18 -154 H18 V-136 L0 -115 L-18 -136Z', shade, 2);
  if (kit.river) {
    shape(
      ctx,
      'M-22 -146 L-37 -126 L-16 -111 L-3 -105Z M22 -146 L37 -126 L16 -111 L3 -105Z',
      cream,
      1.7,
    );
    shape(ctx, 'M-35 -126 L-12 -110 L-32 -130Z M35 -126 L12 -110 L32 -130Z', sash, 0);
  }
  if (Math.abs(face) > 0.28) {
    ctx.save();
    ctx.translate(Math.sin(angle) * 27, 0);
    ctx.scale(Math.abs(face), 1);
    if (kit.river && face > 0) {
      // A simplified shield keeps the chest detail legible at game scale.
      shape(ctx, 'M16 -105 H36 V-95 Q35 -87 26 -83 Q17 -87 16 -95Z', cream, 1.6);
      shape(ctx, 'M17 -104 H22 L35 -94 L32 -90 L17 -99Z', sash, 0);
      ctx.textAlign = 'center';
      ctx.fillStyle = ink;
      ctx.font = 'bold 7px sans-serif';
      ctx.fillText('CARP', 26, -94);
      ctx.font = 'italic bold 27px Georgia, serif';
      ctx.strokeStyle = cream;
      ctx.lineWidth = 3;
      ctx.strokeText('Quilmes', 0, -54, 97);
      ctx.fillText('Quilmes', 0, -54, 97);
      ctx.restore();
      return;
    }
    ctx.font = kit.river ? '900 61px sans-serif' : '900 43px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = cream;
    ctx.lineWidth = 5;
    const number = String(kit.player.number);
    ctx.strokeText(number, 0, -56);
    ctx.fillStyle = dark;
    ctx.fillText(number, 0, -56);
    ctx.restore();
  }
}

/** @param {Context} ctx @param {number} angle @param {ReturnType<typeof import('./gait.js').gait>} pose
 * @param {string} expression @param {Kit} kit
 * @param {ReturnType<typeof import('./dribble.js').dribble>} [ball] */
export function drawPlayer(ctx, angle, pose, expression, kit, ball) {
  const { shirt: cream, shorts, shadow: dark } = kit;
  const { hip, legs, swing, breath } = pose;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const lean = swing * 0.25;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  /** @param {number} side @param {number} up @param {number} forward */
  function project(side, up, forward) {
    const depth = forward * cos - side * sin;
    return {
      x: (side * cos + forward * sin) * (1 + depth / 1100),
      y: -up + depth * 0.2,
      scale: 1 + depth / 1100,
    };
  }
  const air = Math.min(...legs.map((l) => l.ankle.y)) - 18;
  ctx.fillStyle = `rgba(11,33,41,${0.48 - air / 240})`;
  ctx.beginPath();
  ctx.ellipse(16, 0, 104 - air * 0.38, 15 - air * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();

  const ground = ball && project(ball.side, 0, ball.lead);
  if (ball && ground && ground.y < 0) drawBall(ctx, ball, angle, ground.x, ground.y, ground.scale);

  const parts = legs.map(({ side, knee, ankle, arm }) => {
    const spread = side * (42 * (1 - swing) + runningStance * swing);
    const top = project(side * 26, hip, 0);
    const joint = project(spread, knee.y, knee.z);
    const heel = project(spread, ankle.y, ankle.z);
    const shoulder = project(side * 55, hip + 119 + breath * 3, lean * 120);
    // Rotate fixed-length arm segments. The elbow folds as the arm drives forward.
    const upper = arm * 0.97;
    const lower = 0.25 + 1.55 * swing + arm * 0.69;
    const elbowY = hip + 119 + breath * 3 - 78 * Math.cos(upper);
    const elbowZ = lean * 120 + 78 * Math.sin(upper);
    const elbow = project(side * 80, elbowY, elbowZ);
    const wrist = project(
      side * (80 - 24 * swing),
      elbowY - 73 * Math.cos(lower),
      elbowZ + 73 * Math.sin(lower),
    );
    return { side, top, joint, heel, ankle, knee, shoulder, elbow, wrist, arm };
  });
  /** @param {typeof parts[number]} part */
  function leg({ top, joint, heel, ankle, side }) {
    const sock = between(joint, heel, 0.27);
    function shin() {
      limb(ctx, joint, heel, 20, 12, skin, shade);
      limb(ctx, sock, heel, 20, 12, cream, '#b9c3be');
      for (const t of [0.04, 0.2]) trim(ctx, between(sock, heel, t), heel, 20 - t * 9, kit.sash);
      boot(ctx, heel, angle + side * 0.13, ankle.y - 18);
    }
    if (cos > 0.05) shin();
    limb(ctx, top, joint, 29, 21, skin, shade);
    limb(ctx, top, between(top, joint, 0.55), 31, 30, shorts, dark);
    if (cos <= 0.05) shin();
  }
  /** @param {typeof parts[number]} part */
  function arm({ shoulder, elbow, wrist, side }) {
    limb(ctx, shoulder, elbow, 20, 14, skin, shade);
    limb(ctx, shoulder, between(shoulder, elbow, 0.46), 25, 23, cream, '#c3c8bd');
    trim(ctx, between(shoulder, elbow, 0.54), elbow, 22, kit.sash);
    if (kit.river) {
      ctx.save();
      ctx.translate(shoulder.x, shoulder.y);
      ctx.rotate(Math.atan2(elbow.y - shoulder.y, elbow.x - shoulder.x) - Math.PI / 2);
      ctx.fillStyle = kit.sash;
      for (const x of [-9, -2, 5])
        ctx.fillRect(x, -16, 4, Math.hypot(elbow.y - shoulder.y, elbow.x - shoulder.x) * 0.46 + 14);
      ctx.restore();
    }
    limb(ctx, elbow, wrist, 16, 11, skin, shade);
    ctx.save();
    ctx.translate(wrist.x, wrist.y);
    ctx.scale(side, 1);
    shape(ctx, 'M-13 -8 L-4 -18 L12 -15 L17 3 L9 16 L-10 13 L-16 4Z', skin);
    shape(ctx, 'M-15 4 L-9 0 L-2 6 L7 2 L15 4 L9 14 L-9 11Z', shade, 0);
    shape(ctx, 'M-14 2 L-7 -4 L0 1 M4 12 L8 6', skin, 1.5);
    ctx.restore();
  }
  const depth = (/** @type {typeof parts[number]} */ p) => p.arm * cos - p.side * sin;
  parts.sort((a, b) => depth(a) - depth(b));
  const [farArm, nearArm] = parts;
  arm(farArm);
  parts.sort((a, b) => (a.knee.z - b.knee.z) * cos - (a.side - b.side) * 42 * sin);
  ctx.save();
  ctx.translate(0, -hip);
  ctx.scale(1 - 0.33 * Math.abs(sin), 1);
  shape(ctx, 'M-46 -14 H46 Q63 33 24 40 H-24 Q-63 33 -46 -14Z', dark);
  ctx.restore();
  parts.forEach(leg);
  ctx.save();
  ctx.translate(0, -hip);
  const dip = kit.river ? legs[0].arm * 0.13 * cos : 0;
  ctx.rotate(lean * sin + dip);
  ctx.scale(1 - 0.34 * Math.abs(sin), 1 + breath * 0.023);
  shirt(ctx, angle, kit);
  ctx.restore();
  arm(nearArm);
  const head = project(0, hip + 176 + breath * 3 - swing * 12, lean * 195);
  ctx.translate(head.x + dip * 136, head.y);
  ctx.rotate(sin * lean * 0.46);
  portrait(ctx, angle, expression, kit.river);
  ctx.restore();
  if (ball && ground && ground.y >= 0) drawBall(ctx, ball, angle, ground.x, ground.y, ground.scale);
}
