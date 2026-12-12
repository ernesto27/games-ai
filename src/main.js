import Phaser from 'phaser';
import artwork from '../generated_images/exec-ef5c2037-0e1e-45f9-b7cd-e644d2433b8d.png';
import { debugMessage, loadingMessage } from './metrics.js';

import '@fontsource/barlow-condensed/latin-800-italic.css';
import './layout.css';
import { renderHud, drawFormation, element } from './hud.js';
import { preview } from './match.js';

renderHud(preview);
drawFormation();

const status = element('status');
const debug = element('debug');
const toggle = element('toggle');
const retry = element('retry');

toggle.onclick = () => {
  debug.hidden = !debug.hidden;
  toggle.setAttribute('aria-pressed', String(!debug.hidden));
};
retry.onclick = () => location.reload();

/** @param {string} message */
function fail(message) {
  status.textContent = message;
  retry.hidden = false;
}

class Pitch extends Phaser.Scene {
  constructor() {
    super('Pitch');
  }

  preload() {
    status.textContent = loadingMessage(0);
    this.load.on('progress', (/** @type {number} */ progress) => {
      if (retry.hidden) status.textContent = loadingMessage(progress);
    });
    this.load.once('loaderror', () => fail('Could not load Rivera artwork.'));
    this.load.image('rivera', artwork);
  }

  create() {
    if (!this.textures.exists('rivera')) return;
    const { width, height } = this.scale;
    // Frame the illustration above the artwork's baked-in scoreboard.
    this.add
      .image(0, 0, 'rivera')
      .setOrigin(0)
      .setDisplaySize(width, (width * 941) / 1672);
    this.game.events.once('postrender', () => {
      status.textContent = `Phaser ${Phaser.VERSION} · Canvas ready · ${width} × ${height}`;
    });
    this.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => {
        if (debug.hidden) return;
        const { actualFps, rawDelta } = this.game.loop;
        debug.textContent = debugMessage(actualFps, rawDelta, this.scene.key);
      },
    });
  }
}

try {
  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: 'game',
    width: 1280,
    height: 592,
    scale: { mode: Phaser.Scale.NONE, autoRound: false },
    backgroundColor: '#14244a',
    scene: Pitch,
  });
} catch (error) {
  console.error(error);
  fail('Phaser could not start.');
}
