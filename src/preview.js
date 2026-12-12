import { dribble } from './dribble.js';
import { advance, advanceRun } from './scroll.js';
import { createEnvironment } from './environment.js';
import { gait } from './gait.js';
import { drawPlayer } from './player.js';
import { element } from './hud.js';

/** @typedef {ReturnType<typeof import('./kits.js').selectKit>} Kit */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @param {import('phaser').Scene} scene @param {Kit} kit @param {Match} match */
function createPlayer(scene, kit, match) {
  const tools = element('player-tools');
  tools.hidden = false;
  const texture = scene.textures.createCanvas('player', 580, 592);
  if (!texture) throw new Error('Could not create player texture');
  const sprite = scene.add.image(scene.scale.width / 2, 0, 'player').setOrigin(0.5, 0);
  scene.events.once('shutdown', () => {
    tools.hidden = true;
    scene.textures.remove('player');
  });
  const ctx = texture.context;
  ctx.translate(290, 532);
  let seconds = 0;
  /** @param {number} delta @param {number} speed @param {number} metres */
  function draw(delta, speed, metres) {
    seconds = speed > 0 ? seconds + delta : 0;
    ctx.clearRect(-290, -532, 580, 592);
    // A still stance at either end keeps breathing from snapping back on release.
    const pose = gait((metres / kit.strideMetres) % 1, speed, 0);
    drawPlayer(
      ctx,
      0,
      pose,
      seconds % 3.8 > 3.68 ? 'Blink' : speed > 5 ? 'Calling' : 'Focused',
      kit,
      match.ball.ownerId === match.controlledId ? dribble(pose, metres) : undefined,
    );
  }
  return { sprite, draw };
}

/** @param {import('phaser').Scene} scene @param {HTMLButtonElement} control @param {Kit|null} kit @param {Match} match @param {{playing:boolean}} [cinema] */
export function startPreview(scene, control, kit, match, cinema) {
  const scroll = createEnvironment(scene);
  const player = kit ? createPlayer(scene, kit, match) : null;
  let stadiumSpeed = 0;
  let progress = 0;
  let metres = 0;
  let running = false;
  if (!kit) {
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
    if (match.encounter || cinema?.playing) return;
    const seconds = deltaMs / 1000;
    if (player) {
      const step = advanceRun(progress, match.players[match.controlledId].moving, seconds);
      progress = step.progress;
      metres += step.metres;
      if (step.metres > 0) scroll(metres);
      player.draw(seconds, step.speed, metres);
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
