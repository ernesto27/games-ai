const volume = 0.4;
// The track plays its opening once, then repeats this stretch. The sound just before the end
// leads into the sound at the start, so the join cannot be heard.
const loopStartSeconds = 1.0941;
const loopEndSeconds = 22.3936;

/** The match's background track, on a loop. Browsers only allow sound after a click or a key,
 * so the first `play` must come from one. It falls silent while the tab is hidden, as play
 * does. A track that cannot play leaves the match running without sound. */
export function createMusic() {
  // An <audio> element leaves a gap each time it starts over; a buffer repeats without one.
  const context = new AudioContext();
  const listeners = new AbortController();
  const { signal } = listeners;
  let wanted = false;
  /** @param {unknown} error */
  const warn = (error) => {
    if (!signal.aborted) console.warn('Could not play the music.', error);
  };
  // A suspended context also holds the track's position, so it resumes where it stopped.
  const sync = () => {
    const change = wanted && !document.hidden ? context.resume() : context.suspend();
    change.catch(warn);
  };
  const load = async () => {
    const response = await fetch('./audio/match.mp3', { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const track = context.createBufferSource();
    track.buffer = await context.decodeAudioData(await response.arrayBuffer());
    track.loop = true;
    track.loopStart = loopStartSeconds;
    track.loopEnd = loopEndSeconds;
    const output = context.createGain();
    output.gain.value = volume;
    track.connect(output).connect(context.destination);
    track.start();
  };
  document.addEventListener('visibilitychange', sync, { signal });
  sync();
  load().catch(warn);
  /** @param {boolean} next */
  const set = (next) => {
    wanted = next;
    sync();
  };
  return {
    play: () => set(true),
    pause: () => set(false),
    stop() {
      listeners.abort();
      context.close().catch(warn);
    },
  };
}
