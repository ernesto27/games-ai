import { dribble } from './dribble.js';
import { advance, advanceRun, topSpeed } from './scroll.js';
import { createEnvironment } from './environment.js';
import { gait, touchPhase } from './gait.js';
import { drawPlayer } from './player.js';
import { element } from './hud.js';

/** @typedef {import('./appearances.js').Appearance} Kit */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @param {import('phaser').Scene} scene @param {Kit[]} kits @param {Match} match */
function createPlayer(scene, kits, match) {
  const tools = element('player-tools');
  tools.hidden = false;
  const texture = scene.textures.createCanvas('player', 580, 592);
  if (!texture) throw new Error('Could not create player texture');
  // Draw the runner larger than his texture, like a closer camera. His head keeps its place
  // near the top while his boots and the ball run off the bottom edge.
  const drawScale = 1.18;
  const pinned = 0.12;
  const sprite = scene.add
    .image(scene.scale.width / 2, scene.scale.height * pinned, 'player')
    .setOrigin(0.5, pinned)
    .setScale(drawScale);
  scene.events.once('shutdown', () => {
    tools.hidden = true;
    scene.textures.remove('player');
  });
  const ctx = texture.context;
  // Leave room for the hair at rest and the ball shadow at full stride.
  const playerScale = 1.08;
  const standingGroundY = 550;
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
    const pose = gait(phase, speed, breathe ? idleSeconds : 0);
    const usesSharedRunner = kit.runner && (kit.team === 'RIV' || kit.team === 'BOC');
    const scale = usesSharedRunner ? 1.11 + 0.04 * pose.swing : playerScale;
    ctx.save();
    ctx.translate(ctx.canvas.width / 2, standingGroundY - 16 * pose.swing);
    ctx.scale(scale, scale);
    drawPlayer(
      ctx,
      0,
      pose,
      seconds % 3.8 > 3.68 ? 'Blink' : speed > 5 ? 'Calling' : 'Focused',
      kit,
      match.ball.ownerId === match.controlledId ? dribble(pose, metres) : undefined,
      { motion: speed > 0 ? 'run' : 'idle', progress: speed > 0 ? pose.phase : idleSeconds % 1 },
    );
    ctx.restore();
  }
  return { sprite, draw };
}

/** @param {import('phaser').Scene} scene @param {HTMLButtonElement} control @param {Kit[]|null} kits @param {Match} match @param {{playing:boolean}} [cinema] */
export function startPreview(scene, control, kits, match, cinema) {
  const scroll = createEnvironment(scene);
  const player = kits ? createPlayer(scene, kits, match) : null;
  let stadiumSpeed = 0;
  let runnerId = match.controlledId;
  let progress = 0;
  let metres = 0;
  let running = false;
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
    if (cinema?.playing) return;
    if (match.encounter) {
      // A catch changes the visible player before the paused receiver map opens.
      if (player && runnerId !== match.controlledId) {
        runnerId = match.controlledId;
        progress = 0;
        player.draw(0, 0, metres, true);
      }
      return;
    }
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
      if (step.metres > 0) scroll(metres);
      player.draw(seconds, step.speed, metres, startsFromRest || changedRunner);
    } else if (running || stadiumSpeed > 0) {
      const step = advance(stadiumSpeed, running, seconds);
      stadiumSpeed = step.speed;
      metres += step.metres;
      scroll(metres);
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
