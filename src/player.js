import { drawRunner } from './runnerSprites.js';
import { runningStance } from './gait.js';
/** @typedef {import('./appearances.js').Appearance} Kit */
import { drawBall } from './ball.js';
import { portrait } from './portrait.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {{x:number,y:number}} Point */
const ink = '#17192b';
const cream = '#fff4da';
const skin = '#ffca96';
const shade = '#dc865f';

/** @param {Context} ctx @param {string} path @param {string} color @param {number} [width] */
function shape(ctx, path, color, width = 2.1) {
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
  // Round the muscle belly before tapering into the next joint.
  const belly = start * 1.18;
  shape(
    ctx,
    `M-${start} 0 C${-start} ${-1.34 * start} ${start} ${-1.34 * start} ${start} 0
    C${belly} ${h * 0.38} ${end} ${h * 0.7} ${end} ${h}
    C${end} ${h + 1.3 * end} ${-end} ${h + 1.3 * end} ${-end} ${h}
    C${-end} ${h * 0.72} ${-belly} ${h * 0.3} ${-start} 0Z`,
    color,
  );
  shape(
    ctx,
    `M${start - 1} 0 Q${belly - 1} ${h * 0.25} ${end - 1} ${h}
    Q${end * 0.6} ${h + end} ${-end * 0.6} ${h + end * 0.6}
    Q${end * 0.8} ${h * 0.95} ${start * 0.54} ${h * 0.49}
    L${start * 0.32} ${h * 0.6} Q${start * 0.9} ${h * 0.28} ${start - 1} 0Z`,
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
  // In a front view the laces face the camera and the toe overlaps the instep.
  if (profile < 0.5) {
    if (Math.cos(angle) < 0) {
      shape(ctx, 'M-14 -10 Q0 -5 14 -10 L16 9 Q15 17 0 16 Q-16 17 -16 9Z', '#262538');
      shape(ctx, 'M-13 -5 Q0 1 13 -5 L13 0 Q0 6 -13 0Z', cream, 0);
    } else {
      ctx.scale(1 + 0.35 * profile, 1);
      shape(
        ctx,
        'M-14 -12 Q-7 -8 0 -16 Q6 -20 12 -12 Q15 -6 23 0 C35 8 28 16 14 16 L-8 15 Q-18 14 -16 4Z',
        '#212234',
        2.2,
      );
      shape(ctx, 'M-13 -8 L-6 -6 L5 7 L-12 10Z M2 -13 Q10 -14 15 -4 L9 -5Z', '#4a4d60', 0);
      shape(ctx, 'M-12 -5 L-8 -4 L-3 6 L-7 7Z M-6 -4 L-2 -4 L3 5 L0 6Z', cream, 0);
      const laces = new Path2D('M-1 -9 L9 -11 M1 -5 L12 -8 M4 -1 L15 -4');
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.stroke(laces);
      ctx.strokeStyle = '#e8e2d9';
      ctx.lineWidth = 1.8;
      ctx.stroke(laces);
      shape(ctx, 'M4 7 Q12 -3 22 2 Q28 5 26 8 Q22 4 15 5Z', '#54576a', 0);
      shape(ctx, 'M-14 9 Q19 15 28 8 Q27 14 15 14 L-10 13Z', '#b1b4c2', 0);
    }
  } else {
    ctx.scale(0.82 + 0.28 * profile, 1);
    shape(
      ctx,
      'M-16 -10 Q-8 -6 3 -15 Q12 -14 18 -6 Q23 -2 33 0 C47 2 44 14 33 15 Q23 18 9 14 Q-4 16 -15 14 Q-19 8 -16 -10Z',
      '#212234',
    );
    shape(ctx, 'M-14 -5 L6 -10 L30 2 L10 0 L-13 8Z', '#45516a', 0);
    shape(
      ctx,
      'M-10 6 L0 -5 L5 -4 L-5 7 M-2 7 L7 -3 L12 -2 L3 8 M6 8 L15 -1 L20 0 L11 9',
      cream,
      0,
    );
    shape(ctx, 'M-15 10 Q24 15 41 8 Q39 16 18 14 L-14 13Z', '#b4b4bb', 0);
  }
  ctx.fillStyle = ink;
  for (const x of profile < 0.5 ? [-10, 7, Math.cos(angle) > 0 ? 19 : 0] : [-11, 1, 21, 32]) {
    ctx.beginPath();
    ctx.ellipse(x, 15, 3, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** @param {Context} ctx @param {number} angle @param {Kit} kit */
function shirt(ctx, angle, kit) {
  const keeper = kit.river97 === 'keeper';
  const face = Math.cos(angle);
  const { shirt: cream, sash, shadow: dark } = kit;
  shape(
    ctx,
    'M-22 -141 C-48 -139 -65 -132 -67 -112 C-66 -87 -48 -76 -46 -51 Q-50 -39 -47 -33 Q-56 -22 -47 -19 L-51 -9 Q-44 4 0 1 Q40 3 50 -6 L45 -18 Q54 -23 46 -35 Q51 -44 46 -53 C50 -78 68 -91 66 -115 Q62 -137 22 -141Z',
    cream,
  );
  shape(
    ctx,
    'M-65 -116 Q-60 -83 -21 -69 Q-36 -72 -48 -79 Q-44 -54 -19 -43 L-39 -48 Q-31 -34 -4 -28 Q-32 -30 -45 -39 Q-46 -19 -14 -17 L-35 -14 Q-7 -5 39 -18 Q25 -13 4 -9 L43 -11 Q8 8 -48 -9 L-43 -20 Q-53 -24 -44 -33 Q-41 -64 -58 -89Z M63 -113 Q60 -84 30 -71 L47 -75 Q46 -55 23 -38 L39 -46 L26 -29 Q50 -40 44 -55Z',
    kit.fold,
    0,
  );
  shape(
    ctx,
    'M-45 -29 Q-32 -19 -10 -20 Q-34 -16 -45 -29 M13 -14 Q35 -21 44 -31 Q38 -20 13 -14',
    dark,
    0,
  );
  ctx.save();
  ctx.clip(new Path2D('M-58 -136H58L46 -65L50 -7H-50L-46 -64Z'));
  // The 1997 reference shirts have the sash over his right shoulder.
  const mirrorSash = kit.river97 ? face > 0 : face < 0;
  if (kit.river && mirrorSash) ctx.scale(-1, 1);
  if (keeper) {
    shape(ctx, 'M-24 -138 L-56 -95 L-56 -100Z M24 -138 L56 -95 L56 -100Z', '#fff5ed', 0);
  } else if (kit.band) {
    // Boca's horizontal band wraps the chest, with one hard shadow tone along its base.
    shape(ctx, 'M-60 -80 H60 V-48 H-60Z', sash, 0);
    shape(ctx, 'M-60 -54 H60 V-48 H-60Z', '#cf9a07', 0);
  } else {
    shape(ctx, 'M-60 -4 L63 -139 L68 -103 L-38 5Z', sash, 0);
    shape(ctx, 'M-60 -4 L63 -139 L63 -132 L-56 0Z', kit.river ? '#ad1032' : dark, 0);
  }
  if (kit.river && !keeper) {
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
  if (keeper) {
    shape(ctx, 'M-23 -149 Q0 -136 23 -149 L26 -131 Q0 -115 -26 -131Z', kit.fold, 2);
  } else if (kit.river) {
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
      shape(ctx, 'M16 -105 H36 V-95 Q35 -87 26 -83 Q17 -87 16 -95Z', keeper ? '#fff' : cream, 1.6);
      shape(ctx, 'M17 -104 H22 L35 -94 L32 -90 L17 -99Z', sash, 0);
      ctx.textAlign = 'center';
      ctx.fillStyle = ink;
      ctx.font = 'bold 7px sans-serif';
      ctx.fillText('CARP', 26, -94);
      if (kit.river97) {
        ctx.font = 'italic bold 24px Georgia, serif';
        if (keeper) ctx.fillStyle = '#fff5ed';
        ctx.strokeStyle = cream;
        ctx.lineWidth = 3;
        ctx.strokeText('Quilmes', 0, -59, 95);
        ctx.fillText('Quilmes', 0, -59, 95);
      }

      ctx.restore();
      return;
    }
    ctx.textAlign = 'center';
    if (kit.band && face > 0) {
      // The 2000 shirt carries the sponsor on the band instead of a front number.
      ctx.font = 'italic bold 23px Georgia, serif';
      ctx.fillStyle = ink;
      ctx.fillText('Quilmes', 0, -57, 92);
      ctx.restore();
      return;
    }
    ctx.font = kit.river ? '900 61px sans-serif' : '900 43px sans-serif';
    // Boca's gold back number sits above the band so it doesn't merge with it.
    const baseline = kit.band ? -83 : -56;
    ctx.strokeStyle = kit.band ? dark : cream;
    ctx.lineWidth = 5;
    const number = String(kit.player.number);
    ctx.strokeText(number, 0, baseline);
    ctx.fillStyle = kit.band ? sash : dark;
    ctx.fillText(number, 0, baseline);
    ctx.restore();
  }
}

/** @param {Context} ctx @param {number} angle @param {ReturnType<typeof import('./gait.js').gait>} pose
 * @param {string} expression @param {Kit} kit
 * @param {ReturnType<typeof import('./dribble.js').dribble>} [ball]
 * @param {{reach?:number, throwProgress?:number, gloves?:boolean, airborne?:boolean,motion?:import("./roster.js").Motion,progress?:number}} [gesture] */
export function drawPlayer(ctx, angle, pose, expression, kit, ball, gesture = {}) {
  const keeper = kit.river97 === 'keeper';
  const { shirt: cream, shorts, shadow: dark } = kit;
  const { hip, legs, swing, breath, strideHeight } = pose;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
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
  if (!gesture.airborne) {
    ctx.fillStyle = `rgba(11,33,41,${0.48 - air / 240})`;
    ctx.beginPath();
    ctx.ellipse(16, 0, 104 - air * 0.38, 15 - air * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const ground = ball && project(ball.side, 0, ball.lead);
  if (ball && ground && ground.y < 0) drawBall(ctx, ball, angle, ground.x, ground.y, ground.scale);

  // The shared pass strip is a foot kick. Keeper throws use the arm pose below.
  const strip =
    gesture.throwProgress === undefined && gesture.motion && kit.animations[gesture.motion];
  if (strip && (strip.view !== 'side' || Math.abs(cos) < 0.1)) {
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
  if (
    kit.runner &&
    (gesture.motion === 'run' ||
      gesture.motion === 'idle' ||
      gesture.motion === 'dribble' ||
      gesture.motion === 'receive')
  ) {
    if (drawRunner(ctx, kit.runner, angle, pose, air)) return finish();
  }
  const { shoulders, torso, muscle } = kit.body;
  const lean = swing * 0.35;
  // The leading shoulder drops as the opposite knee comes forward.
  const roll = legs[1].arm * 0.18 * cos;
  const tilt = lean * sin + roll;
  const chestHeight = 119 * torso * (1 - 0.11 * swing) + breath * 3;
  const shoulderWidth = 54 * shoulders;
  const chestX = Math.sin(tilt) * chestHeight;
  const chestY = hip + Math.cos(tilt) * chestHeight;
  const parts = legs.map(({ side, knee, ankle, arm }) => {
    const spread = side * (42 * (1 - swing) + runningStance * swing);
    const top = project(side * 26, hip, 0);
    const joint = project(spread + side * 6 * swing, knee.y, knee.z);
    // Let the recovering boot arc outside the thigh. Keep the contact path unchanged.
    const recovery = Math.max(0, -ankle.z / 149) * Math.max(0, (ankle.y - 18) / 157);
    const heel = project(spread + side * 31 * recovery, ankle.y, ankle.z);
    const shoulderHeight = chestY - side * shoulderWidth * Math.sin(roll);
    const shoulderZ = lean * chestHeight + 25 * arm;
    const shoulder = project(side * shoulderWidth + chestX * cos, shoulderHeight, shoulderZ);
    // Rotate fixed-length arm segments, as angles from hanging straight down. The elbow
    // keeps a near right angle, so the fist rises to the chin in front and passes the hip
    // behind. Swing the near arm underhand, with the forearm leading the release.
    const throwing = gesture.throwProgress !== undefined && side === -1;
    const swingAngle = throwing ? -1.1 + 2.6 * Math.min(1, (gesture.throwProgress ?? 0) / 0.72) : 0;
    const upper = throwing ? swingAngle : arm * 1.05;
    const lower = throwing ? swingAngle + 0.48 : upper + 0.25 + 1.25 * swing + 0.05 * arm;
    const elbowY = shoulderHeight - 78 * Math.cos(upper);
    const elbowZ = shoulderZ + 78 * Math.sin(upper);
    const outside = shoulderWidth + 21 + 21 * swing + breath * 4;
    const drive = Math.max(0, arm);
    const elbow = project(side * outside + chestX * 0.3 * cos, elbowY, elbowZ);
    const wrist = project(
      side * (outside - 9 * swing - 64 * drive ** 1.4) + chestX * 0.45 * cos,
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
        side * (shoulderWidth + 78 * Math.sin(angle)),
        shoulderHeight - 78 * Math.cos(angle),
        0,
      );
      const raisedWrist = project(
        side * (shoulderWidth + 78 * Math.sin(angle) + 73 * Math.sin(forearm)),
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
    const sock = between(joint, heel, 0.24);
    function shin() {
      limb(ctx, joint, sock, 18, 19, skin, shade);
      // Shape the calf in shin-local coordinates, tapering into the boot.
      ctx.save();
      ctx.translate(sock.x, sock.y);
      ctx.rotate(Math.atan2(heel.y - sock.y, heel.x - sock.x) - Math.PI / 2);
      ctx.scale(1, Math.hypot(heel.x - sock.x, heel.y - sock.y) / 80);
      shape(
        ctx,
        'M-20 0 Q0 5 20 0 C25 30 11 50 12 68 L14 74 L11 81 H-12 L-13 73 L-11 68 C-12 49 -24 32 -20 0Z',
        keeper ? '#fff5ed' : cream,
        2.2,
      );
      shape(
        ctx,
        'M18 7 Q20 29 11 55 L10 68 L-3 73 L8 63 L2 39 L11 47Z M-11 62 L-1 68 L-10 66Z',
        keeper ? '#c3b5bd' : kit.fold,
        0,
      );
      ctx.restore();
      if (kit.river) bands(sock, heel, 19, 0.16);
      else
        for (const t of [0.04, 0.2]) trim(ctx, between(sock, heel, t), heel, 20 - t * 9, kit.sash);
      boot(ctx, heel, angle + side * 0.13, ankle.y - 18);
    }
    if (cos > 0.05) shin();
    const thigh = 27 * muscle * joint.scale;
    limb(ctx, top, joint, thigh, 18 * joint.scale, skin, shade);
    if (cos > 0.05 && Math.hypot(joint.x - heel.x, joint.y - heel.y) > 65) {
      // Join the kneecap to the exposed shin without a line across the joint.
      ctx.save();
      ctx.translate(joint.x, joint.y);
      ctx.rotate(Math.atan2(heel.y - joint.y, heel.x - joint.x) - Math.PI / 2);
      shape(ctx, 'M-16 -5 Q-3 -11 16 -3 L16 15 Q0 21 -16 15Z', skin, 0);
      shape(ctx, 'M16 -6 Q13 12 4 12 L-5 9 Q7 19 16 15Z M-12 -4 Q-8 -1 -3 -1 L-10 0Z', shade, 0);
      ctx.restore();
    }
    const hem = between(top, joint, 0.46);
    if (kit.river) {
      ctx.save();
      ctx.translate(top.x, top.y);
      ctx.rotate(Math.atan2(hem.y - top.y, hem.x - top.x) - Math.PI / 2);
      const length = Math.hypot(hem.x - top.x, hem.y - top.y);
      ctx.scale(muscle, Math.max(0.42, length / 64));
      shape(
        ctx,
        'M-27 -7 Q-33 13 -31 30 Q-35 45 -34 55 Q-12 72 31 62 Q26 51 32 42 Q27 14 26 -6Z',
        shorts,
        2,
      );
      shape(
        ctx,
        'M-26 -3 Q-23 15 -28 35 L-13 13 Q-19 36 -26 46 Q1 33 28 51 Q21 33 24 7 Q14 24 4 29 L7 -1Z',
        '#161628',
        0,
      );
      shape(ctx, 'M-21 1 L-19 23 L-12 6Z M3 4 L-6 32 L-5 12Z M20 7 L27 40 L20 33Z', '#48485a', 0);
      if (!keeper)
        for (const y of [37, 45, 53]) {
          ctx.translate(0, y);
          shape(ctx, 'M-30 -2 Q-8 7 29 1 V5 Q-8 11 -30 2Z', kit.sash, 0);
          ctx.translate(0, -y);
        }
      if (side === 1 && cos > 0.3) {
        ctx.translate(0, 26);
        ctx.scale(cos, 1);
        ctx.fillStyle = keeper ? '#fff5ed' : cream;
        ctx.textAlign = 'center';
        ctx.font = '900 21px sans-serif';
        ctx.fillText(String(kit.player.number), 0, 6);
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(top.x, top.y);
      ctx.rotate(Math.atan2(hem.y - top.y, hem.x - top.x) - Math.PI / 2);
      ctx.scale(muscle, Math.max(0.45, Math.hypot(hem.x - top.x, hem.y - top.y) / 52));
      shape(ctx, 'M-27 -8 Q-29 29 -34 48 Q-8 61 32 50 L28 29 L30 24 L25 -8Z', shorts);
      shape(
        ctx,
        'M-27 2 Q-18 30 -32 47 Q-5 30 27 47 Q18 36 20 19 L10 33 L12 14 Q-7 35 -27 2',
        dark,
        0,
      );
      ctx.restore();
    }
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
      `M-${width} 0 C-${width} ${-width * 1.32} ${width} ${-width * 1.32} ${width} 0 Q${cuff + 6} ${h * 0.52} ${cuff} ${h + 4} Q0 ${h + 13} -${cuff} ${h + 3} Q-${cuff + 6} ${h * 0.66} -${width} 0Z`,
      cream,
      2,
    );
    ctx.translate(0, h);
    ctx.scale(cuff / 19, Math.min(1, h / 50));
    shape(
      ctx,
      'M-18 2 L-20 -11 L-10 -6 Q-19 -20 -16 -38 Q-12 -15 6 -5 Q16 -17 17 -34 L14 -12 L20 -15 L18 3 Q0 11 -18 2Z M-15 -32 Q-10 -24 -4 -19 L-15 -24Z',
      kit.fold,
      0,
    );
    shape(ctx, 'M-19 -14 L-3 -2 L-8 -8Z M7 -2 L20 -14 L16 -6Z', '#817d92', 0);
    ctx.restore();
  }
  /** @param {typeof parts[number]} part */
  function arm({ shoulder, elbow, wrist, side }) {
    const size = muscle * elbow.scale;
    const forearm = 16 * size;
    if (kit.river && kit.river97 !== 'short' && !keeper) {
      sleeve(shoulder, elbow, 24 * size, 19 * size);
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
      sleeve(elbow, wrist, 19 * size, 12 * wrist.scale);
      trim(ctx, between(elbow, wrist, 0.9), wrist, 13, cream);
    } else {
      limb(ctx, shoulder, elbow, 19 * size, forearm, skin, shade);
      sleeve(shoulder, between(shoulder, elbow, 0.52), 24 * size, 21 * size);
      trim(ctx, between(shoulder, elbow, 0.51), elbow, 21 * size, kit.sash);
      limb(ctx, elbow, wrist, forearm, 10 * wrist.scale, skin, shade);
      // Bridge the upper arm and forearm, leaving the outer elbow contour intact.
      ctx.save();
      ctx.translate(elbow.x, elbow.y);
      ctx.rotate(Math.atan2(elbow.y - shoulder.y, elbow.x - shoulder.x) - Math.PI / 2);
      ctx.scale(forearm / 16, forearm / 16);
      shape(ctx, 'M-14 -20 Q-3 -13 13 -22 L14 2 Q12 14 0 14 Q-14 13 -14 0Z', skin, 0);
      shape(
        ctx,
        'M-11 8 Q4 19 14 -2 Q13 10 4 14 Q-6 16 -11 8 M-9 5 L-6 10 L-7 5 M-5 7 L-3 11 L-3 8',
        shade,
        0,
      );
      ctx.restore();
      if (kit.river)
        for (const t of [0.79, 0.87, 0.95])
          trim(ctx, between(elbow, wrist, t), wrist, 12 * wrist.scale, cream);
    }
    ctx.save();
    ctx.translate(wrist.x, wrist.y);
    ctx.scale(side, 1);
    if (gesture.gloves || keeper) {
      shape(
        ctx,
        'M-17 9 L-21 -9 L-14 -12 L-13 -27 Q-7 -34 -3 -28 Q4 -37 10 -28 Q20 -28 19 -11 L15 11Z',
        '#fffbdd',
        3,
      );
      shape(ctx, 'M-17 0 L16 -6 L15 11 L-16 10Z', keeper ? kit.sash : '#00aeb3', 2);
      ctx.restore();
      return;
    }
    const fist = wrist.scale * (0.92 + 0.18 * swing);
    ctx.scale(fist, fist);
    ctx.rotate(-0.22 * swing);
    shape(
      ctx,
      'M-12 -12 Q-12 -19 -5 -19 L8 -18 Q16 -17 16 -9 L16 6 Q16 15 6 16 L-8 15 Q-15 14 -14 7 Q-19 3 -15 -2 Q-19 -8 -12 -12Z',
      skin,
      1.9,
    );
    shape(ctx, 'M14 -10 Q14 9 4 10 L-12 8 Q-12 15 -5 14 L8 15 Q16 13 14 -10Z', shade, 0);
    shape(
      ctx,
      'M-12 -11 Q-5 -13 5 -10 Q-5 -11 -12 -9Z M-15 -3 Q-6 -6 4 -3 Q-6 -4 -15 -1Z M-14 5 Q-4 2 4 5 Q-6 4 -14 7Z',
      ink,
      0,
    );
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
  ctx.rotate(tilt);
  ctx.scale(shoulders * (1 - 0.34 * Math.abs(sin)), chestHeight / 119);
  shirt(ctx, angle, kit);
  ctx.restore();
  arm(nearArm);
  if (gesture.throwProgress !== undefined) {
    // Keep the ball against the glove until release, then arc it into the flight shot.
    const flight = Math.max(0, (gesture.throwProgress - 0.62) / 0.38);
    const x = nearArm.wrist.x + 30 + flight * 780;
    const lift = -nearArm.wrist.y - 20 + 100 * flight - 180 * flight ** 2;
    drawBall(ctx, { side: 0, lead: 0, roll: flight * 6, lift }, angle, x, 0, 1);
  }
  // Follow the collar but keep the gaze steadier than the shoulders.
  const neckHeight = strideHeight + 176 * torso - swing * 24;
  const head = project(0, neckHeight, lean * 176);
  ctx.translate(head.x + roll * 124, head.y);
  ctx.rotate(tilt * 0.48);
  ctx.scale(head.scale, head.scale);
  if (kit.portrait === 'luna') {
    ctx.translate(0, -16);
    ctx.scale(0.88, 0.88);
  }
  if (typeof kit.portrait !== 'string') {
    ctx.translate(0, -21);
    ctx.scale(0.79, 0.79);
  }
  portrait(ctx, angle, expression, kit.portrait);
  finish();
  function finish() {
    ctx.restore();
    if (ball && ground && ground.y >= 0)
      drawBall(ctx, ball, angle, ground.x, ground.y, ground.scale);
  }
}
