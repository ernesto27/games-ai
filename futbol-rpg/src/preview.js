import { dribble } from './dribble.js';
import { advance, advanceRun, topSpeed } from './scroll.js';
import { createEnvironment } from './environment.js';
import { gait, touchPhase } from './gait.js';
import { drawPlayer } from './player.js';
import { drawPossessionArt, runFrameRate, runnerHeight } from './runnerSprites.js';
import { element } from './hud.js';
import { addStripAnimation, removeStripAnimations } from './spriteAnimations.js';
import { createSideRun } from './sideRun.js';
import { drawKeeper } from './stadiumGoalKick.js';

/** @typedef {import('./appearances.js').Appearance} Kit */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @param {import('phaser').Scene} scene @param {Kit[]} kits @param {Match} match */
function createPlayer(scene, kits, match) {
  const tools = element('player-tools');
  tools.hidden = false;
  const texture = scene.textures.createCanvas('player', 580, 592);
  if (!texture) throw new Error('Could not create player texture');
  // Keep the runner and the ball in frame together.
  const drawScale = 1.07;
  const pinned = 0.12;
  const sprite = scene.add
    .image(scene.scale.width / 2, scene.scale.height * pinned - 20, 'player')
    .setOrigin(0.5, pinned)
    .setScale(drawScale);
  // Leave room for the hair at rest and the ball shadow at full stride.
  const playerScale = 1.08;
  const standingGroundY = 550;
  /** Canvas scale of the shared full-player runner sheets. @param {number} swing */
  const sharedRunnerScale = (swing) => (1.11 + 0.04 * swing) * 0.84;
  const runKeys = registerRunAnimations(scene, kits);
  // Stand the animation on the drawn runner's boot line at full stride, at the same height.
  const runner = scene.add
    .sprite(
      sprite.x,
      sprite.y + (standingGroundY - 16 - texture.height * pinned) * drawScale,
      '__DEFAULT',
    )
    .setVisible(false);
  const runPixels = runnerHeight(1) * sharedRunnerScale(1) * drawScale;
  const side = createSideRun(scene);
  scene.events.once('shutdown', () => {
    tools.hidden = true;
    scene.textures.remove('player');
    removeStripAnimations(scene, runKeys);
  });
  const ctx = texture.context;
  /** Loop the strip for the current possession, or hold its standing drawing at rest.
   * Switching between the run and the carry keeps the stride's frame, so taking or losing
   * the ball does not restart the step.
   * @param {NonNullable<Kit['runAnimation']>} strips @param {boolean} withBall
   * @param {number} speed Metres per second. */
  function showRun(strips, withBall, speed) {
    const key = (withBall ? strips.carry : strips.run).src;
    if (speed <= 0) {
      runner.anims.stop();
      runner.setTexture(key, strips.stand);
    } else if (!runner.anims.isPlaying || runner.anims.getName() !== key) {
      // Start the stride from the standing drawing; a ball change keeps the current one.
      const current = runner.anims.currentFrame;
      const startFrame = runner.anims.isPlaying && current ? current.index - 1 : strips.stand;
      runner.play({ key, startFrame });
    }
    runner.setOrigin(0.5, strips.sole / runner.height).setScale(runPixels / strips.height);
    // Slower drawings while accelerating, so the boots keep pace with the scrolling pitch.
    runner.anims.timeScale = speed / topSpeed;
    runner.setVisible(true);
  }
  function stopRun() {
    runner.anims.stop();
    runner.setVisible(false);
    side.hide();
  }
  let seconds = 0;
  let idleSeconds = 0;
  let strideOffset = 0;
  /** @param {number} delta @param {number} speed @param {number} metres
   * @param {boolean} [resetStride] */
  function draw(delta, speed, metres, resetStride = false) {
    const kit = kits[match.controlledId];
    seconds = speed > 0 ? seconds + delta : 0;
    // Keep breathing continuous through acceleration. The gait fades it out at full speed.
    idleSeconds = speed >= topSpeed ? 0 : idleSeconds + delta;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const breathe = typeof kit.portrait !== 'string';
    const travelledStrides = metres / kit.strideMetres;
    if (resetStride) {
      strideOffset = kit.runner ? (touchPhase + 1 - (travelledStrides % 1)) % 1 : 0;
    }
    const phase = (travelledStrides + strideOffset) % 1;
    const ownsBall = match.ball.ownerId === match.controlledId;
    if (kit.sideRun) {
      stopRun();
      side.show(kit.sideRun, ownsBall, metres);
      return;
    }
    side.hide();
    if (kit.runAnimation) {
      showRun(kit.runAnimation, ownsBall, speed);
      return;
    }
    stopRun();
    if (kit.goalKickAnimation) {
      // The keeper waits with the ball in his gloves, as at the start of his goal kick.
      ctx.save();
      ctx.translate(ctx.canvas.width / 2, standingGroundY);
      ctx.fillStyle = 'rgba(11,33,41,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 104, 15, 0, 0, 2 * Math.PI);
      ctx.fill();
      drawKeeper(ctx, kit.goalKickAnimation.src, 0, runnerHeight(0) * sharedRunnerScale(0));
      ctx.restore();
      return;
    }
    const pose = gait(phase, speed, breathe ? idleSeconds : 0);
    const usesSharedRunner = kit.runner && (kit.team === 'RIV' || kit.team === 'BOC');
    const scale = usesSharedRunner ? sharedRunnerScale(pose.swing) : playerScale * 0.84;
    ctx.save();
    ctx.translate(ctx.canvas.width / 2, standingGroundY - 16 * pose.swing);
    ctx.scale(scale, scale);
    if (kit.possessionArt && ownsBall && (match.encounter || speed > 0)) {
      drawPossessionArt(ctx, kit.possessionArt, match.encounter ? 'decision' : 'carry', phase);
      ctx.restore();
      return;
    }
    drawPlayer(
      ctx,
      0,
      pose,
      seconds % 3.8 > 3.68 ? 'Blink' : speed > 5 ? 'Calling' : 'Focused',
      kit,
      ownsBall ? dribble(pose, metres) : undefined,
      { motion: speed > 0 ? 'run' : 'idle', progress: speed > 0 ? pose.phase : idleSeconds % 1 },
    );
    ctx.restore();
  }
  return { sprite, draw, stopRun };
}

/** Add each run strip once as a looping Phaser animation keyed by its URL.
 * @param {import('phaser').Scene} scene @param {Kit[]} kits @returns {Set<string>} */
function registerRunAnimations(scene, kits) {
  /** @type {Set<string>} */
  const keys = new Set();
  for (const { runAnimation: strips } of kits) {
    if (!strips) continue;
    for (const image of [strips.run, strips.carry]) {
      addStripAnimation(scene, keys, image, {
        frames: strips.frames,
        fps: runFrameRate,
        repeat: -1,
      });
    }
  }
  return keys;
}

/** @param {import('phaser').Scene} scene @param {HTMLButtonElement} control @param {Kit[]|null} kits @param {Match} match @param {{playing:boolean}} [cinema] */
export function startPreview(scene, control, kits, match, cinema) {
  const pitch = createEnvironment(scene);
  const player = kits ? createPlayer(scene, kits, match) : null;
  let stadiumSpeed = 0;
  let runnerId = match.controlledId;
  let progress = 0;
  let metres = 0;
  let running = false;
  /** @type {Match['encounter']} */
  let drawnEncounter = null;
  if (!kits) {
    control.textContent = 'Run';
    control.hidden = false;
    control.onclick = () => {
      running = !running;
      control.textContent = running ? 'Stop' : 'Run';
    };
  }
  /** @param {number} _time @param {number} deltaMs */
  function update(_time, deltaMs) {
    if (player) player.sprite.setVisible(!cinema?.playing);
    if (cinema?.playing) {
      player?.stopRun();
      return;
    }
    if (match.encounter) {
      // A catch changes the visible player before the paused receiver map opens.
      const changedRunner = runnerId !== match.controlledId;
      // Draw once when the decision opens: the Phaser run would keep looping behind the
      // menu, and Francescoli's possession sheet has its own decision drawing.
      const kit = kits?.[match.controlledId];
      const showsDecision =
        drawnEncounter !== match.encounter &&
        (kit?.runAnimation || (match.ball.ownerId === match.controlledId && kit?.possessionArt));
      if (player && (changedRunner || showsDecision)) {
        runnerId = match.controlledId;
        if (changedRunner) progress = 0;
        player.draw(0, 0, metres, changedRunner);
      }
      drawnEncounter = match.encounter;
      return;
    }
    drawnEncounter = null;
    const seconds = deltaMs / 1000;
    if (player) {
      const changedRunner = runnerId !== match.controlledId;
      if (changedRunner) {
        runnerId = match.controlledId;
        progress = match.touchStartTick === null ? 0 : 1;
      }
      const runningWithInput = match.players[runnerId].moving && match.touchStartTick === null;
      const startsFromRest = progress === 0 && runningWithInput;
      const step = advanceRun(progress, runningWithInput, seconds);
      progress = step.progress;
      metres += step.metres;
      // The side-on shot streams the turf under its blades but holds the stands.
      if (step.metres > 0) {
        if (kits?.[runnerId]?.sideRun) pitch.stream(metres);
        else pitch.run(metres);
      }
      player.draw(seconds, step.speed, metres, startsFromRest || changedRunner);
    } else if (running || stadiumSpeed > 0) {
      const step = advance(stadiumSpeed, running, seconds);
      stadiumSpeed = step.speed;
      metres += step.metres;
      pitch.run(metres);
    }
  }
  update(0, 0);
  scene.events.on('update', update);
  scene.events.once('shutdown', () => {
    scene.events.off('update', update);
    control.onclick = null;
    control.hidden = true;
  });
}
