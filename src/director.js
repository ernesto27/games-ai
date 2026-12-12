/** @typedef {'closeup'|'duel'|'strike'|'flight'|'receive'|'goalmouth'|'celebrate'} SceneName */
/** @typedef {{scene:SceneName, durationMs:number, number:number}} Clip */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */

/** Copy only display data. Playback has no reference to the mutable match.
 * @param {import('./actions.js').ActionResult} result @param {Match['players']} players */
export function sequence(result, players) {
  const { action, outcome, faced, playerId, critical } = result;
  /** @type {Clip[]} */
  const clips = [];
  /** @param {SceneName} scene @param {number} durationMs @param {number} [id] */
  function add(scene, durationMs, id = playerId) {
    clips.push({ scene, durationMs, number: players[id].number });
  }
  add('closeup', 480);
  if (action === 'Dribble') {
    if (!faced.length) add('duel', 950);
    for (const id of faced) add('duel', 1150, id);
  } else {
    add('strike', 650);
    add('flight', action === 'Shoot' ? 550 : 440);
    const keeper = action === 'Shoot' && players[faced[faced.length - 1]]?.role === 'keeper';
    add(
      keeper ? 'goalmouth' : 'receive',
      keeper ? 1250 : 920,
      keeper ? faced[faced.length - 1] : playerId,
    );
    if (outcome === 'Goal') add('celebrate', 1150);
  }
  return { action, outcome, critical, clips };
}

/** @param {ReturnType<typeof sequence>} script */
export function playback(script) {
  let index = 0;
  let elapsedMs = 0;
  let rate = 1;
  return {
    get frame() {
      const clip = script.clips[index];
      if (!clip) return null;
      return {
        ...clip,
        action: script.action,
        outcome: script.outcome,
        critical: script.critical,
        progress: elapsedMs / clip.durationMs,
        final: index === script.clips.length - 1,
      };
    },
    get rate() {
      return rate;
    },
    changeSpeed() {
      rate = rate === 1 ? 2 : rate === 2 ? 0.5 : 1;
    },
    skip() {
      index = script.clips.length;
    },
    /** @param {number} deltaMs */
    advance(deltaMs) {
      elapsedMs += deltaMs * rate;
      while (index < script.clips.length && elapsedMs >= script.clips[index].durationMs) {
        elapsedMs -= script.clips[index].durationMs;
        index++;
      }
    },
  };
}
