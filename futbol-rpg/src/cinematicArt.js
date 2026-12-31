import { drawPass, passContact } from './passArt.js';
import { drawBall } from './ball.js';
import { drawPlayer } from './player.js';
import { drawPossessionArt, drawStripCell, runnerHeight } from './runnerSprites.js';
import { gait, touchPhase } from './gait.js';
import { topSpeed } from './scroll.js';
import { dribble, radius } from './dribble.js';
import { celebrateMs } from './director.js';
import { trackingPitch } from './trackingShot.js';
import {
  drawRunUp,
  drawStadiumFlight,
  drawStadiumKick,
  stadiumPassContact,
  stadiumReturnContact,
} from './stadiumPass.js';
import { drawStadiumHeader, stadiumHeaderContact } from './stadiumHeader.js';
import { drawStadiumAreaPass } from './stadiumAreaPass.js';
import { drawCatchDive, drawStadiumCatch } from './stadiumCatch.js';
import { drawStadiumConceded } from './stadiumConceded.js';
import { drawStadiumCorner, stadiumCornerContact } from './stadiumCorner.js';
import { drawKeeper, drawStadiumGoalKick, stadiumGoalKickContact } from './stadiumGoalKick.js';
import { drawPunchDive, drawStadiumPunch } from './stadiumPunch.js';
import { drawReferee } from './refereeScene.js';
import { drawPenaltyDive, drawPenaltyNet, drawStadiumPenalty } from './stadiumPenalty.js';
import { drawStadiumReady } from './stadiumReady.js';
import { drawDriveShot } from './driveShot.js';
import { drawStadiumShot, stadiumShotContact } from './stadiumShot.js';
import { drawStadiumTrap } from './stadiumTrap.js';
import { drawStadiumSlide } from './stadiumSlide.js';
import { drawCell, drawStadiumIntercept } from './stadiumIntercept.js';
import { drawStadiumCelebration } from './stadiumCelebration.js';

// How long the drawn celebration strip and its confetti take to play once.
const celebrationStripMs = 1150;

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */
/** @typedef {import('./passArt.js').Backdrop} Backdrop */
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
 * @param {{motion:import("./roster.js").Motion,progress:number,kick?:number, slide?:number, tilt?:number, jump?:number, reach?:number}} movement */
function actor(ctx, kit, x, y, direction, phase, scale, movement) {
  const { kick, slide = 0, tilt = 0, jump = 0, reach = 0 } = movement;
  const drawnTackle =
    movement.motion === 'tackle' &&
    kit.animations.tackle?.view === 'side' &&
    Math.abs(Math.cos(direction)) < 0.1;
  const pose = gait(phase % 1, topSpeed, 0);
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
  ctx.fillStyle = '#09173059';
  ctx.beginPath();
  ctx.ellipse(0, 0, 108, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  if (kit.goalKickAnimation) {
    // A keeper has no other full-body drawing for these scenes.
    drawKeeper(ctx, kit.goalKickAnimation.src, 1, runnerHeight(0));
    ctx.restore();
    return;
  }
  if (!drawnTackle) {
    ctx.translate(0, -pose.hip - jump);
    ctx.rotate(tilt);
    ctx.translate(0, pose.hip);
  }
  drawPlayer(ctx, direction, pose, reach ? 'Calling' : 'Focused', kit, undefined, {
    reach,
    airborne: true,
    motion: movement.motion,
    progress: movement.progress,
  });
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
  if (kit.goalKickAnimation) {
    drawKeeper(ctx, kit.goalKickAnimation.src, 0, runnerHeight(0));
    ctx.restore();
    return;
  }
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

/** A River dribbler's drawn move past the defenders, in place of the duels he wins.
 * @param {Context} ctx @param {Kit} kit @param {number} t @param {Backdrop} backdrop */
function beatPast(ctx, kit, t, backdrop) {
  const strip = kit.beatAnimation;
  if (!strip) return;
  // Boca's strip is drawn facing left: the shot, the tilt and the ball's positions are mirrored.
  const heading = strip.facesLeft ? -1 : 1;
  const at = Math.min(strip.frames - 1, t * strip.frames);
  const cell = Math.floor(at);
  // Ease the ball between drawings so it rolls instead of jumping with each cell.
  const from = strip.ball[cell];
  const to = strip.ball[Math.min(strip.frames - 1, cell + 1)];
  const between = (/** @type {'x'|'lift'|'diameter'} */ key) =>
    from[key] + (to[key] - from[key]) * (at - cell);
  ctx.save();
  trackingPitch(ctx, backdrop, t * 0.5, -0.12 * heading, heading);
  ctx.translate(640, 560);
  drawStripCell(ctx, strip.src, strip, cell);
  // Source pixels to screen pixels. The ball rests on the boot line, as in test-animations.
  const scale = runnerHeight(1) / strip.height;
  const ball = { lead: 0, side: 0, lift: between('lift') * scale, roll: t * 12 * heading };
  const size = ((between('diameter') / 2) * scale) / radius;
  drawBall(ctx, ball, side, heading * between('x') * scale, 0, size);
  ctx.restore();
}

/** @param {Context} ctx @param {Kit} kit @param {Kit} rival @param {Frame} frame
 * @param {Backdrop} backdrop */
function duel(ctx, kit, rival, frame, backdrop) {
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
  trackingPitch(ctx, backdrop, u + exit, -0.12 + 0.06 * exit);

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

/** @param {Kit['animations']['shoot']} drawnShot */
function strikeContact(drawnShot) {
  return drawnShot?.frameStarts?.[3] ?? (drawnShot ? 0.5 : 0.62);
}

/** When to start the kick audio, as a fraction of the scene.
 * @param {Frame} frame @param {Kit} kit */
export function kickContact(frame, kit) {
  if (frame.scene === 'drive') return 0; // The audio follows the entire Drive Shot scene.
  if (frame.scene === 'goalKick') return stadiumGoalKickContact;
  if (frame.scene === 'corner') return stadiumCornerContact;
  if (frame.scene !== 'strike') return;
  if (frame.stadium) return frame.firstTime ? stadiumReturnContact : stadiumPassContact;
  if (frame.header) return stadiumHeaderContact;
  if (frame.stadiumShot) return stadiumShotContact;
  if (frame.pass) return passContact(kit);
  return strikeContact(frame.action === 'Shoot' ? kit.animations.shoot : undefined);
}

/** @param {Context} ctx @param {Kit} kit @param {Frame} frame
 * @returns {ShooterSprite|undefined} */
function strike(ctx, kit, frame) {
  const t = frame.progress;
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
  const contact = strikeContact(drawnShot);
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

/** @param {Context} ctx @param {Kit[]} kits @param {Frame} frame
 * @param {import('./passArt.js').Backdrop} backdrop */
export function drawScene(ctx, kits, frame, backdrop) {
  ctx.save();
  ctx.clearRect(0, 0, 1280, 592);
  /** @type {ShooterSprite|undefined} */
  let shooter;
  const passer = kits[frame.actorId];
  if (frame.scene === 'watch' || frame.scene === 'whistle')
    drawReferee(ctx, backdrop, frame.scene, frame.progress, frame.call);
  else if (frame.stadium && frame.scene === 'runUp')
    drawRunUp(ctx, passer, frame.progress, backdrop);
  else if (frame.scene === 'runOffBall') {
    if (passer.sideRun) drawRunUp(ctx, passer, frame.progress, backdrop, false);
    else {
      trackingPitch(ctx, backdrop, frame.progress, 0);
      actor(ctx, passer, 580, 510, side, frame.motionSeconds * 3, 0.9, {
        motion: 'run',
        progress: frame.progress,
      });
    }
  } else if (frame.scene === 'missed')
    drawStadiumIntercept(ctx, kits[frame.playerId], frame.progress, true);
  else if (frame.scene === 'areaPass')
    drawStadiumAreaPass(ctx, kits[frame.playerId], frame.progress);
  else if (frame.scene === 'trap') drawStadiumTrap(ctx, kits[frame.playerId], frame.progress);
  else if (frame.scene === 'penalty') drawStadiumPenalty(ctx, kits[frame.playerId]);
  else if (frame.scene === 'penaltyDive' && frame.penalty)
    drawPenaltyDive(ctx, kits[frame.playerId], frame.penalty, frame.outcome, frame.progress);
  else if (frame.scene === 'netHit' && frame.penalty)
    drawPenaltyNet(ctx, kits[frame.playerId], frame.penalty.aim, frame.progress);
  else if (frame.scene === 'corner') drawStadiumCorner(ctx, passer, frame.progress);
  else if (frame.scene === 'drive') drawDriveShot(ctx, passer, frame.progress);
  else if (frame.stadium && frame.scene === 'strike')
    drawStadiumKick(ctx, passer, frame.progress, backdrop, frame.firstTime);
  else if (frame.stadium && frame.pass && frame.scene === 'flight')
    drawStadiumFlight(ctx, passer, frame.progress, backdrop);
  else if (frame.header && frame.scene === 'strike') drawStadiumHeader(ctx, passer, frame.progress);
  else if (frame.stadiumShot && frame.scene === 'strike')
    drawStadiumShot(ctx, passer, frame.progress);
  else if (frame.pass) {
    drawPass(
      ctx,
      kits[frame.actorId],
      kits[frame.pass.receiverId],
      frame,
      frame.pass.metres,
      backdrop,
    );
  } else {
    shooter = drawAction(ctx, kits, frame, backdrop);
  }
  // The trap plays over the live view, which has no bars.
  if (frame.scene !== 'trap') {
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 1280, 22);
    ctx.fillRect(0, 570, 1280, 22);
  }
  ctx.restore();
  return shooter;
}

/** @param {Context} ctx @param {Kit[]} kits @param {Frame} frame @param {Backdrop} backdrop */
function drawAction(ctx, kits, frame, backdrop) {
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
      const stretch = participant.animations.tackle ? undefined : participant.interceptAnimation;
      if (stretch) {
        // Without a drawn tackle, he lunges with the interception's stretched boot.
        drawCell(ctx, stretch.src, 1, 780 - 120 * slide, 650, 0.9);
      } else {
        actor(ctx, participant, 1070 - 190 * slide, 555, -side, 0.2, 1.02, {
          motion: 'tackle',
          progress: t,
          tilt: 0.85 * slide,
          slide,
          jump: -92 * slide,
        });
      }
      ctx.fillStyle = gold;
      ctx.font = 'italic 800 45px "Barlow Condensed", sans-serif';
      ctx.fillText('COUNTER  /  #' + number, 80, 244);
      ctx.fillStyle = '#fff5da';
      ctx.font = 'italic 800 122px "Barlow Condensed", sans-serif';
      ctx.fillText(frame.counter?.toUpperCase() ?? '', 72, 370, 610);
      break;
    }
    case 'slide':
      drawStadiumSlide(ctx, participant, t);
      break;
    case 'beat':
      beatPast(ctx, kit, t, backdrop);
      break;
    case 'duel':
      duel(ctx, kit, participant, frame, backdrop);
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
      if (frame.interception) drawStadiumIntercept(ctx, participant, t);
      else receive(ctx, participant, frame);
      break;
    case 'ready':
      drawStadiumReady(ctx, participant, t);
      break;
    case 'punchDive':
      drawPunchDive(ctx, participant, t);
      break;
    case 'punch':
      drawStadiumPunch(ctx, participant, t);
      break;
    case 'catchDive':
      drawCatchDive(ctx, participant, t);
      break;
    case 'catch':
      drawStadiumCatch(ctx, participant, t);
      break;
    case 'conceded':
      drawStadiumConceded(ctx, participant, t);
      break;
    case 'goalKick':
      drawStadiumGoalKick(ctx, participant, t);
      break;
    case 'celebrate': {
      // A drawn stadium celebration has its own stadium, confetti and pace, and no lettering.
      if (kit.celebration) {
        drawStadiumCelebration(ctx, kit, t);
        break;
      }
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
      ctx.strokeText('¡GOL!', 130, 350);
      ctx.fillStyle = gold;
      ctx.fillText('¡GOL!', 130, 350);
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
