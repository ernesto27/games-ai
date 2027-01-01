import { watchMatch } from './spectator.js';
import { createPause } from './pause.js';
import { formationMenu } from './formationMenu.js';
import { createCinema } from './cinema.js';
import { commandMenu } from './commandMenu.js';
import { createMatch, createRunner, skipToHalfEnd } from './simulation.js';
import { keyboard } from './mapControls.js';
import Phaser from 'phaser';
import sky from '../generated_images/sky.webp';
import cloud from '../generated_images/cloud.webp';
import { startPreview } from './preview.js';
import artwork from '../generated_images/exec-ef5c2037-0e1e-45f9-b7cd-e644d2433b8d.png';
import { loadingScreen } from './loadingScreen.js';
import { startMenu } from './startMenu.js';
import { createMusic } from './music.js';
import { muteButton } from './muteButton.js';
import { debugMessage, loadingMessage } from './metrics.js';

import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/press-start-2p/latin-400.css';
import './layout.css';
import { renderHud, drawFormation, element, liveHud } from './hud.js';
import { appearance, loadAppearances, matchArtwork } from './appearances.js';
import { selectKit } from './kits.js';
import { forceCorner, forceFoul } from './encounters.js';
import { preview } from './match.js';

// The root URL opens the River–Boca match. The Phase 1 still moved to ?scene=preview.
if (!new URLSearchParams(location.search).has('scene'))
  history.replaceState(null, '', './?scene=player&kit=river');
const mode = new URLSearchParams(location.search).get('scene');
const kit = selectKit(mode === 'player' || mode === 'ai' ? location.search : '');
const environment = mode === 'environment' || mode === 'player';
if (mode === 'environment')
  element('game').setAttribute('aria-label', 'Football stadium under a sunlit blue sky');

if (kit.river) {
  element('ai-link').setAttribute('href', './?scene=ai&kit=river');
  element('practice').setAttribute('href', './?scene=player&kit=river');
  element('home-mark').setAttribute('fill', kit.sash);
  element('home-mark').setAttribute('d', 'M5 6H17L41 28Q40 34 34 38L5 12Z');
  element('sheet-link').setAttribute('href', './sheet.html?kit=river');
  element('swap').setAttribute('href', './?scene=player');
  element('swap').textContent = 'Rivera';
}
const initial = {
  ...preview,
  player: kit.player,
  home: { ...preview.home, name: kit.team, formation: kit.formation },
};
const level = new URLSearchParams(location.search).get('difficulty');
const difficulty = level === 'easy' || level === 'hard' ? level : 'normal';
const knockout = new URLSearchParams(location.search).get('format') === 'knockout';
const match = createMatch(initial, 1, mode === 'ai' ? difficulty : undefined, knockout);
if (match.ai) match.ai.techniques = new URLSearchParams(location.search).get('specials') === 'on';
const openingPlayer = match.players[match.controlledId];
if (mode === 'player') {
  document.body.classList.add('player-scene');
  element('game').setAttribute('aria-label', openingPlayer.name + ' en la cancha');
}
renderHud({ ...initial, player: openingPlayer });
const renderMap = drawFormation(match);

const status = element('status');
const debug = element('debug');
const retry = element('retry');

// B shows and hides the debug tools. There is no button, so nothing covers the match.
window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyB' || event.repeat) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (match.ai || document.querySelector('dialog[open]')) return;
  event.preventDefault();
  debug.hidden = !debug.hidden;
});
retry.onclick = () => location.reload();
const loading = loadingScreen();

/** @param {string} message */
function fail(message) {
  status.textContent = message;
  retry.hidden = false;
  loading.hide();
}

class Pitch extends Phaser.Scene {
  /** @param {import('./appearances.js').Appearance[]} kits */
  constructor(kits) {
    super('Pitch');
    this.kits = kits;
  }

  preload() {
    status.textContent = loadingMessage(0);
    this.load.on('progress', (/** @type {number} */ progress) => {
      if (retry.hidden) status.textContent = loadingMessage(progress);
      loading.stadium(progress);
    });
    this.load.once('loaderror', () =>
      fail(environment ? 'No se pudo cargar el estadio.' : 'No se pudo cargar a Rivera.'),
    );
    this.load.image('background', environment ? sky : artwork);
    if (environment) this.load.image('cloud', cloud);
    // River host Boca at the Monumental: its painting stands behind the live view, the duels
    // and River's passes and shots.
    if (environment && kit.river) this.load.image('monumental', './scenes/monumental.webp');
    if (mode === 'player' && kit.river) this.load.image('referee', './scenes/castrilli.webp');
  }

  create() {
    if (!retry.hidden) return;
    const { width, height } = this.scale;
    if (environment) {
      const control = element('run');
      if (!(control instanceof HTMLButtonElement)) throw new Error('Missing Run button');

      if (mode === 'player') {
        const music = createMusic();
        // Before every other key listener, so its key guard runs first.
        const menu = startMenu((difficultyMode) => {
          match.mode = difficultyMode;
          music.play();
        });
        this.events.once('shutdown', () => {
          menu.close();
          music.stop();
        });
        const controls = new AbortController();
        const end = element('match-end');
        if (!(end instanceof HTMLDialogElement)) throw new Error('Missing match end dialog');
        const finalScore = element('match-end-score');
        end.addEventListener('cancel', (event) => event.preventDefault(), {
          signal: controls.signal,
        });
        element('play-again').addEventListener('click', () => location.reload(), {
          signal: controls.signal,
        });
        this.events.once('shutdown', () => end.close());
        muteButton(music.mute, controls.signal);
        const tactics = element('match-tactics');
        const options = formationMenu(match, () => pause.resume(), controls.signal);
        tactics.hidden = false;
        this.events.once('shutdown', () => {
          tactics.hidden = true;
        });
        // Pausing the scene freezes the match, the cinematic, the stadium and the runner.
        const pause = createPause((paused) => {
          if (paused) {
            music.pause();
            this.scene.pause();
            // Freeze the plays before opening the options.
            for (const id of ['command', 'switch-player'])
              /** @type {HTMLButtonElement} */ (element(id)).disabled = true;
            options.open(!cinema.playing && !match.encounter);
          } else {
            options.close();
            music.play();
            this.scene.resume();
            // The command menu re-enables Command on the next frame.
            /** @type {HTMLButtonElement} */ (element('switch-player')).disabled = false;
          }
        }, controls.signal);
        this.events.once('shutdown', () => controls.abort());
        const { readInput } = keyboard(this);
        const cinema = createCinema(this, this.kits, music.playKick);
        const run = createRunner(match);
        const render = liveHud(match);
        // Play each new action once, whether the user confirmed it or the CPU chose it.
        let played = match.lastAction;
        const playLatest = () => {
          if (match.lastAction === played) return;
          played = match.lastAction;
          if (!played) return;
          cinema.play(match);
          render(cinema.playing);
        };
        const playShot = () => {
          cinema.playShot(match);
          render(cinema.playing);
        };
        const syncMenu = commandMenu(this, match, playLatest, playShot);
        const recipient = element('recipient');
        if (!(recipient instanceof HTMLSelectElement)) throw new Error('Missing recipient');
        element('ball-tools').hidden = false;
        recipient.replaceChildren(
          ...match.players.map(
            (p) =>
              new Option(
                `${p.team === 'home' ? match.home.name : match.away.name} #${p.number}`,
                String(p.id),
              ),
          ),
        );
        recipient.value = String(match.controlledId);
        recipient.onchange = () => {
          const { x, y } = match.players[Number(recipient.value)];
          match.lastAction = null;
          match.ball = { x, y, ownerId: null };
        };
        // Play River's drawn interception and goal celebration on demand, without changing the
        // match. Both star the controlled River outfielder, or the first one.
        const riverOutfielder = () => {
          const river = match.players.filter((p) => p.team === 'home' && p.role !== 'keeper');
          return river.find((p) => p.id === match.controlledId) ?? river[0];
        };
        const intercept = element('debug-intercept');
        intercept.hidden = false;
        intercept.onclick = () => {
          if (cinema.playing || match.encounter) return;
          const interceptor = riverOutfielder();
          const passer = match.players.find((p) => p.team === 'away' && p.number === 10);
          if (!interceptor || !passer) return;
          cinema.rehearse(match, {
            action: 'Pass',
            outcome: 'Intercepted',
            actorId: passer.id,
            playerId: interceptor.id,
            faced: [],
            critical: false,
          });
          render(cinema.playing);
        };
        const celebrate = element('debug-celebrate');
        celebrate.hidden = false;
        celebrate.onclick = () => {
          if (cinema.playing || match.encounter) return;
          const scorer = riverOutfielder();
          const keeper = match.players.find((p) => p.team === 'away' && p.role === 'keeper');
          if (!scorer || !keeper) return;
          // Only the celebration of a made-up goal: no shot, no keeper, no score change.
          cinema.rehearse(
            match,
            {
              action: 'Shoot',
              outcome: 'Goal',
              actorId: scorer.id,
              playerId: scorer.id,
              faced: [keeper.id],
              critical: false,
            },
            'celebrate',
          );
          render(cinema.playing);
        };
        const head = element('debug-header');
        head.hidden = false;
        head.onclick = () => {
          if (cinema.playing || match.encounter) return;
          const header = riverOutfielder();
          const keeper = match.players.find((p) => p.team === 'away' && p.role === 'keeper');
          if (!header || !keeper) return;
          // Only the header's own strike of a made-up saved shot: the match is not touched.
          cinema.rehearse(
            match,
            {
              action: 'Shoot',
              outcome: 'Saved',
              actorId: header.id,
              playerId: keeper.id,
              faced: [keeper.id],
              critical: false,
              header: true,
            },
            'strike',
          );
          render(cinema.playing);
        };
        const corner = element('debug-corner');
        const rivalCorner = element('debug-rival-corner');
        corner.hidden = rivalCorner.hidden = false;
        const halfEnd = element('debug-half-end');
        halfEnd.hidden = false;
        halfEnd.onclick = () => skipToHalfEnd(match);
        const whistleSound = element('debug-foul-sound');
        whistleSound.hidden = false;
        whistleSound.onclick = music.playWhistle;
        const foul = element('debug-foul');
        const rivalFoul = element('debug-rival-foul');
        foul.hidden = rivalFoul.hidden = false;
        const penalty = element('debug-penalty');
        const rivalPenalty = element('debug-rival-penalty');
        penalty.hidden = rivalPenalty.hidden = false;
        penalty.onclick = () => {
          if (!cinema.playing) forceFoul(match, 'home', true);
        };
        rivalPenalty.onclick = () => {
          if (!cinema.playing) forceFoul(match, 'away', true);
        };
        foul.onclick = () => {
          if (!cinema.playing) forceFoul(match, 'home');
        };
        rivalFoul.onclick = () => {
          if (!cinema.playing) forceFoul(match, 'away');
        };
        /** @param {'home'|'away'} side */
        const giveCorner = (side) => {
          if (cinema.playing || match.encounter) return;
          forceCorner(match, side);
          if (match.corner) cinema.playReferee(match, 'Corner');
        };
        corner.onclick = () => giveCorner('home');
        rivalCorner.onclick = () => giveCorner('away');
        this.events.once('shutdown', () => {
          recipient.onchange = null;
          element('ball-tools').hidden = true;
          intercept.onclick = null;
          intercept.hidden = true;
          celebrate.onclick = null;
          celebrate.hidden = true;
          head.onclick = null;
          head.hidden = true;
          corner.onclick = rivalCorner.onclick = null;
          corner.hidden = rivalCorner.hidden = true;
          halfEnd.onclick = null;
          halfEnd.hidden = true;
          whistleSound.onclick = null;
          whistleSound.hidden = true;
          foul.onclick = rivalFoul.onclick = null;
          foul.hidden = rivalFoul.hidden = true;
          penalty.onclick = rivalPenalty.onclick = null;
          penalty.hidden = rivalPenalty.hidden = true;
        });
        // The referee opens each half and ends the match, after any play still on screen.
        /** @type {string | null} */
        let whistled = null;
        const blowWhistle = () => {
          if (match.half === whistled) return;
          whistled = match.half;
          // Bring the clock, half and score up to date before he covers the pitch.
          render();
          cinema.playReferee(match);
        };
        /** @param {number} _time @param {number} deltaMs */
        const updateMatch = (_time, deltaMs) => {
          if (menu.isOpen() || end.open) return;
          // Before play moves on: a rival may close in on this very frame and open his own menu.
          if (!match.encounter) cinema.release();
          if (cinema.playing) cinema.update(deltaMs);
          else if (match.half === whistled) {
            run(deltaMs, readInput);
            playLatest();
          }
          // Wait for the scenes to end, so the music never gives away who wins the ball. While it
          // is loose, the last team's track goes on.
          if (!cinema.playing && match.ball.ownerId !== null)
            music.possession(match.players[match.ball.ownerId].team === 'home' ? 'home' : 'away');
          music.goal(cinema.goal);
          const whistle = cinema.whistle;
          music.whistle(Boolean(whistle), Boolean(whistle?.call));
          if (!cinema.playing) blowWhistle();
          if (cinema.playing) return;
          if (match.half === 'FT') {
            const { home, away } = match;
            finalScore.textContent = `${home.name} ${home.score} – ${away.score} ${away.name}`;
            end.showModal();
            return;
          }
          syncMenu();
          render();
          renderMap();
          if (match.ball.ownerId !== null && recipient.selectedIndex !== match.ball.ownerId)
            recipient.selectedIndex = match.ball.ownerId;
        };
        this.events.on('update', updateMatch);
        this.events.once('shutdown', () => this.events.off('update', updateMatch));
        startPreview(this, control, this.kits, match, cinema);
      } else startPreview(this, control, null, match);
    } else {
      const background = this.add.image(0, 0, 'background').setOrigin(0);
      // Cover the scene from the top so the preview's baked-in scoreboard stays below it.
      background.setScale(Math.max(width / background.width, height / background.height));
    }
    this.game.events.once('postrender', () => {
      loading.hide();
      status.textContent = `Phaser ${Phaser.VERSION} · Canvas ready · ${width} × ${height}`;
    });
    this.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => {
        if (debug.hidden) return;
        const { actualFps, rawDelta } = this.game.loop;
        element('timing').textContent = debugMessage(actualFps, rawDelta, this.scene.key);
      },
    });
  }
}

if (match.ai) {
  loading.hide();
  watchMatch(match, match.ai, renderMap);
} else void start();

async function start() {
  /** @type {import('./appearances.js').Appearance[]} */
  let kits = [];
  if (mode === 'player') {
    status.textContent = 'Loading player artwork…';
    try {
      kits = await loadAppearances(
        match.players.map((p) => matchArtwork(appearance(kit, match, p))),
        loading.players,
      );
    } catch (error) {
      fail(error instanceof Error ? error.message : 'No se pudieron cargar los jugadores.');
      return;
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
      scene: new Pitch(kits),
    });
  } catch (error) {
    console.error(error);
    fail('No se pudo iniciar el juego.');
  }
}
