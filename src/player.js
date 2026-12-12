import { runningStance } from './gait.js';
/** @typedef {import('./appearances.js').Appearance} Kit */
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
  if (kit.river) {
    shape(
      ctx,
      'M-62 -114 L-45 -104 L-22 -69 L-46 -87 L-32 -49 L-7 -34 L-42 -42 L-48 -24 L-16 -18 L-40 -14 L-46 -6 Q0 5 47 -6 L39 -17 L12 -11 L46 -36 L43 -65 L27 -43 L38 -79 L58 -103 L49 -129 L38 -132 L24 -105 L16 -115 L-2 -90 L-33 -116 L-19 -98 L-45 -127Z',
      '#b7b6c4',
      0,
    );
    shape(
      ctx,
      'M-43 -94 L-27 -85 L-40 -100Z M-40 -66 L-13 -44 L-36 -56Z M-29 -29 L-6 -23 L-37 -25Z M7 -20 L37 -40 L27 -28Z',
      '#ebe4dc',
      0,
    );
  } else {
    shape(
      ctx,
      'M-61 -117 L-39 -91 L-33 -39 L-15 -29 L-44 -32 L-47 -22 L-22 -15 L-42 -13 L-46 -6 Q-2 5 45 -6 L38 -18 L8 -12 L42 -28 L45 -80 L22 -48 L34 -81 L53 -113 L27 -127Z',
      '#c3c8bd',
      0,
    );
  }
  ctx.save();
  ctx.clip(new Path2D('M-58 -136H58L46 -65L50 -7H-50L-46 -64Z'));
  // The captain's reference has the sash over his right shoulder.
  const mirrorSash = kit.captain ? face > 0 : face < 0;
  if (kit.river && mirrorSash) ctx.scale(-1, 1);
  shape(ctx, 'M-60 -4 L63 -139 L68 -103 L-38 5Z', sash, 0);
  shape(ctx, 'M-60 -4 L63 -139 L63 -132 L-56 0Z', kit.river ? '#ad1032' : dark, 0);
  if (kit.river) {
    shape(
      ctx,
      'M-49 -19 L-30 -13 L-38 -21 L-7 -31 L-28 -33 L-12 -51 L-4 -45 L28 -72 L-14 -29 L-27 -11 L-41 -4Z M24 -97 L54 -129 L36 -95 L39 -106Z',
      '#ae1531',
      0,
    );
    shape(ctx, 'M-18 -42 L11 -80 L-15 -53Z M9 -63 L33 -90 L21 -71Z', '#ff5e57', 0);
  }
  ctx.restore();
  shape(ctx, 'M-30 -139 L0 -102 L30 -139 L16 -148 H-16Z', sash, 2);
  shape(
    ctx,
    kit.river ? 'M-17 -170 H17 V-136 L0 -115 L-17 -136Z' : 'M-18 -154 H18 V-136 L0 -115 L-18 -136Z',
    shade,
    2,
  );
  if (kit.river) {
    shape(
      ctx,
      'M-22 -146 L-42 -114 L-22 -119 L-5 -101Z M22 -146 L42 -114 L22 -119 L5 -101Z',
      cream,
      1.7,
    );
    shape(ctx, 'M-36 -118 L-23 -140 L-33 -119Z M36 -118 L23 -140 L33 -119Z', sash, 0);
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
      if (kit.captain) {
        ctx.font = 'italic bold 24px Georgia, serif';
        ctx.strokeStyle = cream;
        ctx.lineWidth = 3;
        ctx.strokeText('Quilmes', 0, -59, 95);
        ctx.fillText('Quilmes', 0, -59, 95);
      }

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
 * @param {ReturnType<typeof import('./dribble.js').dribble>} [ball]
 * @param {{reach?:number, gloves?:boolean, airborne?:boolean,motion?:import("./roster.js").Motion,progress?:number}} [gesture] */
export function drawPlayer(ctx, angle, pose, expression, kit, ball, gesture = {}) {
  const { shirt: cream, shorts, shadow: dark } = kit;
  const { hip, legs, swing, breath, glance } = pose;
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
  if (!gesture.airborne) {
    const air = Math.min(...legs.map((l) => l.ankle.y)) - 18;
    ctx.fillStyle = `rgba(11,33,41,${0.48 - air / 240})`;
    ctx.beginPath();
    ctx.ellipse(16, 0, 104 - air * 0.38, 15 - air * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const ground = ball && project(ball.side, 0, ball.lead);
  if (ball && ground && ground.y < 0) drawBall(ctx, ball, angle, ground.x, ground.y, ground.scale);

  const strip = gesture.motion && kit.animations[gesture.motion];
  if (strip) {
    const { image, frames } = strip;
    const frame = Math.min(frames - 1, Math.floor((gesture.progress ?? 0) * frames));
    const width = image.naturalWidth / frames;
    const height = image.naturalHeight;
    // Feet on the same baseline as the procedural boots.
    const displayWidth = (500 * width) / height;
    if (sin < 0) ctx.scale(-1, 1);
    ctx.drawImage(
      image,
      frame * width,
      0,
      width,
      height,
      -displayWidth / 2,
      -500,
      displayWidth,
      500,
    );
    return finish();
  }
  const sway = 8 * glance;
  const parts = legs.map(({ side, knee, ankle, arm }) => {
    const spread = side * (42 * (1 - swing) + runningStance * swing);
    const top = project(side * 26, hip, 0);
    const joint = project(spread, knee.y, knee.z);
    const heel = project(spread, ankle.y, ankle.z);
    const shoulderHeight = hip + 119 + breath * 3;
    const shoulder = project(side * 55 + sway, shoulderHeight, lean * 120);
    // Rotate fixed-length arm segments. The elbow folds as the arm drives forward.
    const upper = arm * 0.97;
    const lower = 0.25 + 1.55 * swing + arm * 0.69;
    const elbowY = shoulderHeight - 78 * Math.cos(upper);
    const elbowZ = lean * 120 + 78 * Math.sin(upper);
    const elbow = project(side * (80 + breath * 4) + sway, elbowY, elbowZ);
    const wrist = project(
      side * (80 - 24 * swing + breath * 6) + sway,
      elbowY - 73 * Math.cos(lower),
      elbowZ + 73 * Math.sin(lower),
    );
    if (gesture.reach) {
      // Raise the arms in the frontal plane for a save or a celebration.
      const lift = gesture.reach;
      const spread = gesture.gloves ? 0.12 : 0.83;
      const angle = lift * (Math.PI - spread);
      const forearm = lift * (Math.PI + (gesture.gloves ? 0.6 : 0.04));
      const raisedElbow = project(
        side * (55 + 78 * Math.sin(angle)),
        shoulderHeight - 78 * Math.cos(angle),
        0,
      );
      const raisedWrist = project(
        side * (55 + 78 * Math.sin(angle) + 73 * Math.sin(forearm)),
        shoulderHeight - 78 * Math.cos(angle) - 73 * Math.cos(forearm),
        0,
      );
      return {
        side,
        top,
        joint,
        heel,
        ankle,
        knee,
        shoulder,
        elbow: raisedElbow,
        wrist: raisedWrist,
        arm,
      };
    }
    return { side, top, joint, heel, ankle, knee, shoulder, elbow, wrist, arm };
  });
  /** @param {Point} start @param {Point} end @param {number} radius @param {number} t */
  function bands(start, end, radius, t) {
    const center = between(start, end, t);
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(Math.atan2(end.y - start.y, end.x - start.x) - Math.PI / 2);
    // Foreshorten the three stripes with the limb as it points toward the camera.
    ctx.scale(radius / 20, Math.min(1, Math.hypot(end.x - start.x, end.y - start.y) / 60));
    for (const y of [-8, 0, 8]) {
      ctx.translate(0, y);
      shape(ctx, 'M-20 -2 Q0 2 20 -2 V2 Q0 6 -20 2Z', kit.sash, 0);
      ctx.translate(0, -y);
    }
    ctx.restore();
  }
  /** @param {typeof parts[number]} part */
  function leg({ top, joint, heel, ankle, side }) {
    const sock = between(joint, heel, 0.27);
    function shin() {
      limb(ctx, joint, heel, 20, 12, skin, shade);
      limb(ctx, sock, heel, 20, 12, cream, '#b9c3be');
      if (kit.river) bands(sock, heel, 19, 0.16);
      else
        for (const t of [0.04, 0.2]) trim(ctx, between(sock, heel, t), heel, 20 - t * 9, kit.sash);
      boot(ctx, heel, angle + side * 0.13, ankle.y - 18);
    }
    if (cos > 0.05) shin();
    limb(ctx, top, joint, 29, 21, skin, shade);
    const hem = between(top, joint, 0.55);
    if (kit.river) {
      ctx.save();
      ctx.translate(top.x, top.y);
      ctx.rotate(Math.atan2(hem.y - top.y, hem.x - top.x) - Math.PI / 2);
      const length = Math.hypot(hem.x - top.x, hem.y - top.y);
      ctx.scale(1, length / 64);
      shape(ctx, 'M-27 -5 Q-33 10 -31 30 L-34 55 Q-7 69 31 62 L29 46 L33 42 L26 -6Z', shorts, 2);
      shape(ctx, 'M-26 -3 L-20 28 L-10 13 L-20 46 L12 39 L28 51 L19 -3 L6 15 L7 -1Z', '#161628', 0);
      shape(ctx, 'M-21 1 L-19 23 L-12 6Z M3 4 L-6 32 L-5 12Z M20 7 L27 40 L20 33Z', '#48485a', 0);
      for (const y of [37, 45, 53]) {
        ctx.translate(0, y);
        shape(ctx, 'M-30 -2 Q-8 7 29 1 V5 Q-8 11 -30 2Z', kit.sash, 0);
        ctx.translate(0, -y);
      }
      if (side === 1 && cos > 0.3) {
        ctx.translate(0, 26);
        ctx.scale(cos, 1);
        ctx.fillStyle = cream;
        ctx.textAlign = 'center';
        ctx.font = '900 21px sans-serif';
        ctx.fillText(String(kit.player.number), 0, 6);
      }
      ctx.restore();
    } else limb(ctx, top, hem, 31, 30, shorts, dark);
    if (cos <= 0.05) shin();
  }
  /** @param {Point} a @param {Point} b @param {number} width @param {number} cuff */
  function sleeve(a, b, width, cuff) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
    const h = Math.hypot(b.x - a.x, b.y - a.y);
    shape(
      ctx,
      `M-${width} 0 Q0 ${-width * 1.65} ${width} 0 L${cuff + 2} ${h * 0.65} L${cuff + 6} ${h * 0.77} L${cuff} ${h + 4} Q0 ${h + 13} -${cuff} ${h + 3} L-${cuff + 4} ${h * 0.75} L-${cuff} ${h * 0.6}Z`,
      cream,
      2,
    );
    ctx.translate(0, h);
    ctx.scale(cuff / 19, Math.min(1, h / 50));
    shape(
      ctx,
      'M-18 2 L-21 -11 L-10 -6 L-17 -18 L6 -4 L17 -31 L14 -12 L23 -15 L18 3 Q0 11 -18 2Z M-15 -31 L-4 -19 L-17 -24Z',
      '#b7b6c4',
      0,
    );
    shape(ctx, 'M-19 -14 L-3 -2 L-8 -8Z M7 -2 L20 -14 L16 -6Z', '#817d92', 0);
    ctx.restore();
  }
  /** @param {typeof parts[number]} part */
  function arm({ shoulder, elbow, wrist, side }) {
    if (kit.river) {
      sleeve(shoulder, elbow, 24, 19);
      if (kit.captain && side === 1) {
        limb(
          ctx,
          between(shoulder, elbow, 0.31),
          between(shoulder, elbow, 0.68),
          23,
          21,
          ink,
          '#080a15',
        );
        for (const t of [0.36, 0.52, 0.68])
          trim(ctx, between(shoulder, elbow, t), elbow, 22, kit.sash);
      } else bands(shoulder, elbow, 20, 0.5);
      sleeve(elbow, wrist, 19, 12);
      trim(ctx, between(elbow, wrist, 0.9), wrist, 13, cream);
    } else {
      limb(ctx, shoulder, elbow, 20, 14, skin, shade);
      limb(ctx, shoulder, between(shoulder, elbow, 0.46), 25, 23, cream, '#c3c8bd');
      trim(ctx, between(shoulder, elbow, 0.54), elbow, 22, kit.sash);
      limb(ctx, elbow, wrist, 16, 11, skin, shade);
    }
    ctx.save();
    ctx.translate(wrist.x, wrist.y);
    ctx.scale(side, 1);
    if (gesture.gloves) {
      shape(
        ctx,
        'M-17 9 L-21 -9 L-14 -12 L-13 -27 Q-7 -34 -3 -28 Q4 -37 10 -28 Q20 -28 19 -11 L15 11Z',
        '#fffbdd',
        3,
      );
      shape(ctx, 'M-17 0 L16 -6 L15 11 L-16 10Z', '#00aeb3', 2);
      ctx.restore();
      return;
    }
    if (kit.river) ctx.scale(0.83, 0.83);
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
  const dip = kit.river ? legs[0].arm * 0.13 * cos + sway / 136 : 0;
  ctx.rotate(lean * sin + dip);
  ctx.scale(1 - 0.34 * Math.abs(sin), 1 + breath * 0.023);
  shirt(ctx, angle, kit);
  ctx.restore();
  arm(nearArm);
  const head = project(0, hip + 176 + breath * 3 - swing * 12, lean * 195);
  ctx.translate(head.x + dip * 136, head.y);
  ctx.rotate(sin * lean * 0.46);
  if (kit.portrait === 'luna') {
    ctx.translate(0, -16);
    ctx.scale(0.88, 0.88);
  }
  if (typeof kit.portrait !== 'string') {
    ctx.translate(0, -21);
    ctx.scale(0.79, 0.79);
    ctx.rotate(0.055 * glance);
  }
  portrait(ctx, angle + glance, expression, kit.portrait);
  finish();
  function finish() {
    ctx.restore();
    if (ball && ground && ground.y >= 0)
      drawBall(ctx, ball, angle, ground.x, ground.y, ground.scale);
  }
}
