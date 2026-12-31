const volume = 0.4;
const shotUrl = new URL('../remate-51-25-golpe-suave.wav', import.meta.url).href;
const passUrl = new URL('../pase-suave-300ms.wav', import.meta.url).href;
const driveUrl = new URL('../drive-shot-francescoli.wav', import.meta.url).href;
const whistleUrl = new URL('../pito-arbitro-largo.wav', import.meta.url).href;
// The background track while each team has the ball. It plays its opening once, then repeats the
// stretch between these seconds. The sound just before the end leads into the sound at the
// start, so the join cannot be heard.
const themes = {
  home: { url: './audio/match.mp3', loopStart: 1.0941, loopEnd: 22.3936 },
  away: { url: './audio/rival.mp3', loopStart: 0.7871, loopEnd: 22.0841 },
};
/** @typedef {keyof typeof themes} Side */
// How fast a track falls silent when it is cut: quick, but without a click.
const fadeSeconds = 0.05;
// The silence between a goal appearing on screen and its track.
const goalDelaySeconds = 1;
// The silence between the end of the goal's track, or of a call's sound, and the return of the
// background one.
const pauseSeconds = 1;

/** The match's background tracks, on a loop: one for each team's spells on the ball. Browsers
 * only allow sound after a click or a key, so the first `play` must come from one. The music falls
 * silent while the tab is hidden, as play does. A goal has its own track, and the background one
 * starts over after it, as it does after the short sound of the referee's calls. Muting only turns
 * the volume down, so the tracks go on in silence. A track that cannot play leaves the match running
 * without sound. */
export function createMusic() {
  // An <audio> element leaves a gap each time it starts over; a buffer repeats without one.
  const context = new AudioContext();
  // Every track goes through this volume, so muting silences them all.
  const master = context.createGain();
  master.connect(context.destination);
  const listeners = new AbortController();
  const { signal } = listeners;
  let wanted = false;
  /** @type {Map<Side, AudioBuffer>} */
  const themeSounds = new Map();
  /** @type {Side} */
  let side = 'home';
  /** @type {AudioBuffer | undefined} */
  let goalSound;
  /** @type {AudioBuffer | undefined} */
  let whistleSound;
  /** @type {AudioBuffer | undefined} */
  let shotSound;
  /** @type {AudioBuffer | undefined} */
  let passSound;
  /** @type {AudioBuffer | undefined} */
  let driveSound;
  let whistleShown = false;
  let goalShown = false;
  let goalPlaying = false;
  /** When the pause after a goal or a call ends, on the context's clock. */
  let quietUntil = 0;
  /** Stops the background track, if it is playing. */
  let endTheme = () => {};
  /** Stops the goal's track, if it is playing. */
  let endGoal = () => {};
  /** @param {unknown} error */
  const warn = (error) => {
    if (!signal.aborted) console.warn('Could not play match audio.', error);
  };
  // A suspended context also holds the track's position, so it resumes where it stopped.
  const sync = () => {
    const change = wanted && !document.hidden ? context.resume() : context.suspend();
    change.catch(warn);
  };
  /** @param {string} url */
  const load = async (url) => {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return context.decodeAudioData(await response.arrayBuffer());
  };
  /** Play a track from its beginning, on a loop if it has one.
   * @param {AudioBuffer} sound @param {number} at When, on the context's clock.
   * @param {{loopStart:number, loopEnd:number}} [loop]
   * @param {number} [offsetSeconds] Position within the sound when playback begins. */
  const start = (sound, at, loop, offsetSeconds = 0) => {
    const track = context.createBufferSource();
    track.buffer = sound;
    if (loop) {
      track.loop = true;
      track.loopStart = loop.loopStart;
      track.loopEnd = loop.loopEnd;
    }
    const output = context.createGain();
    output.gain.value = volume;
    track.connect(output).connect(master);
    track.start(at, offsetSeconds);
    const end = () => {
      output.gain.setTargetAtTime(0, context.currentTime, fadeSeconds);
      track.stop(context.currentTime + 6 * fadeSeconds);
    };
    return { track, end };
  };
  /** Start the track of the side on the ball, once any pause has ended. */
  const startTheme = () => {
    if (goalPlaying) return;
    endTheme();
    const sound = themeSounds.get(side);
    if (!sound) return;
    endTheme = start(sound, Math.max(context.currentTime, quietUntil), themes[side]).end;
  };
  const startGoal = () => {
    if (!goalSound) return;
    endTheme();
    goalPlaying = true;
    const { track, end } = start(goalSound, context.currentTime + goalDelaySeconds);
    // Start the background track over once, whether this one runs out or its scenes are skipped.
    endGoal = () => {
      endGoal = () => {};
      track.onended = null;
      end();
      goalPlaying = false;
      quietUntil = context.currentTime + pauseSeconds;
      startTheme();
    };
    track.onended = () => endGoal();
  };
  /** @param {boolean} restartTheme Whether a call interrupts the background track. */
  const playWhistle = (restartTheme) => {
    if (!whistleSound) return;
    const now = context.currentTime;
    start(whistleSound, now);
    if (!restartTheme) return;
    // Cut the background track and start it over once the whistle and a pause have ended.
    quietUntil = now + whistleSound.duration + pauseSeconds;
    startTheme();
  };
  /** @param {Side} name */
  const loadTheme = async (name) => {
    themeSounds.set(name, await load(themes[name].url));
    if (name === side) startTheme();
  };
  const loadGoal = async () => {
    goalSound = await load('./audio/goal.mp3');
  };
  const loadWhistle = async () => {
    whistleSound = await load(whistleUrl);
  };
  const loadShot = async () => {
    shotSound = await load(shotUrl);
  };
  const loadPass = async () => {
    passSound = await load(passUrl);
  };
  const loadDrive = async () => {
    driveSound = await load(driveUrl);
  };
  document.addEventListener('visibilitychange', sync, { signal });
  sync();
  loadTheme('home').catch(warn);
  loadTheme('away').catch(warn);
  loadGoal().catch(warn);
  loadWhistle().catch(warn);
  loadShot().catch(warn);
  loadPass().catch(warn);
  loadDrive().catch(warn);
  /** @param {boolean} next */
  const set = (next) => {
    wanted = next;
    sync();
  };
  return {
    play: () => set(true),
    pause: () => set(false),
    /** @param {boolean} muted */
    mute(muted) {
      master.gain.value = muted ? 0 : 1;
    },
    /** Change to a team's track when it takes the ball.
     * @param {Side} next */
    possession(next) {
      if (next === side) return;
      side = next;
      startTheme();
    },
    /** Play the goal's track once, shortly after its scenes appear, and cut it if they end first.
     * @param {boolean} shown Whether a goal is on screen on this frame. */
    goal(shown) {
      if (shown === goalShown) return;
      goalShown = shown;
      if (shown) startGoal();
      else endGoal();
    },
    /** Play once as the referee brings the whistle to his mouth.
     * @param {boolean} shown Whether the whistle pose is on screen.
     * @param {boolean} restartTheme Whether the referee is awarding a restart. */
    whistle(shown, restartTheme) {
      if (shown === whistleShown) return;
      whistleShown = shown;
      if (shown) playWhistle(restartTheme);
    },
    /** Play the kick through the same audio controls as the match tracks.
     * @param {'Pass'|'Shoot'|'Drive Shot'} action @param {number} rate
     * @param {number} [offsetSeconds] Position within the effect when playback begins. */
    playKick(action, rate, offsetSeconds = 0) {
      const sounds = { Pass: passSound, Shoot: shotSound, 'Drive Shot': driveSound };
      const sound = sounds[action];
      if (!sound) return;
      const { track, end } = start(sound, context.currentTime, undefined, offsetSeconds);
      track.playbackRate.value = rate;
      return {
        /** @param {number} next */
        speed(next) {
          track.playbackRate.value = next;
        },
        stop: end,
      };
    },
    /** Play that sound now, for the debug tools. */
    playWhistle: () => playWhistle(true),
    stop() {
      listeners.abort();
      context.close().catch(warn);
    },
  };
}
