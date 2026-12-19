import { portrait } from './portrait.js';
import { drawPass } from './passArt.js';
import { drawBall } from './ball.js';
import { drawPlayer } from './player.js';
import { drawPossessionArt } from './runnerSprites.js';
import { gait, touchPhase } from './gait.js';
import { topSpeed } from './scroll.js';
import { dribble, radius } from './dribble.js';
import { celebrateMs } from './director.js';

// How long the drawn celebration strip and its confetti take to play once.
const celebrationStripMs = 1150;

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */
/** @typedef {NonNullable<ReturnType<typeof import('./director.js').playback>['frame']>} Frame */
const ink = '#101932';
const gold = '#ffcf53';
const side = Math.PI / 2;
// Every scene but the carry closes with an ink wipe over its last 8%.
const wipeStart = 0.92;

/** Where cinema.js shows a Phaser shooter over the canvas, in canvas pixels.
 * @typedef {{strips:NonNullable<Kit['shotAnimation']>, x:number, y:number, scale:number}} ShooterSprite */

/** @param {number} t */
function clamp(t) {
  return Math.min(1, Math.max(0, t));
}
/** @param {number} t */
function ease(t) {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
}

/** @param {Context} ctx @param {number} x @param {number} y @param {number} scale @param {number} spin */
function football(ctx, x, y, scale, spin) {
  const lift = 510 - y - radius * scale;
  drawBall(ctx, { lead: 0, side: 0, lift, roll: spin }, side, x, 510, scale);
}

/** @param {Context} ctx @param {number} x @param {number} y @param {number} t */
function impact(ctx, x, y, t) {
  if (t < 0 || t > 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 1 - t;
  ctx.fillStyle = '#fff7ba';
  ctx.beginPath();
  for (let i = 0; i < 32; i++) {
    const r = (i % 2 ? 44 : 120 + ((i * 37) % 75)) * (0.4 + t);
    ctx.lineTo(Math.cos((i * Math.PI) / 16) * r, Math.sin((i * Math.PI) / 16) * r);
  }
  ctx.fill();
  ctx.restore();
}

/** @param {Context} ctx @param {number} t @param {string} color */
function streaks(ctx, t, color) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 592);
  gradient.addColorStop(0, ink);
  gradient.addColorStop(0.55, color);
  gradient.addColorStop(1, ink);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 592);
  ctx.save();
  ctx.transform(1, -0.14, 0, 1, 0, 0);
  for (let i = 0; i < 120; i++) {
    const x = 1280 - ((i * 473 + t * 3000) % 2260);
    const y = (i * i * 11 + i * 7) % 800;
    ctx.fillStyle = i % 4 ? '#ffffff42' : '#ffe998a0';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 200 + (i % 9) * 90, y - 1);
    ctx.lineTo(x + 50, y + 1 + (i % 5));
    ctx.fill();
  }
  ctx.restore();
}

/** @param {Context} ctx @param {Kit} kit @param {number} x @param {number} y
 * @param {number} direction @param {number} phase @param {number} scale
 * @param {{motion:import("./roster.js").Motion,progress:number,throwProgress?:number,kick?:number, slide?:number, tilt?:number, jump?:number, reach?:number, gloves?:boolean}} movement */
function actor(ctx, kit, x, y, direction, phase, scale, movement) {
  const { kick, slide = 0, tilt = 0, jump = 0, reach = 0, gloves = false } = movement;
  const drawnSave =
    (movement.motion === 'save' || movement.motion === 'punch') &&
    kit.animations[movement.motion]?.view === 'side';
  const drawnTackle =
    movement.motion === 'tackle' &&
    kit.animations.tackle?.view === 'side' &&
    Math.abs(Math.cos(direction)) < 0.1;
  const pose = gait(phase % 1, gloves ? 0 : topSpeed, 0);
  if (kick !== undefined) {
    // Rotate the thigh and shin in sequence, keeping the support boot planted.
    const thigh = -0.65 + 2.1 * ease(kick / 0.86);
    const shin = -1.8 + 3.1 * ease((kick - 0.15) / 0.85);
    const leg = pose.legs[0];
    leg.knee = { y: pose.hip - 112 * Math.cos(thigh), z: 112 * Math.sin(thigh) };
    leg.ankle = { y: leg.knee.y - 112 * Math.cos(shin), z: leg.knee.z + 112 * Math.sin(shin) };
  }
  if (slide > 0 && !drawnTackle) {
    // Extend the lead boot along the turf and tuck the trailing leg as the hip drops.
    for (const leg of pose.legs) {
      const lead = leg.side === 1;
      const thigh = lead ? 0.34 : 0.91;
      const shin = lead ? 0.21 : -0.43;
      const kneeY = pose.hip - 112 * Math.cos(thigh);
      const kneeZ = 112 * Math.sin(thigh);
      leg.knee.y += (kneeY - leg.knee.y) * slide;
      leg.knee.z += (kneeZ - leg.knee.z) * slide;
      leg.ankle.y += (kneeY - 112 * Math.cos(shin) - leg.ankle.y) * slide;
      leg.ankle.z += (kneeZ + 112 * Math.sin(shin) - leg.ankle.z) * slide;
    }
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (!drawnSave) {
    ctx.fillStyle = '#09173059';
    ctx.beginPath();
    ctx.ellipse(0, 0, 108, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!drawnTackle && !drawnSave) {
    ctx.translate(0, -pose.hip - jump);
    ctx.rotate(tilt);
    ctx.translate(0, pose.hip);
  }
  drawPlayer(ctx, direction, pose, reach && !gloves ? 'Calling' : 'Focused', kit, undefined, {
    reach,
    gloves,
    throwProgress: movement.throwProgress,
    airborne: true,
    motion: movement.motion,
    progress: movement.progress,
  });
  ctx.restore();
}

/** @param {Context} ctx @param {Kit} kit @param {Kit} rival @param {number} t */
function faceoff(ctx, kit, rival, t) {
  const split = new Path2D('M754 0L618 236L711 204L542 592');
  const left = new Path2D(split);
  left.lineTo(0, 592);
  left.lineTo(0, 0);
  left.closePath();
  const right = new Path2D(split);
  right.lineTo(1280, 592);
  right.lineTo(1280, 0);
  right.closePath();
  ctx.save();
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1280, 592);
  // The two panels rush together, then the camera pushes in on the eyes.
  for (const [i, player] of [kit, rival].entries()) {
    const sign = i ? -1 : 1;
    const enter = ease((t - i * 0.09) / 0.24);
    ctx.save();
    ctx.clip(i ? right : left);
    ctx.translate(i ? 956 : 324, 296);
    ctx.rotate(-sign * 0.1);
    ctx.translate(-sign * 580 * (1 - enter), 0);
    const zoom = (typeof player.portrait === 'string' ? 11 : 9) + 2.8 * t;
    ctx.scale(zoom, zoom);
    ctx.translate(-sign * 6, -6);
    portrait(ctx, sign * 0.37, 'Focused', player.portrait);
    ctx.restore();

    ctx.save();
    ctx.clip(i ? right : left);
    const shade = ctx.createLinearGradient(0, 48, 0, 544);
    const color = i ? '#006bff' : '#ef2b0a';
    shade.addColorStop(0, color);
    shade.addColorStop(0.39, color + '00');
    shade.addColorStop(0.62, color + '00');
    shade.addColorStop(1, color);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1280, 592);
    ctx.restore();
  }
  // Black ink borders keep both expressions legible on narrow screens.
  ctx.fillStyle = ink;
  ctx.fill(new Path2D('M0 0H1280V124L640 54L0 124Z M0 467L640 540L1280 467V592H0Z'));
  const strike = ease((t - 0.22) / 0.14);
  ctx.lineJoin = 'miter';
  ctx.lineWidth = 38;
  ctx.strokeStyle = ink;
  ctx.stroke(split);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1280, 592 * strike);
  ctx.clip();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 19;
  ctx.stroke(split);
  ctx.strokeStyle = '#fffff1';
  ctx.lineWidth = 8;
  ctx.stroke(split);
  ctx.restore();

  const flare = Math.sin(Math.PI * clamp((t - 0.3) / 0.62));
  ctx.translate(649, 240);
  ctx.globalAlpha = flare;
  for (let i = 0; i < 46; i++) {
    ctx.rotate(2.4);
    const r = (80 + ((i * 73) % 520)) * (t - 0.3) * 2;
    ctx.fillStyle = i % 3 ? '#fffce7' : gold;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(r + 20, -4);
    ctx.lineTo(r + 64 + (i % 5) * 14, 0);
    ctx.lineTo(r + 19, 3);
    ctx.fill();
  }
  ctx.restore();
}

/** A front view keeps the ball on the same stride as the live runner.
 * @param {Context} ctx @param {Kit} kit @param {number} seconds
 * @param {number} scale @param {number} angle */
function carry(ctx, kit, seconds, scale, angle) {
  const metres = seconds * topSpeed;
  const pose = gait((touchPhase + metres / kit.strideMetres) % 1, topSpeed, seconds);
  // Keep the camera's lateral move while using the same front view as live play.
  const dribbleStrip = kit.animations.dribble;
  const facing = kit.runner && (!dribbleStrip || dribbleStrip.view === 'side') ? 0 : angle;
  ctx.save();
  ctx.translate(640 + 140 * angle, 516);
  ctx.scale(scale, scale);
  if (kit.possessionArt) {
    drawPossessionArt(ctx, kit.possessionArt, 'carry', pose.phase);
    ctx.restore();
    return;
  }
  drawPlayer(ctx, facing, pose, 'Focused', kit, dribble(pose, metres), {
    motion: 'dribble',
    progress: pose.phase,
  });
  ctx.restore();
}

/** @param {Context} ctx @param {Kit} kit @param {Kit} rival @param {Frame} frame
 * @param {HTMLImageElement} sky */
function duel(ctx, kit, rival, frame, sky) {
  const t = frame.progress;
  const drawnTackle = rival.animations.tackle?.view === 'side';
  // Look past the challenger as the carrier sells a move to the left.
  if (t < 0.3) {
    const approach = t / 0.3;
    ctx.save();
    const facing = drawnTackle && rival.runner ? -side : Math.PI + 0.48;
    actor(ctx, rival, 1370 - 435 * ease(approach), 815, facing, approach, 1.42, {
      motion: 'run',
      progress: approach,
    });
    // Tint the completed silhouette once instead of filtering every limb and outline.
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#050a21ed';
    ctx.fillRect(0, 0, 1280, 592);
    ctx.restore();
    carry(
      ctx,
      kit,
      frame.motionSeconds,
      0.73 + approach * 0.23,
      -0.45 * Math.sin(Math.PI * approach),
    );
    return;
  }

  // Hold the meeting of the boots for a few frames before the players separate.
  const u = clamp((t - 0.3) / 0.31);
  const exit = clamp((t - 0.67) / 0.33);
  const lost = frame.lastDuel && frame.outcome === 'Tackled';
  const loose = frame.lastDuel && frame.outcome === 'Loose ball';
  const clear = !lost && !loose;
  const grounded = kit.animations.dribble?.view === 'side';
  const jump = clear && !grounded ? Math.sin(Math.PI * clamp((u + exit - 0.73) / 1.04)) : 0;
  const x = 195 + 307 * u + (clear ? 455 : 62) * exit;
  const opponentX = 1130 - 300 * u - 440 * exit;
  const slide = ease((u - 0.26) / 0.74);
  const phase = touchPhase + u + exit;

  ctx.save();
  ctx.drawImage(sky, -200 * (u + exit), -86, 1700, 790);
  ctx.translate(640, 390);
  ctx.rotate(-0.12 + 0.06 * exit);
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
  for (let i = 0; i < 38; i++) {
    const y = 36 + ((i * 109) % 560);
    const start = 1400 - ((i * 239 + (u + exit) * 820) % 1850);
    ctx.fillStyle = y < 298 ? '#fffce5aa' : '#e8ff9899';
    ctx.beginPath();
    ctx.moveTo(start, y);
    ctx.lineTo(start + 150 + (i % 6) * 66, y - 2);
    ctx.lineTo(start + 80, y + 3);
    ctx.fill();
  }

  const runner = {
    motion: /** @type {const} */ ('dribble'),
    progress: grounded ? (t - 0.3) / 0.7 : t,
    jump: jump * 120,
    tilt: clear ? 0.08 * exit : -0.46 * ease(exit),
  };
  if (frame.technique) {
    ctx.save();
    for (let ghost = 3; ghost > 0; ghost--) {
      ctx.globalAlpha = 0.12 * (4 - ghost);
      actor(ctx, kit, x - ghost * 60, 490, side, phase - ghost * 0.06, 0.82, runner);
    }
    ctx.restore();
  }
  actor(ctx, rival, opponentX, 509, -side, u + exit, 0.84, {
    motion: 'tackle',
    progress: drawnTackle ? (t - 0.3) / 0.7 : t,
    tilt: slide * 0.97,
    slide,
    jump: -slide * 143,
  });

  actor(ctx, kit, x, 490, side, phase, 0.82, runner);

  const contactX = 666;
  const ballX = contactX - 307 * (1 - u) + (lost ? -440 : loose ? 555 : 455) * exit;
  const lift = jump * 182 + (loose ? 68 * Math.sin(exit * Math.PI) : 0);
  const ground = 490 + (lost ? 19 * exit : 0);
  impact(ctx, contactX, 457 - lift, (t - 0.61) / 0.16);
  drawBall(
    ctx,
    { lead: 0, side: 0, lift, roll: (ballX - contactX) / radius },
    side,
    ballX,
    ground,
    1,
  );
  ctx.restore();
}

/** @param {Context} ctx @param {Kit} kit @param {Frame} frame
 * @returns {ShooterSprite|undefined} */
function strike(ctx, kit, frame) {
  const t = frame.progress;
  if (frame.delivery === 'Throw') {
    actor(ctx, kit, 435, 510, side, 0, 1, {
      motion: 'pass',
      progress: t,
      gloves: true,
      throwProgress: t,
    });
    return;
  }
  const shot = frame.action === 'Shoot';
  const phaserShot = shot ? kit.shotAnimation : undefined;
  if (phaserShot) {
    // Phaser plays the shooter and his drawn ball over this canvas, so the canvas skips
    // both. Hide him for the closing wipe, which he would otherwise cover.
    if (t >= wipeStart) return undefined;
    // Centre him in the 1280 px scene; the zoom only enlarges him on his own spot.
    const zoom = 1 + 0.12 * ease(t);
    return {
      strips: phaserShot,
      x: 640,
      y: 460 + (508 - 460) * zoom,
      scale: 0.94 * zoom,
    };
  }
  const drawnShot = shot ? kit.animations.shoot : undefined;
  const frameStarts = drawnShot?.frameStarts;
  const plantedAt = frameStarts?.[1] ?? (drawnShot ? 1 / drawnShot.frames : 0.64);
  const contact = frameStarts?.[3] ?? (drawnShot ? 0.5 : 0.62);
  const release = clamp((t - contact) / (frameStarts ? 0.5 : 1 - contact));
  // drawPlayer expects equal-width cells, so point it at the center of the active cell.
  const progress = frameStarts
    ? (frameStarts.reduce((index, start, next) => (t >= start ? next : index), 0) + 0.5) /
      frameStarts.length
    : t;
  const runUp = drawnShot ? 70 : 165;
  const zoom = 1 + (drawnShot ? 0.12 : 0.25) * ease(t);
  ctx.save();
  ctx.translate(540, 460);
  ctx.scale(zoom, zoom);
  ctx.translate(-540, -460);
  actor(ctx, kit, 460 - runUp * (1 - ease(t / plantedAt)), 508, side, 0.6, 0.94, {
    motion: shot ? 'shoot' : 'pass',
    progress,
    kick: clamp((t - 0.12) / 0.78),
    tilt: drawnShot ? 0 : -0.14 * ease(t),
  });
  const ballX = frameStarts ? 576 : 581;
  impact(
    ctx,
    ballX + 9,
    470,
    frameStarts ? (t - contact) * 8 : (t - (drawnShot ? contact : 0.61)) * 4,
  );
  football(
    ctx,
    ballX + release * 764,
    475 - release * (shot ? 322 : 75),
    1.1,
    frameStarts ? release * 16 : t * 2 + release * 10,
  );
  ctx.restore();
}

/** @param {Context} ctx @param {Kit} kit @param {Frame} frame */
function receive(ctx, kit, frame) {
  const t = frame.progress;
  if (kit.possessionArt && frame.outcome === 'Intercepted') {
    ctx.save();
    ctx.translate(790, 510);
    drawPossessionArt(ctx, kit.possessionArt, 'intercept', t);
    ctx.restore();
    return;
  }
  const complete = frame.outcome === 'Pass complete';
  const block = frame.action === 'Shoot';
  const spill = frame.outcome === 'Loose ball';
  // Cut straight to the live runner on contact. Other outcomes show the rebound.
  const u = complete ? t : clamp(t / 0.61);
  const after = complete ? 0 : clamp((t - 0.61) / 0.39);
  const high = block ? 175 : 0;
  const contact = 475 - high;
  const approach = complete ? u : ease(u);
  if (block) {
    // A field block keeps its side-on leap across the shot.
    actor(ctx, kit, 1075 - 245 * approach - after * 108, 510, -side, t * 1.7, 0.9, {
      motion: 'block',
      progress: t,
      jump: 72 * Math.sin(Math.PI * clamp((t - 0.26) / 0.7)),
    });
  } else {
    // Whoever meets a pass, teammate or rival, faces the camera where the ball arrives,
    // on the front running sheet, as in a completed pass.
    actor(ctx, kit, 790, 510, 0, complete ? t : t * 1.7, 0.9, { motion: 'run', progress: t });
  }
  if (!complete) impact(ctx, 740, contact, after * 2);
  const x = 40 + 700 * u - after * (spill ? 440 : 108);
  const y =
    contact -
    60 * Math.sin(Math.PI * u) -
    (spill ? 100 * Math.sin(Math.PI * after) : 0) +
    high * after;
  football(ctx, x, y, 1, 10 * u - 3 * after);
}

/** @param {Context} ctx @param {Kit} keeper @param {Frame} frame @param {HTMLImageElement} sky */
function goalmouth(ctx, keeper, frame, sky) {
  const t = frame.progress;
  const drawnSave = keeper.animations.save?.view === 'side';
  const goal = frame.outcome === 'Goal';
  const saved = frame.outcome === 'Saved';
  const punch = frame.save === 'Punch';
  // The leap has already played, so this shot shows only how the save ends.
  const flight = 1;
  const after = t;
  const ripple = goal ? Math.sin(after * Math.PI) * 48 : 0;
  ctx.save();
  if (drawnSave) {
    ctx.drawImage(sky, 0, 0, 1280, 592);
    // The roof and back share the rear edge of the net.
    const roof = new Path2D('M-90 22 L1210 245 L1045 335 L120 190 Z');
    const back = new Path2D('M120 190 L1045 335 V570 L120 640 Z');
    ctx.fillStyle = '#17436b55';
    ctx.fill(roof);
    ctx.fillStyle = '#14244a66';
    ctx.fill(back);
    ctx.strokeStyle = '#ffffff92';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const backX = 120 + 925 * u;
      ctx.moveTo(-90 + 1300 * u, 22 + 223 * u);
      ctx.lineTo(backX, 190 + 145 * u);
      ctx.lineTo(backX, 640 - 70 * u);
    }
    for (let i = 1; i <= 6; i++) {
      const u = i / 6;
      ctx.moveTo(-90 + 210 * u, 22 + 168 * u);
      ctx.lineTo(1210 - 165 * u, 245 + 90 * u);
    }
    for (let i = 1; i <= 12; i++) {
      const u = i / 12;
      ctx.moveTo(120, 190 + 450 * u);
      ctx.lineTo(1045, 335 + 235 * u);
    }
    ctx.stroke();
    ctx.strokeStyle = '#fffced';
    ctx.lineWidth = 15;
    ctx.stroke(new Path2D('M-90 22 L1210 245 V592'));
  } else {
    ctx.fillStyle = '#14244a55';
    ctx.fillRect(100, 76, 1080, 428);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff92';
    ctx.beginPath();
    for (let x = 100; x <= 1180; x += 30) {
      ctx.moveTo(x, 76);
      ctx.quadraticCurveTo(x + ripple, 200, x, 504);
    }
    for (let y = 76; y <= 504; y += 24) {
      ctx.moveTo(100, y);
      ctx.quadraticCurveTo(860, y + 16 + ripple, 1180, y);
    }
    ctx.stroke();
    ctx.strokeStyle = '#fffced';
    ctx.lineWidth = 15;
    ctx.stroke(new Path2D('M100 507 V76 H1180 V507'));
  }
  ctx.restore();
  // A punch rises almost straight up to the high ball; a catch dives sideways.
  /** @param {number} dive @param {number} after */
  const pose = (dive, after) => {
    const tilt = punch ? 0.35 * dive + after * 0.18 : 1.22 * dive + after * 0.29;
    const jump = (punch ? 25 * dive : 86 * dive * dive) - 245 * after * after;
    const x = 595 + (punch ? 160 : 240) * dive + 80 * after;
    // The gloves rotate about the hip with the torso.
    const handX = x + 216 * Math.sin(tilt);
    const handY = 504 - (238 + jump) * 0.84 - 216 * Math.cos(tilt);
    return { tilt, jump, x, handX, handY };
  };
  const { tilt, jump, x, handX, handY } = pose(1, after);
  actor(
    ctx,
    keeper,
    drawnSave ? 760 : x,
    drawnSave ? 700 : 504,
    drawnSave ? side : 0,
    0,
    drawnSave ? 1.35 : 0.84,
    {
      motion: 'save',
      progress: 1,
      reach: 1,
      gloves: true,
      tilt,
      jump,
    },
  );
  // A punched ball meets the fists at full stretch. A catch stays in the hands.
  const fists = pose(1, 0);
  const targetX = goal ? 1126 : drawnSave ? 439 : punch ? fists.handX : 1038;
  const targetY = goal ? (drawnSave ? 318 : 133) : drawnSave ? 219 : punch ? fists.handY : 158;
  let bx = 325 + (targetX - 325) * flight;
  let by = 478 + (targetY - 478) * flight - 74 * Math.sin(Math.PI * flight);
  if (after > 0) {
    if (saved) {
      bx = drawnSave ? targetX + 30 * after : handX;
      by = drawnSave ? targetY + 268 * after : handY;
    } else if (frame.outcome === 'Punched') {
      // Cleared back over the shooter's head and out of the frame.
      bx -= 620 * after;
      by -= 150 * Math.sin(after * Math.PI) - 260 * after * after;
    } else if (goal) {
      bx -= after * 50;
      by += 300 * after * after;
    } else {
      bx += 330 * after;
      by -= 110 * Math.sin(after * Math.PI);
    }
    impact(ctx, targetX, targetY, after * 2.8);
  }
  football(ctx, bx, by, 2.6 - 1.67 * flight, 16 * flight + (!saved ? after * 5 : 0));
}

/** @param {Context} ctx @param {Kit[]} kits @param {Frame} frame
 * @param {import('./passArt.js').Backdrop} backdrop */
export function drawScene(ctx, kits, frame, backdrop) {
  ctx.save();
  ctx.clearRect(0, 0, 1280, 592);
  /** @type {ShooterSprite|undefined} */
  let shooter;
  if (frame.pass) {
    drawPass(
      ctx,
      kits[frame.actorId],
      kits[frame.pass.receiverId],
      frame,
      frame.pass.metres,
      backdrop,
    );
  } else {
    shooter = drawAction(ctx, kits, frame, backdrop.sky);
  }
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1280, 22);
  ctx.fillRect(0, 570, 1280, 22);
  ctx.restore();
  return shooter;
}

/** The keeper reads the shot: his face fills the frame over horizontal speed lines.
 * @param {Context} ctx @param {Kit} keeper @param {number} t */
function keeperCloseup(ctx, keeper, t) {
  ctx.fillStyle = '#8fcbef';
  ctx.fillRect(0, 0, 1280, 592);
  for (let i = 0; i < 46; i++) {
    const length = 240 + ((i * 73) % 320);
    const x = ((i * 211 - t * 2600) % 1800) + 1800 - 260;
    ctx.fillStyle = i % 3 ? '#ffffffb0' : '#3f8fcfa0';
    ctx.fillRect(1280 - (x % 1800), (i * 53) % 592, length, 3 + (i % 4));
  }
  ctx.save();
  ctx.translate(700, 320);
  const zoom = (typeof keeper.portrait === 'string' ? 5 : 4.3) * (1 + 0.1 * ease(t));
  ctx.scale(zoom, zoom);
  portrait(ctx, 0.25, 'Calling', keeper.portrait);
  ctx.restore();
}

/** Low-angle leap against the sky: the post and net lean in from the left while the keeper
 * rises toward the ball dropping in from the top right. Lines burst from the contact.
 * @param {Context} ctx @param {Kit} keeper @param {Frame} frame @param {HTMLImageElement} sky */
function leap(ctx, keeper, frame, sky) {
  const t = frame.progress;
  const punch = frame.save === 'Punch' || frame.outcome === 'Punched';
  ctx.drawImage(sky, 0, 0, 1280, 592);
  ctx.save();
  ctx.strokeStyle = '#ffffff70';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    ctx.moveTo(300 + 120 * u, 600 - 600 * u);
    ctx.lineTo(0, 640 - 700 * u);
  }
  for (let j = 1; j <= 7; j++) {
    ctx.moveTo(300 - 45 * j, 600);
    ctx.lineTo(420 - 62 * j, 0);
  }
  ctx.stroke();
  ctx.strokeStyle = '#fffced';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(300, 610);
  ctx.lineTo(425, -10);
  ctx.stroke();
  ctx.restore();

  // The keeper's feet stay below the frame; his body climbs toward the contact point.
  const contactAt = 0.7;
  const rise = ease(t / contactAt);
  const motion = punch && keeper.animations.punch ? 'punch' : 'save';
  const drawn = keeper.animations[motion]?.view === 'side';
  const x = 840 - 240 * rise;
  const y = 980 - 260 * rise;
  actor(ctx, keeper, x, y, drawn ? side : 0, 0, drawn ? 1.15 : 1.05, {
    motion,
    // From the take-off cells to the stretch, holding the stretch after contact.
    progress: (2 + 2.99 * clamp(t / contactAt)) / 6,
    reach: rise,
    gloves: true,
    tilt: drawn ? 0 : -0.45 * rise,
    jump: drawn ? 0 : 140 * rise,
  });

  const contact = { x: 585, y: 170 };
  const flight = clamp(t / contactAt);
  const after = clamp((t - contactAt) / (1 - contactAt));
  let bx = 1240 + (contact.x - 1240) * flight;
  let by = -30 + (contact.y + 30) * flight;
  if (after > 0) {
    if (frame.outcome === 'Goal') {
      // Just past the fingertips, on toward the goal.
      bx -= 520 * after;
      by -= 40 * after;
    } else if (frame.outcome === 'Punched') {
      bx -= 760 * after;
      by -= 360 * after;
    } else if (frame.outcome === 'Loose ball') {
      bx += 120 * after;
      by += 420 * after * after;
    }
    if (frame.outcome !== 'Goal') impact(ctx, contact.x, contact.y, after * 1.6);
  }
  football(ctx, bx, by, 1.4 - 0.4 * flight, 14 * t);
}

/** A punched ball climbs away into the sky, shrinking, then bounces on the grass.
 * @param {Context} ctx @param {number} t @param {HTMLImageElement} sky */
function clearance(ctx, t, sky) {
  const away = clamp(t / 0.6);
  if (t < 0.6) {
    ctx.drawImage(sky, 0, 0, 1280, 592);
    football(ctx, 560 + 420 * away, 380 - 300 * away, 1.6 - 1.3 * away, 20 * away);
    return;
  }
  const u = (t - 0.6) / 0.4;
  const turf = ctx.createLinearGradient(0, 60, 0, 592);
  turf.addColorStop(0, '#2f7a34');
  turf.addColorStop(1, '#58a447');
  ctx.fillStyle = turf;
  ctx.fillRect(0, 0, 1280, 592);
  ctx.fillStyle = '#ffffff14';
  for (let y = 80; y < 592; y += 90) ctx.fillRect(0, y, 1280, 40);
  // Two shrinking bounces as the ball comes down.
  const bounce = Math.abs(Math.cos(u * Math.PI * 1.5)) * (1 - 0.6 * u);
  football(ctx, 420 + 360 * u, 470 - 260 * bounce, 0.9, 12 * u);
}

/** @param {Context} ctx @param {Kit[]} kits @param {Frame} frame @param {HTMLImageElement} sky */
function drawAction(ctx, kits, frame, sky) {
  const { scene, progress: t, number } = frame;
  /** @type {ShooterSprite|undefined} */
  let shooter;
  const kit = kits[frame.actorId];
  const participant = kits[frame.playerId];
  switch (scene) {
    case 'closeup':
      streaks(ctx, t, frame.technique ? '#15558c' : kit.sash);
      ctx.save();
      ctx.translate(870 - 90 * ease(t), 274);
      ctx.scale(3.4 + t, 3.4 + t);
      ctx.translate(0, 414);
      drawPlayer(ctx, 0, gait(0, 0, 0), 'Focused', kit, undefined, { motion: 'idle' });
      ctx.restore();
      ctx.fillStyle = gold;
      ctx.font = 'italic 800 46px "Barlow Condensed", sans-serif';
      ctx.fillText(
        `${kit.team}  /  ${kit.player.name.toUpperCase()}  #${kit.player.number}`,
        64,
        247,
      );
      ctx.font = 'italic 800 130px "Barlow Condensed", sans-serif';
      ctx.fillStyle = '#fff5da';
      ctx.fillText((frame.technique ?? frame.delivery ?? frame.action).toUpperCase(), 54, 370, 610);
      if (frame.technique) {
        ctx.fillStyle = gold;
        ctx.font = 'italic 800 42px "Barlow Condensed", sans-serif';
        ctx.fillText('SPECIAL  /  ' + frame.action.toUpperCase(), 64, 438);
      }
      break;
    case 'counter': {
      streaks(ctx, t, '#6e32ac');
      const slide = ease(t);
      actor(ctx, participant, 1070 - 190 * slide, 555, -side, 0.2, 1.02, {
        motion: 'tackle',
        progress: t,
        tilt: 0.85 * slide,
        slide,
        jump: -92 * slide,
      });
      ctx.fillStyle = gold;
      ctx.font = 'italic 800 45px "Barlow Condensed", sans-serif';
      ctx.fillText('COUNTER  /  #' + number, 80, 244);
      ctx.fillStyle = '#fff5da';
      ctx.font = 'italic 800 122px "Barlow Condensed", sans-serif';
      ctx.fillText(frame.counter?.toUpperCase() ?? '', 72, 370, 610);
      break;
    }
    case 'faceoff':
      faceoff(ctx, kit, participant, t);
      break;
    case 'duel':
      duel(ctx, kit, participant, frame, sky);
      break;
    case 'carry': {
      const direction = frame.outcome === 'Tackled' ? -1 : 1;
      const turn = ease(t);
      const angle = direction * (0.74 * (1 - turn) - 0.32 * Math.sin(Math.PI * t));
      carry(ctx, participant, frame.motionSeconds, 0.86 + 0.2 * turn, angle);
      break;
    }
    case 'strike':
      shooter = strike(ctx, kit, frame);
      break;
    case 'flight': {
      streaks(ctx, t, frame.critical ? '#d56818' : '#217ec6');
      const scale = frame.action === 'Shoot' ? 4.8 : 2.9;
      const x = 160 + 970 * t;
      const arcHeight = frame.technique && frame.action === 'Pass' ? 55 : 156;
      const y = 405 - arcHeight * Math.sin(t * Math.PI);
      if (frame.technique) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.shadowBlur = 24;
        ctx.shadowColor = '#57ffe8';
        ctx.strokeStyle = '#57ffe8';
        ctx.beginPath();
        for (let i = 32; i >= 0; i--) {
          const u = t - i / 80;
          ctx.lineTo(160 + 970 * u, 405 - arcHeight * Math.sin(u * Math.PI));
        }
        ctx.lineWidth = 24;
        ctx.stroke();
        ctx.strokeStyle = '#fffbd2';
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.restore();
      }
      football(ctx, x, y, 1 + scale * Math.sin(t * Math.PI), 18 * t);
      break;
    }
    case 'receive':
      receive(ctx, participant, frame);
      break;
    case 'goalmouth':
      goalmouth(ctx, participant, frame, sky);
      break;
    case 'keeperCloseup':
      keeperCloseup(ctx, participant, t);
      break;
    case 'leap':
      leap(ctx, participant, frame, sky);
      break;
    case 'clearance':
      clearance(ctx, t, sky);
      break;
    case 'celebrate': {
      // The clip lingers, but the drawn strip and the confetti keep their original
      // 1.15 s pace: the strip plays once, then holds its final pose.
      const pace = celebrateMs / celebrationStripMs;
      actor(ctx, kit, 800, 544, 0, 0.1, 0.92, {
        motion: 'celebrate',
        progress: clamp(t * pace),
        reach: ease(t * 3 * pace),
        // Players without a drawn celebration jump again and again instead of once, slowly.
        jump: kit.animations.celebrate ? 0 : 65 * Math.abs(Math.sin(Math.PI * t * pace * 1.6)),
      });
      ctx.font = 'italic 800 187px "Barlow Condensed", sans-serif';
      ctx.lineWidth = 15;
      ctx.strokeStyle = ink;
      ctx.strokeText('GOAL!', 130, 350);
      ctx.fillStyle = gold;
      ctx.fillText('GOAL!', 130, 350);
      // Confetti falls at the same speed as before, however long the clip lasts.
      const s = t * pace;
      for (let i = 0; i < 85; i++) {
        ctx.fillStyle = ['#ffce47', '#ff4865', '#91f5ef', '#ffffff'][i % 4];
        ctx.fillRect((i * 283 + 65 * Math.sin(i + s * 7)) % 1280, (i * 89 + s * 605) % 640, 10, 16);
      }
      break;
    }
  }
  ctx.fillStyle = ink;
  const wipe = clamp((t - wipeStart) / (1 - wipeStart));
  if (wipe > 0 && scene !== 'carry' && !(frame.final && frame.outcome === 'Pass complete')) {
    ctx.transform(1, 0, -0.26, 1, 0, 0);
    ctx.fillRect(1450 - 1450 * wipe, 0, 1500, 592);
  }
  return shooter;
}
