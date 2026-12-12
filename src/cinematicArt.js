import { drawBall } from './ball.js';
import { drawPlayer } from './player.js';
import { gait } from './gait.js';
import { topSpeed } from './scroll.js';
import { radius } from './dribble.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {ReturnType<typeof import('./kits.js').selectKit>} Kit */
/** @typedef {NonNullable<ReturnType<typeof import('./director.js').playback>['frame']>} Frame */
const ink = '#101932';
const gold = '#ffcf53';
const side = Math.PI / 2;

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
 * @param {{kick?:number, slide?:number, tilt?:number, jump?:number, reach?:number, gloves?:boolean}} [motion] */
function actor(ctx, kit, x, y, direction, phase, scale, motion = {}) {
  const { kick, slide = 0, tilt = 0, jump = 0, reach = 0, gloves = false } = motion;
  const pose = gait(phase % 1, gloves ? 0 : topSpeed, 0);
  if (kick !== undefined) {
    // Rotate the thigh and shin in sequence, keeping the support boot planted.
    const thigh = -0.65 + 2.1 * ease(kick / 0.86);
    const shin = -1.8 + 3.1 * ease((kick - 0.15) / 0.85);
    const leg = pose.legs[0];
    leg.knee = { y: pose.hip - 112 * Math.cos(thigh), z: 112 * Math.sin(thigh) };
    leg.ankle = { y: leg.knee.y - 112 * Math.cos(shin), z: leg.knee.z + 112 * Math.sin(shin) };
  }
  if (slide > 0) {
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
  ctx.translate(0, -pose.hip - jump);
  ctx.rotate(tilt);
  ctx.translate(0, pose.hip);
  drawPlayer(ctx, direction, pose, reach && !gloves ? 'Calling' : 'Focused', kit, undefined, {
    reach,
    gloves,
    airborne: true,
  });
  ctx.restore();
}

/** @param {Context} ctx @param {Kit} kit @param {Kit} rival @param {Frame} frame */
function duel(ctx, kit, rival, frame) {
  const t = frame.progress;
  const challenged = frame.outcome !== 'Kept possession';
  const lost = frame.final && frame.outcome === 'Tackled';
  const loose = frame.final && frame.outcome === 'Loose ball';
  const through = clamp((t - 0.5) * 2);
  const x = 190 + 740 * t - (lost || loose ? 380 * through : 0);
  const opponentX = 1100 - 450 * t - 218 * through;
  const leap = challenged && !lost && !loose ? Math.sin(Math.PI * clamp((t - 0.32) / 0.5)) : 0;
  if (frame.technique) {
    ctx.save();
    for (let ghost = 3; ghost > 0; ghost--) {
      ctx.globalAlpha = 0.12 * (4 - ghost);
      actor(ctx, kit, x - ghost * 60, 500, side, t * 2.5 - ghost * 0.06 + 1, 0.84, {
        jump: leap * 100,
      });
    }
    ctx.restore();
  }
  actor(ctx, kit, x, 500, side, t * 2.5, 0.84, {
    jump: leap * 100,
    tilt: lost ? -through * 0.45 : 0,
  });
  if (challenged) {
    const slide = ease((t - 0.18) / 0.35);
    actor(ctx, rival, opponentX, 518, -side, t * 2.3, 0.83, {
      tilt: slide * 0.97,
      slide,
      jump: -slide * 116,
    });
  }
  const ballX = through === 0 || (!lost && !loose) ? x + 117 : 677 + (lost ? -465 : 430) * through;
  const ballY =
    483 -
    85 * leap -
    (loose ? 120 * Math.sin(through * Math.PI) : Math.abs(Math.sin(t * 5 * Math.PI)) * 9);
  if (challenged) impact(ctx, 665, 440, (t - 0.46) * 6);
  football(ctx, ballX, ballY, 1, 12 * t);
}

/** @param {Context} ctx @param {Kit} kit @param {Frame} frame */
function strike(ctx, kit, frame) {
  const t = frame.progress;
  const shot = frame.action === 'Shoot';
  const release = clamp((t - 0.62) / 0.38);
  const zoom = 1 + 0.25 * ease(t);
  ctx.save();
  ctx.translate(540, 460);
  ctx.scale(zoom, zoom);
  ctx.translate(-540, -460);
  actor(ctx, kit, 295 + 165 * ease(t / 0.64), 508, side, 0.6, 0.94, {
    kick: clamp((t - 0.12) / 0.78),
    tilt: -0.14 * ease(t),
  });
  impact(ctx, 590, 470, (t - 0.61) * 4);
  football(ctx, 581 + release * 764, 475 - release * (shot ? 322 : 75), 1.1, t * 2 + release * 10);
  ctx.restore();
}

/** @param {Context} ctx @param {Kit} kit @param {Frame} frame */
function receive(ctx, kit, frame) {
  const t = frame.progress;
  const complete = frame.outcome === 'Pass complete';
  const block = frame.action === 'Shoot';
  const spill = frame.outcome === 'Loose ball';
  const u = clamp(t / 0.61);
  const after = clamp((t - 0.61) / 0.39);
  const high = block ? 175 : 0;
  const contact = 475 - high;
  actor(ctx, kit, 1075 - 245 * ease(u) - after * 108, 510, -side, t * 1.7, 0.9, {
    jump: block ? 72 * Math.sin(Math.PI * clamp((t - 0.26) / 0.7)) : 0,
  });
  if (!complete) impact(ctx, 740, contact, after * 2);
  const x = 40 + 700 * u - after * (spill ? 440 : 108);
  const y =
    contact -
    60 * Math.sin(Math.PI * u) -
    (spill ? 100 * Math.sin(Math.PI * after) : 0) +
    high * after;
  football(ctx, x, y, 1, 10 * u - 3 * after);
}

/** @param {Context} ctx @param {Kit} keeper @param {Frame} frame */
function goalmouth(ctx, keeper, frame) {
  const t = frame.progress;
  const goal = frame.outcome === 'Goal';
  const saved = frame.outcome === 'Saved';
  const flight = clamp(t / 0.6);
  const after = clamp((t - 0.6) / 0.4);
  const ripple = goal ? Math.sin(after * Math.PI) * 48 : 0;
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
  const dive = ease((t - 0.11) / 0.49);
  const tilt = 1.22 * dive + after * 0.29;
  const jump = 86 * dive * dive - 245 * after * after;
  const x = 595 + 240 * dive + 80 * after;
  actor(ctx, keeper, x, 504, 0, 0, 0.84, { reach: dive, gloves: true, tilt, jump });
  // The gloves rotate about the hip with the torso. A catch stays in the hands.
  const handX = x + 216 * Math.sin(tilt);
  const handY = 504 - (238 + jump) * 0.84 - 216 * Math.cos(tilt);
  const targetX = goal ? 1126 : 1038;
  const targetY = goal ? 133 : 158;
  let bx = 325 + (targetX - 325) * flight;
  let by = 478 + (targetY - 478) * flight - 74 * Math.sin(Math.PI * flight);
  if (after > 0) {
    if (saved) {
      bx = handX;
      by = handY;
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

/** @param {Context} ctx @param {Kit} kit @param {Frame} frame */
export function drawScene(ctx, kit, frame) {
  const { scene, progress: t, number } = frame;
  const keeper = scene === 'goalmouth' || (scene === 'counter' && frame.action === 'Shoot');
  const rival = {
    ...kit,
    river: false,
    shirt: keeper ? '#ffb428' : '#9251e6',
    sash: keeper ? '#153047' : '#fff8d3',
    shorts: '#201c46',
    shadow: '#151029',
    player: { ...kit.player, number },
  };
  ctx.save();
  ctx.clearRect(0, 0, 1280, 592);
  switch (scene) {
    case 'closeup':
      streaks(ctx, t, frame.technique ? '#15558c' : kit.sash);
      ctx.save();
      ctx.translate(870 - 90 * ease(t), 274);
      ctx.scale(3.4 + t, 3.4 + t);
      ctx.translate(0, 414);
      drawPlayer(ctx, 0, gait(0, 0, 0), 'Focused', kit);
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
      ctx.fillText((frame.technique ?? frame.action).toUpperCase(), 54, 370, 610);
      if (frame.technique) {
        ctx.fillStyle = gold;
        ctx.font = 'italic 800 42px "Barlow Condensed", sans-serif';
        ctx.fillText('SPECIAL  /  ' + frame.action.toUpperCase(), 64, 438);
      }
      break;
    case 'link': {
      streaks(ctx, t, '#693c9d');
      const partner = { ...kit, player: { ...kit.player, number } };
      const send = ease((t - 0.27) / 0.64);
      actor(ctx, partner, 235, 497, side, 0.6, 0.72, { kick: ease(t * 2) });
      actor(ctx, kit, 1030 - 132 * send, 509, -side, t * 1.4, 0.83);
      football(ctx, 331 + 475 * send, 470 - 137 * Math.sin(send * Math.PI), 1, send * 12);
      impact(ctx, 331, 470, (t - 0.27) * 5);
      ctx.fillStyle = gold;
      ctx.font = 'italic 800 70px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('#' + number + '  +  #' + kit.player.number, 640, 150);
      break;
    }
    case 'counter': {
      streaks(ctx, t, keeper ? '#126e8b' : '#6e32ac');
      const dive = ease(t);
      actor(
        ctx,
        rival,
        1070 - 190 * dive,
        555,
        -side,
        0.2,
        1.02,
        keeper
          ? { gloves: true, reach: dive, tilt: -0.35 * dive }
          : { tilt: 0.85 * dive, slide: dive, jump: -92 * dive },
      );
      ctx.fillStyle = gold;
      ctx.font = 'italic 800 45px "Barlow Condensed", sans-serif';
      ctx.fillText('COUNTER  /  #' + number, 80, 244);
      ctx.fillStyle = '#fff5da';
      ctx.font = 'italic 800 122px "Barlow Condensed", sans-serif';
      ctx.fillText(frame.counter?.toUpperCase() ?? '', 72, 370, 610);
      break;
    }
    case 'duel':
      duel(ctx, kit, rival, frame);
      break;
    case 'strike':
      strike(ctx, kit, frame);
      break;
    case 'flight': {
      streaks(ctx, t, frame.critical ? '#d56818' : '#217ec6');
      const scale = frame.action === 'Shoot' ? 4.8 : 2.9;
      const x = 160 + 970 * t;
      const arcHeight = frame.technique && frame.action === 'Pass' ? 55 : 156;
      const y = 405 - arcHeight * Math.sin(t * Math.PI);
      if (frame.technique) {
        // Trace the preceding arc. Twin Arc winds a second ribbon around the first.
        const twin = frame.technique === 'Twin Arc';
        ctx.save();
        ctx.lineCap = 'round';
        for (const sign of twin ? [1, -1] : [1]) {
          const color = sign < 0 ? '#ff68be' : frame.action === 'Pass' ? '#57ffe8' : '#ffbc37';
          ctx.shadowBlur = 24;
          ctx.shadowColor = color;
          ctx.strokeStyle = color;
          ctx.beginPath();
          for (let i = 32; i >= 0; i--) {
            const u = t - i / 80;
            const dy = twin ? sign * 58 * Math.sin(i * 0.3) : 0;
            ctx.lineTo(160 + 970 * u, 405 - arcHeight * Math.sin(u * Math.PI) + dy);
          }
          ctx.lineWidth = 24;
          ctx.stroke();
          ctx.strokeStyle = '#fffbd2';
          ctx.lineWidth = 7;
          ctx.stroke();
        }
        ctx.restore();
      }
      football(ctx, x, y, 1 + scale * Math.sin(t * Math.PI), 18 * t);
      break;
    }
    case 'receive':
      receive(
        ctx,
        frame.outcome === 'Pass complete' ? { ...kit, player: { ...kit.player, number } } : rival,
        frame,
      );
      break;
    case 'goalmouth':
      goalmouth(ctx, rival, frame);
      break;
    case 'celebrate':
      actor(ctx, kit, 800, 544, 0, 0.1, 0.92, {
        reach: ease(t * 3),
        jump: 65 * Math.sin(Math.PI * clamp(t * 1.6)),
      });
      ctx.font = 'italic 800 187px "Barlow Condensed", sans-serif';
      ctx.lineWidth = 15;
      ctx.strokeStyle = ink;
      ctx.strokeText('GOAL!', 130, 350);
      ctx.fillStyle = gold;
      ctx.fillText('GOAL!', 130, 350);
      for (let i = 0; i < 85; i++) {
        ctx.fillStyle = ['#ffce47', '#ff4865', '#91f5ef', '#ffffff'][i % 4];
        ctx.fillRect((i * 283 + 65 * Math.sin(i + t * 7)) % 1280, (i * 89 + t * 605) % 640, 10, 16);
      }
      break;
  }
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1280, 22);
  ctx.fillRect(0, 570, 1280, 22);
  const wipe = clamp((t - 0.92) / 0.08);
  if (wipe > 0) {
    ctx.transform(1, 0, -0.26, 1, 0, 0);
    ctx.fillRect(1450 - 1450 * wipe, 0, 1500, 592);
  }
  ctx.restore();
}
