import { distance } from './actions.js';

/** @typedef {'closeup'|'counter'|'faceoff'|'duel'|'carry'|'strike'|'flight'|'receive'|'goalmouth'|'celebrate'} SceneName */
/** @typedef {{scene:SceneName, durationMs:number, playerId:number, number:number}} Clip */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */

/** Copy only display data. Playback has no reference to the mutable match.
 * @param {import('./actions.js').ActionResult} result @param {Match['players']} players */
export function sequence(result, players) {
  const { action, outcome, faced, playerId, critical } = result;
  const durationScale = action === 'Dribble' ? 1.75 : 1;
  const pass =
    outcome === 'Pass complete' && !result.technique && !result.delivery
      ? { receiverId: playerId, metres: distance(players[result.actorId], players[playerId]) }
      : undefined;
  /** @type {Clip[]} */
  const clips = [];
  /** @param {SceneName} scene @param {number} durationMs @param {number} [id] */
  function add(scene, durationMs, id = result.actorId) {
    clips.push({
      scene,
      durationMs: durationMs * durationScale,
      playerId: id,
      number: players[id].number,
    });
  }
  add('closeup', result.technique ? 830 : 480);
  if (action === 'Dribble') {
    for (const id of faced) {
      if (id === faced.at(-1)) add('faceoff', 500, id);
      if (result.counter?.playerId === id) add('counter', 620, id);
      add('duel', 1460, id);
    }
    if (outcome !== 'Loose ball') add('carry', faced.length ? 620 : 1100, playerId);
  } else {
    add('strike', pass ? 760 : 650);
    // Play the sky shot at half speed while keeping the strike and first touch snappy.
    add(
      'flight',
      pass
        ? 2 * (420 + Math.min(440, Math.round(pass.metres * 9)))
        : action === 'Shoot'
          ? 550
          : 440,
    );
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
    durationScale,
    pass,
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
        pass: script.pass,
        action: script.action,
        outcome: script.outcome,
        critical: script.critical,
        delivery: script.delivery,
        technique: script.technique,
        counter: script.counter,
        // Slow the runner's feet and touches along with the camera.
        motionSeconds: elapsedMs / script.durationScale / 1000,
        progress: elapsedMs / clip.durationMs,
        lastDuel:
          clip.scene === 'duel' &&
          (!script.clips[index + 1] || script.clips[index + 1].scene === 'carry'),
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
