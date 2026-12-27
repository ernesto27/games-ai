import reference from '../generated_images/ortega-river-concept.png';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import { directions, gait, touchPhase } from './gait.js';
import { dribble } from './dribble.js';
import { topSpeed, advanceRun, stopSeconds } from './scroll.js';
import { drawPlayer } from './player.js';
import { expressions, portrait } from './portrait.js';
import { appearance, loadAppearances, runCadence } from './appearances.js';
import { createMatch } from './simulation.js';
import { preview } from './match.js';
import { roster } from './roster.js';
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
const base = selectKit(location.search);
const match = createMatch({
  ...preview,
  player: base.player,
  home: { ...preview.home, name: base.team },
});
const selector = element('player');
if (!(selector instanceof HTMLSelectElement)) throw new Error('Missing player selector');
const designs = match.players.map((p) => appearance(base, match, p));
for (const { team, player } of designs) {
  const key = team + '-' + player.number;
  selector.add(
    new Option(
      team +
        ' #' +
        player.number +
        ' · ' +
        (roster[team]?.[player.number]?.concept?.name ?? player.name),
      key,
    ),
  );
}
selector.value = new URLSearchParams(location.search).get('player') ?? '';
if (selector.selectedIndex < 0) selector.selectedIndex = match.controlledId;
selector.onchange = () => {
  const url = new URL(location.href);
  url.searchParams.set('player', selector.value);
  url.searchParams.delete('motion');
  location.assign(url);
};
const selected = designs[selector.selectedIndex];
const concept = roster[selected.team]?.[selected.player.number]?.concept;
const teamLabel = concept?.teamLabel ?? (selected.river ? 'River Plate ’97' : selected.team);
const title = (concept?.name ?? selected.player.name) + ' / ' + teamLabel;
document.title = title + ' • Character sheet';
element('title').textContent = selected.player.number + '  ' + title;
if (base.river) {
  if (selector.selectedIndex === match.controlledId) {
    const art = element('river-reference');
    art.setAttribute('href', reference);
    art.hidden = false;
  }
  element('stadium').setAttribute('href', './?scene=player&kit=river');
  element('switch').setAttribute('href', './sheet.html');
  element('switch').textContent = 'Rivera';
}
async function display() {
  const url = new URL(location.href);
  // Keepers only have their stadium scenes: there is no moving figure to inspect.
  const inspectable = !selected.goalKickAnimation;
  const motion = inspectable && url.searchParams.has('motion');
  if (concept && inspectable) {
    const link = element('motion-link');
    if (motion) url.searchParams.delete('motion');
    else url.searchParams.set('motion', '1');
    link.setAttribute('href', url.href);
    link.textContent = motion ? 'View portrait' : 'Inspect motion';
    link.hidden = false;
  }
  if (!concept || motion) {
    const [kit] = await loadAppearances([selected]);
    show(kit);
    element('motion-sheet').hidden = false;
    return;
  }
  const image = element('illustration');
  if (!(image instanceof HTMLImageElement)) throw new Error('Missing illustration');
  image.alt = `${concept.name} in the ${teamLabel} number ${selected.player.number} kit`;
  element('concept-caption').textContent =
    selected.team === match.away.name
      ? `Rival portrait · Move right from kickoff to face ${selected.team} #${selected.player.number}.`
      : selected.player.number === 1
        ? 'Character concept · Choose a receiver after a save.'
        : `Character concept · Pass to #${selected.player.number} in the stadium to control ${selected.player.name}.`;
  image.src = '.' + concept.src;
  element('original').setAttribute('href', '.' + concept.src);
  await image.decode();
  element('concept').hidden = false;
}
display().catch((error) => {
  const panel = element('art-error');
  panel.hidden = false;
  panel.querySelector('span')?.append(String(error));
  element('retry').onclick = () => location.reload();
});
/** @param {import('./appearances.js').Appearance} kit */
function show(kit) {
  const model = context('model');
  for (const [i, label] of ['Front', 'Profile', 'Rear'].entries()) {
    model.save();
    model.translate(174 + i * 324, 580);
    model.scale(1.1, 1.1);
    drawPlayer(model, (i * Math.PI) / 2, gait(0, 0, 0), 'Focused', kit, undefined, {
      motion: 'idle',
    });
    model.fillText(label, 0, 64);
    model.restore();
  }
  if (typeof kit.portrait === 'string') {
    expressions.forEach((label, i) => {
      model.save();
      model.translate(1200 + (i % 2) * 440, 162 + Math.floor(i / 2) * 330);
      model.fillText(label, 0, 138);
      model.scale(1.92, 1.92);
      portrait(model, 0, label, kit.portrait);
      model.restore();
    });
  } else {
    // A supplied head has a single expression. Show the body at two stride extremes.
    model.canvas.setAttribute('aria-label', 'Standing views, running stride and ball contact');
    for (const [i, label] of ['Stride', 'Ball contact'].entries()) {
      const phase = i === 0 ? 0.36 : touchPhase;
      const pose = gait(phase, topSpeed, 0);
      model.save();
      model.translate(1190 + i * 430, 580);
      model.fillText(label, 0, 82);
      model.scale(1.15, 1.15);
      drawPlayer(
        model,
        i === 0 ? Math.PI / 2 : 0,
        pose,
        'Focused',
        kit,
        i === 0 ? undefined : dribble(pose, phase * kit.strideMetres),
        { motion: 'run', progress: phase },
      );
      model.restore();
    }
  }
  const cycle = context('cycle');
  const frame = element('frame');
  if (!(frame instanceof HTMLInputElement)) throw new Error('Missing frame slider');
  const sequence = element('sequence');
  if (!(sequence instanceof HTMLSelectElement)) throw new Error('Missing sequence selector');
  for (const name of Object.keys(kit.animations)) {
    if (name !== 'run')
      sequence.add(
        new Option(
          name === 'dribble' ? 'Dribble duel' : name[0].toUpperCase() + name.slice(1),
          name,
        ),
      );
  }
  const render = (index = 0, stopping = false, strides = 0) => {
    const motion = sequence.value === 'stop' ? 'run' : sequence.value;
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
      drawPlayer(
        cycle,
        (i * Math.PI) / 4,
        pose,
        speed > 5 ? 'Calling' : 'Focused',
        kit,
        motion === 'run' ? ball : undefined,
        {
          motion: /** @type {import('./roster.js').Motion} */ (speed === 0 ? 'idle' : motion),
          progress: motion === 'run' ? pose.phase : index / 24,
        },
      );
      cycle.restore();
    });
  };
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
    const framesPerSecond = kit.runner && sequence.value === 'run' ? 12 * runCadence : 12;
    const initial = stopping && frame.valueAsNumber === 23 ? 0 : frame.valueAsNumber;
    // Slow playback makes the contact and flight phases easier to inspect.
    function tick(/** @type {number} */ now) {
      const elapsed = initial + Math.floor((Math.max(0, now - start) * framesPerSecond) / 1000);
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
}
