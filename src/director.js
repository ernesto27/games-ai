/** @typedef {'closeup'|'counter'|'duel'|'strike'|'flight'|'receive'|'goalmouth'|'celebrate'} SceneName */
/** @typedef {{scene:SceneName, durationMs:number, playerId:number, number:number}} Clip */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */

/** Copy only display data. Playback has no reference to the mutable match.
 * @param {import('./actions.js').ActionResult} result @param {Match['players']} players */
export function sequence(result, players) {
  const { action, outcome, faced, playerId, critical } = result;
  /** @type {Clip[]} */
  const clips = [];
  /** @param {SceneName} scene @param {number} durationMs @param {number} [id] */
  function add(scene, durationMs, id = result.actorId) {
    clips.push({ scene, durationMs, playerId: id, number: players[id].number });
  }
  add('closeup', result.technique ? 830 : 480);
  if (action === 'Dribble') {
    if (!faced.length) add('duel', 950);
    for (const id of faced) {
      if (result.counter?.playerId === id) add('counter', 620, id);
      add('duel', 1150, id);
    }
  } else {
    add('strike', 650);
    add('flight', action === 'Shoot' ? 550 : 440);
    const keeper = action === 'Shoot' && players[faced[faced.length - 1]]?.role === 'keeper';
    add(
      keeper ? 'goalmouth' : 'receive',
      keeper ? 1250 : outcome === 'Pass complete' ? 560 : 920,
      keeper ? faced[faced.length - 1] : playerId,
    );
    if (outcome === 'Goal') add('celebrate', 1150);
  }
  return {
    actorId: result.actorId,
    action,
    outcome,
    critical,
    clips,
    delivery: result.delivery,
    technique: result.technique,
    counter: result.counter?.title,
  };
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
        actorId: script.actorId,
        action: script.action,
        outcome: script.outcome,
        critical: script.critical,
        delivery: script.delivery,
        technique: script.technique,
        counter: script.counter,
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
