import Phaser from 'phaser';
import artwork from '../generated_images/exec-306c8519-9f62-42b2-b01d-399037bc164a.png';
import { debugMessage, loadingMessage } from './metrics.js';

/** @param {string} id */
function element(id) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node;
}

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
    this.add.image(width / 2, height / 2, 'rivera').setDisplaySize(width, height);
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
    width: 960,
    height: 540,
    scale: { mode: Phaser.Scale.NONE, autoRound: false },
    backgroundColor: '#14244a',
    scene: Pitch,
  });
} catch (error) {
  console.error(error);
  fail('Phaser could not start.');
}
