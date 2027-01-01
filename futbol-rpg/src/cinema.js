import { playback, playResolvedAction, refereeCall, sequence, shotWindup } from './director.js';
import { drawScene, kickContact } from './cinematicArt.js';
import { pendingShot } from './encounters.js';
import { driveShot } from './techniques.js';
import { bindings } from './mapControls.js';
import { element } from './hud.js';
import { runnerHeight } from './runnerSprites.js';
import { addStripAnimation, removeStripAnimations } from './spriteAnimations.js';

/** @param {import('phaser').Scene} scene
 * @param {import('./appearances.js').Appearance[]} kits
 * @param {ReturnType<typeof import('./music.js').createMusic>['playKick']} playKickSound
 */
export function createCinema(scene, kits, playKickSound) {
  const texture = scene.textures.createCanvas('cinema', scene.scale.width, scene.scale.height);
  if (!texture) throw new Error('Could not create cinematic texture');
  const screen = scene.add.image(0, 0, 'cinema').setOrigin(0).setDepth(1).setVisible(false);
  /** @type {Set<string>} */
  const shotKeys = new Set();
  for (const { shotAnimation: strips } of kits) {
    if (!strips) continue;
    const { frames, fps, holdMs } = strips;
    addStripAnimation(scene, shotKeys, strips.src, { frames, fps, holdMs, repeat: 0 });
  }
  // A drawn shooter plays over the canvas. Mirrored, his ball leaves toward the right,
  // where the flight scene carries it to goal.
  const shooter = scene.add.sprite(0, 0, '__DEFAULT').setDepth(2).setFlipX(true);
  shooter.setVisible(false);
  const sky = scene.textures.get('background').getSourceImage();
  const cloud = scene.textures.get('cloud').getSourceImage();
  if (!(sky instanceof HTMLImageElement && cloud instanceof HTMLImageElement))
    throw new Error('Missing pass sky artwork');
  const stands = scene.textures.exists('monumental')
    ? scene.textures.get('monumental').getSourceImage()
    : undefined;
  if (stands && !(stands instanceof HTMLImageElement))
    throw new Error('Missing Monumental artwork');
  const referee = scene.textures.exists('referee')
    ? scene.textures.get('referee').getSourceImage()
    : undefined;
  if (referee && !(referee instanceof HTMLImageElement)) throw new Error('Missing referee artwork');
  const backdrop = { sky, cloud, stands, referee };
  const tools = element('player-tools');
  const listeners = new AbortController();
  const { signal } = listeners;
  /** @type {ReturnType<typeof playback>|null} */
  let movie = null;
  /** The movie whose shot already started, so the shot plays once.
   * @type {ReturnType<typeof playback>|null} */
  let shotMovie = movie;
  let kickPlayed = false;
  /** @type {ReturnType<typeof playKickSound>} */
  let kickSound;
  /** @param {ReturnType<typeof playback>} next @param {boolean} [oneTwo] */
  function start(next, oneTwo = false) {
    movie = next;
    kickPlayed = false;
    kickSound = undefined;
    document.body.classList.add('cinematic');
    document.body.classList.toggle('one-two', oneTwo);
    tools.inert = true;
    screen.setVisible(true);
  }
  function hideShooter() {
    shooter.anims.stop();
    shooter.setVisible(false);
  }
  /** Start the shot once per movie and keep it over the shooter's spot on the canvas.
   * @param {import('./cinematicArt.js').ShooterSprite|undefined} placement
   * @param {number} clipMs Length of the strike clip at 1×. */
  function showShooter(placement, clipMs) {
    if (!movie || !placement) return hideShooter();
    const { strips } = placement;
    if (shotMovie !== movie) {
      shotMovie = movie;
      shooter.play(strips.src.src);
    }
    // Fit test-animations' pace to the clip and follow the playback speed key.
    const shotMs =
      (strips.frames * 1000) / strips.fps + strips.holdMs.reduce((sum, ms) => sum + ms, 0);
    shooter.anims.timeScale = (movie.rate * shotMs) / clipMs;
    shooter
      .setPosition(placement.x, placement.y)
      .setOrigin(0.5, strips.sole / shooter.height)
      .setScale((placement.scale * runnerHeight(1)) / strips.height)
      .setVisible(true);
  }
  /** @param {boolean} [held] Keep the last picture behind the menu. */
  function finish(held = false) {
    hideShooter();
    movie = null;
    tools.inert = false;
    screen.setVisible(held);
    document.body.classList.remove('cinematic', 'referee', 'interception', 'one-two');
  }
  window.addEventListener(
    'keydown',
    (event) => {
      if (
        !movie ||
        document.body.classList.contains('paused') ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.code === 'Tab'
      )
        return;
      // Track held directions through every scene, so play resumes with the keys that are
      // down, diagonals included. The simulation stays frozen until then.
      if (bindings.has(event.code)) return;
      event.stopPropagation();
      event.preventDefault();
      if (event.repeat) return;
      if (['Escape', 'Space'].includes(event.code)) {
        kickSound?.stop();
        kickSound = undefined;
        movie.skip();
      }
      if (event.code === 'KeyF') {
        movie.changeSpeed();
        kickSound?.speed(movie.rate);
      }
    },
    { signal, capture: true },
  );
  scene.events.once('shutdown', () => {
    listeners.abort();
    finish();
    scene.textures.remove('cinema');
    removeStripAnimations(scene, shotKeys);
  });
  /** Who has drawn art that changes a play's scenes. @type {import('./director.js').DrawnArt} */
  const art = {
    slide: (id) => Boolean(kits[id].slideAnimation),
    beat: (id) => Boolean(kits[id].beatAnimation),
    stadiumPass: (id) => Boolean(kits[id].stadiumPass && kits[id].sideRun),
    stadiumShot: (id) => Boolean(kits[id].stadiumShot),
    // The header's jump borrows the first drawing of the interception.
    header: (id) => Boolean(kits[id].headerAnimation && kits[id].interceptAnimation),
    drive: (id) => Boolean(kits[id].stadiumShot),
    // It also covers a blocked shot or header, instead of the older block strip.
    intercept: (id) => Boolean(kits[id].interceptAnimation),
    sideRun: (id) => Boolean(kits[id].sideRun),
    corner: (id) => Boolean(kits[id].cornerAnimation),
    areaPass: (id) => Boolean(kits[id].areaPassAnimation),
    trap: (id) => Boolean(kits[id].trapAnimation),
    penalty: (id) => Boolean(kits[id].penaltyAnimation),
    referee: Boolean(referee),
  };
  return {
    get playing() {
      return movie !== null;
    },
    /** Whether a goal is on screen: the ball going in, or the celebration. */
    get goal() {
      const scene = movie?.frame?.scene;
      return scene === 'conceded' || scene === 'netHit' || scene === 'celebrate';
    },
    /** The whistle pose, including the call if the referee is awarding a restart. */
    get whistle() {
      const frame = movie?.frame;
      return frame?.scene === 'whistle' ? frame : undefined;
    },
    /** @param {ReturnType<typeof import('./simulation.js').createMatch>} match */
    play(match) {
      const { lastAction } = match;
      if (!lastAction) return;
      start(playResolvedAction(lastAction, match.players, art), Boolean(lastAction.oneTwo));
    },
    /** Play a made-up result for the debug tools, or only one of its scenes. The match itself
     * is left untouched.
     * @param {ReturnType<typeof import('./simulation.js').createMatch>} match
     * @param {import('./actions.js').ActionResult} result
     * @param {import('./director.js').SceneName} [only] */
    rehearse(match, result, only) {
      const script = sequence(result, match.players, art);
      if (only) script.clips = script.clips.filter((clip) => clip.scene === only);
      start(playback(script));
    },
    /** Show a pending rival shot flying in before the keeper picks a save.
     * @param {ReturnType<typeof import('./simulation.js').createMatch>} match */
    playShot(match) {
      const shot = pendingShot(match);
      const headed = shot.name === 'Header';
      start(
        playback(shotWindup(match.controlledId, match.players, art, headed, shot === driveShot)),
      );
    },
    /** Show the referee's whistle, with his `call` if he gives one. Only River–Boca has his
     * drawings.
     * @param {ReturnType<typeof import('./simulation.js').createMatch>} match
     * @param {import('./director.js').Call} [call] */
    playReferee(match, call) {
      if (!referee) return;
      start(playback(refereeCall(match.players, call)));
      document.body.classList.add('referee');
    },
    /** Return to live play once there is no choice left to make over the last picture. */
    release() {
      if (movie || !screen.visible) return;
      finish();
    },
    /** @param {number} deltaMs */
    update(deltaMs) {
      if (!movie) return;
      movie.advance(deltaMs);
      const { frame, still } = movie;
      if (!frame) {
        // Skipping may leave an earlier scene on screen, so draw the picture that stays.
        if (still) drawScene(texture.context, kits, still, backdrop);
        return finish(still !== null);
      }
      const { action } = frame;
      if (action === 'Pass' || action === 'Shoot') {
        const contact = kickContact(frame, kits[frame.playerId]);
        // The flight and run between the two kicks of a one-two let the return sound too.
        if (contact === undefined) kickPlayed = false;
        else if (!kickPlayed && frame.progress >= contact) {
          kickPlayed = true;
          const drive = frame.scene === 'drive';
          kickSound = playKickSound(
            drive ? 'Drive Shot' : action,
            movie.rate,
            drive ? frame.motionSeconds : 0,
          );
        }
      }
      // The map would cover the boot and the ball. Hide it whether he reaches the ball or not,
      // so it gives nothing away.
      const intercepting =
        frame.scene === 'drive' ||
        frame.scene === 'penalty' ||
        frame.scene === 'penaltyDive' ||
        frame.scene === 'netHit' ||
        frame.scene === 'missed' ||
        (frame.scene === 'receive' && frame.interception);
      document.body.classList.toggle('interception', intercepting);
      const refereeing = frame.scene === 'watch' || frame.scene === 'whistle';
      document.body.classList.toggle('referee', refereeing);
      showShooter(drawScene(texture.context, kits, frame, backdrop), frame.durationMs);
    },
  };
}
