import { dribble } from './dribble.js';
import { advance, topSpeed } from './scroll.js';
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
  scene.add.image(scene.scale.width / 2, 0, 'player').setOrigin(0.5, 0);
  scene.events.once('shutdown', () => {
    tools.hidden = true;
    scene.textures.remove('player');
  });
  const ctx = texture.context;
  ctx.translate(290, 532);
  let seconds = 0;
  /** @param {number} delta @param {number} speed @param {number} metres */
  return (delta, speed, metres) => {
    seconds += delta;
    ctx.clearRect(-290, -532, 580, 592);
    const pose = gait((metres / kit.strideMetres) % 1, speed, seconds);
    drawPlayer(
      ctx,
      0,
      pose,
      seconds % 3.8 > 3.68 ? 'Blink' : speed > 5 ? 'Calling' : 'Focused',
      kit,
      match.ball.ownerId === match.controlledId ? dribble(pose, metres) : undefined,
    );
  };
}

/** @param {import('phaser').Scene} scene @param {HTMLButtonElement} control @param {Kit|null} kit @param {Match} match */
export function startPreview(scene, control, kit, match) {
  const scroll = createEnvironment(scene);
  const player = kit ? createPlayer(scene, kit, match) : null;
  let speed = kit ? topSpeed : 0;
  let metres = 0;
  let running = !!kit;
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
    if (match.encounter) return;
    const seconds = deltaMs / 1000;
    if (running || speed > 0) {
      const step = advance(speed, running, seconds);
      speed = step.speed;
      metres += step.metres;
      scroll(metres);
    }
    player?.(seconds, speed, metres);
  }
  update(0, 0);
  scene.events.on('update', update);
  scene.events.once('shutdown', () => {
    scene.events.off('update', update);
    control.onclick = null;
    control.hidden = true;
  });
}
