import Phaser from 'phaser';
import sky from '../generated_images/sky.png';
import cloud from '../generated_images/cloud.png';
import { createEnvironment } from './environment.js';
import artwork from '../generated_images/exec-ef5c2037-0e1e-45f9-b7cd-e644d2433b8d.png';
import { debugMessage, loadingMessage } from './metrics.js';

import '@fontsource/barlow-condensed/latin-800-italic.css';
import './layout.css';
import { renderHud, drawFormation, element } from './hud.js';
import { preview } from './match.js';

const environment = new URLSearchParams(location.search).get('scene') === 'environment';
if (environment)
  element('game').setAttribute('aria-label', 'Football stadium under a sunlit blue sky');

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
    this.load.once('loaderror', () =>
      fail(environment ? 'Could not load stadium artwork.' : 'Could not load Rivera artwork.'),
    );
    this.load.image('background', environment ? sky : artwork);
    if (environment) this.load.image('cloud', cloud);
  }

  create() {
    if (!retry.hidden) return;
    const { width, height } = this.scale;
    if (environment) {
      const control = element('run');
      if (!(control instanceof HTMLButtonElement)) throw new Error('Missing Run button');
      createEnvironment(this, control);
    } else {
      const background = this.add.image(0, 0, 'background').setOrigin(0);
      // Cover the scene from the top so the preview's baked-in scoreboard stays below it.
      background.setScale(Math.max(width / background.width, height / background.height));
    }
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
