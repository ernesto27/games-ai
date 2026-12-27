import { element } from './hud.js';

const blockCount = 20;
// The players' drawings are most of the download; Phaser then loads the stadium.
const playerShare = 0.9;

/** The black screen with the block bar that covers the page until the match can start. */
export function loadingScreen() {
  const screen = element('loading');
  const bar = element('loading-bar');
  const blocks = Array.from({ length: blockCount }, () => document.createElement('i'));
  bar.replaceChildren(...blocks);
  /** @param {number} progress From 0 to 1. */
  function show(progress) {
    const percent = Math.floor(progress * 100);
    element('loading-percent').textContent = percent + '%';
    bar.setAttribute('aria-valuenow', String(percent));
    blocks.forEach((block, i) =>
      block.classList.toggle('on', i < Math.floor(progress * blockCount)),
    );
  }
  show(0);
  return {
    /** @param {number} progress */
    players: (progress) => show(progress * playerShare),
    /** @param {number} progress */
    stadium: (progress) => show(playerShare + progress * (1 - playerShare)),
    hide() {
      screen.hidden = true;
    },
  };
}
