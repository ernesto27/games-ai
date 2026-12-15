import { playback, sequence, shotWindup } from './director.js';
import { drawScene } from './cinematicArt.js';
import { bindings } from './mapControls.js';
import { element } from './hud.js';

/** @param {import('phaser').Scene} scene
 * @param {import('./appearances.js').Appearance[]} kits
 */
export function createCinema(scene, kits) {
  const texture = scene.textures.createCanvas('cinema', scene.scale.width, scene.scale.height);
  if (!texture) throw new Error('Could not create cinematic texture');
  const screen = scene.add.image(0, 0, 'cinema').setOrigin(0).setDepth(1).setVisible(false);
  const sky = scene.textures.get('background').getSourceImage();
  const cloud = scene.textures.get('cloud').getSourceImage();
  if (!(sky instanceof HTMLImageElement && cloud instanceof HTMLImageElement))
    throw new Error('Missing pass sky artwork');
  const backdrop = { sky, cloud };
  const controls = element('playback');
  const speed = element('speed');
  const skip = element('skip');
  const tools = element('player-tools');
  const listeners = new AbortController();
  const { signal } = listeners;
  /** @type {ReturnType<typeof playback>|null} */
  let movie = null;
  let receiving = false;
  function changeSpeed() {
    if (!movie) return;
    movie.changeSpeed();
    speed.textContent = `${movie.rate}×`;
  }
  /** @param {ReturnType<typeof playback>} next @param {boolean} pass */
  function start(next, pass) {
    receiving = pass;
    movie = next;
    controls.hidden = false;
    tools.inert = true;
    speed.textContent = '1×';
    screen.setVisible(true);
    skip.focus({ preventScroll: true });
  }
  function finish() {
    movie = null;
    controls.hidden = true;
    tools.inert = false;
    screen.setVisible(false);
  }
  speed.addEventListener('click', changeSpeed, { signal });
  skip.addEventListener('click', () => movie?.skip(), { signal });
  window.addEventListener(
    'keydown',
    (event) => {
      if (!movie || event.altKey || event.ctrlKey || event.metaKey || event.code === 'Tab') return;
      // Track held directions through a completed pass. The simulation stays frozen until contact.
      if (receiving && bindings.has(event.code)) return;
      event.stopPropagation();
      if (event.code === 'Enter' && !event.repeat) return;
      event.preventDefault();
      if (event.repeat) return;
      if (event.code === 'Escape' || event.code === 'Space') movie.skip();
      if (event.code === 'KeyF') changeSpeed();
    },
    { signal, capture: true },
  );
  scene.events.once('shutdown', () => {
    listeners.abort();
    finish();
    scene.textures.remove('cinema');
  });
  return {
    get playing() {
      return movie !== null;
    },
    /** @param {ReturnType<typeof import('./simulation.js').createMatch>} match */
    play(match) {
      if (!match.lastAction) return;
      start(
        playback(sequence(match.lastAction, match.players)),
        match.lastAction.outcome === 'Pass complete',
      );
    },
    /** Show a pending rival shot flying in before the keeper picks a save.
     * @param {ReturnType<typeof import('./simulation.js').createMatch>} match */
    playShot(match) {
      start(playback(shotWindup(match.controlledId, match.players)), false);
    },
    /** @param {number} deltaMs */
    update(deltaMs) {
      if (!movie) return;
      movie.advance(deltaMs);
      const frame = movie.frame;
      if (!frame) return finish();
      drawScene(texture.context, kits, frame, backdrop);
    },
  };
}
