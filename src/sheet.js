import reference from '../generated_images/ortega-river-concept.png';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import { directions, gait } from './gait.js';
import { dribble } from './dribble.js';
import { topSpeed, advanceRun, stopSeconds } from './scroll.js';
import { drawPlayer } from './player.js';
import { expressions, portrait } from './portrait.js';
import { selectKit } from './kits.js';
import { element } from './hud.js';

/** @param {string} id */
function context(id) {
  const el = element(id);
  if (!(el instanceof HTMLCanvasElement)) throw new Error('Missing canvas');
  const ctx = el.getContext('2d');
  if (!ctx) throw new Error('Missing context');
  ctx.textAlign = 'center';
  ctx.font = 'bold 29px sans-serif';
  ctx.fillStyle = '#163751';
  return ctx;
}
const kit = selectKit(location.search);
if (kit.river) {
  const art = element('river-reference');
  art.setAttribute('href', reference);
  art.hidden = false;
  document.title = 'Luna • River Plate 1997';
  element('title').textContent = '10  Luna / River Plate ’97';
  element('stadium').setAttribute('href', '/?scene=player&kit=river');
  element('switch').setAttribute('href', '/sheet.html');
  element('switch').textContent = 'Rivera';
}
const model = context('model');
for (const [i, label] of ['Front', 'Profile', 'Rear'].entries()) {
  model.save();
  model.translate(174 + i * 324, 580);
  model.scale(1.1, 1.1);
  drawPlayer(model, (i * Math.PI) / 2, gait(0, 0, 0), 'Focused', kit);
  model.fillText(label, 0, 64);
  model.restore();
}
expressions.forEach((label, i) => {
  model.save();
  model.translate(1200 + (i % 2) * 440, 162 + Math.floor(i / 2) * 330);
  model.fillText(label, 0, 138);
  model.scale(1.92, 1.92);
  portrait(model, 0, label, kit.river);
  model.restore();
});

const cycle = context('cycle');
const frame = element('frame');
if (!(frame instanceof HTMLInputElement)) throw new Error('Missing frame slider');
const sequence = element('sequence');
if (!(sequence instanceof HTMLSelectElement)) throw new Error('Missing sequence selector');
function render(index = 0, stopping = false, strides = 0) {
  const { speed, metres } = stopping
    ? advanceRun(1, false, (index / 23) * stopSeconds)
    : { speed: topSpeed, metres: kit.strideMetres * (strides + index / 24) };
  const pose = gait((metres / kit.strideMetres) % 1, speed, 0);
  const ball = dribble(pose, metres);
  element('count').textContent = `${index + 1} / 24`;
  cycle.clearRect(0, 0, cycle.canvas.width, cycle.canvas.height);
  directions.forEach((name, i) => {
    cycle.save();
    cycle.translate(300 + (i % 4) * 600, 470 + Math.floor(i / 4) * 560);
    cycle.fillText(name, 0, 67);
    cycle.scale(0.87, 0.87);
    drawPlayer(cycle, (i * Math.PI) / 4, pose, speed > 5 ? 'Calling' : 'Focused', kit, ball);
    cycle.restore();
  });
}
const play = element('play');
let animation = 0;
function pause() {
  cancelAnimationFrame(animation);
  animation = 0;
  play.textContent = 'Play';
}
sequence.onchange = () => {
  pause();
  frame.valueAsNumber = 0;
  render(0, sequence.value === 'stop');
};
frame.oninput = () => {
  pause();
  render(frame.valueAsNumber, sequence.value === 'stop');
};
play.onclick = () => {
  if (animation) return pause();
  play.textContent = 'Pause';
  const start = performance.now();
  const stopping = sequence.value === 'stop';
  const initial = stopping && frame.valueAsNumber === 23 ? 0 : frame.valueAsNumber;
  // Slow playback makes the contact and flight phases easier to inspect.
  function tick(/** @type {number} */ now) {
    const elapsed = initial + Math.floor((Math.max(0, now - start) * 12) / 1000);
    const index = stopping ? Math.min(elapsed, 23) : elapsed % 24;
    if (frame instanceof HTMLInputElement && index !== frame.valueAsNumber) {
      frame.valueAsNumber = index;
      render(index, stopping, Math.floor(elapsed / 24));
    }
    if (stopping && index === 23) return pause();
    animation = requestAnimationFrame(tick);
  }
  animation = requestAnimationFrame(tick);
};
render();
