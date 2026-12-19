import { distance } from './actions.js';

// A goal celebration lingers so the moment can sink in. Space still skips it.
export const celebrateMs = 3000;

/** @typedef {'closeup'|'counter'|'faceoff'|'duel'|'carry'|'strike'|'flight'|'receive'|'goalmouth'|'keeperCloseup'|'leap'|'clearance'|'celebrate'} SceneName */
/** @typedef {{scene:SceneName, durationMs:number, playerId:number, number:number}} Clip */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */

// A shot's strike scene. River's drawn shot needs 1490 ms at test-animations' pace;
// this plays it about a third faster while leaving room for wind-up and follow-through.
export const shotStrikeMs = 1100;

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
  // A shot the user's keeper answered already played its close-up, strike and flight
  // before the save menu (see `shotWindup`), so only the save remains.
  const answered = Boolean(result.save);
  if (!answered) add('closeup', result.technique ? 830 : 480);
  if (action === 'Dribble') {
    for (const id of faced) {
      if (id === faced.at(-1)) add('faceoff', 500, id);
      if (result.counter?.playerId === id) add('counter', 620, id);
      add('duel', 1460, id);
    }
    if (outcome !== 'Loose ball') add('carry', faced.length ? 620 : 1100, playerId);
  } else if (!answered) {
    add('strike', pass ? 760 : action === 'Shoot' ? shotStrikeMs : 650);
    // Play the sky shot at half speed while keeping the strike and first touch snappy.
    add(
      'flight',
      pass
        ? 2 * (420 + Math.min(440, Math.round(pass.metres * 9)))
        : action === 'Shoot'
          ? 550
          : 440,
    );
  }
  if (action !== 'Dribble') {
    const keeper = action === 'Shoot' && players[faced[faced.length - 1]]?.role === 'keeper';
    if (keeper) {
      const keeperId = faced[faced.length - 1];
      // As in the CT2 reference: the keeper's face, the leap against the sky, then the outcome.
      add('keeperCloseup', 800, keeperId);
      add('leap', 900, keeperId);
      if (outcome === 'Punched') add('clearance', 1000, keeperId);
      else add('goalmouth', outcome === 'Goal' ? 900 : 700, keeperId);
    } else add('receive', outcome === 'Pass complete' ? 560 : 920, playerId);
    if (outcome === 'Goal') add('celebrate', celebrateMs);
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
    save: result.save,
  };
}

/** A rival shot up to the moment the user's keeper must react: the shooter's close-up,
 * the strike and the ball hanging in the air as long as a short pass. No roll has been made,
 * so the script carries no outcome the scenes could show.
 * @param {number} shooterId @param {Match['players']} players */
export function shotWindup(shooterId, players) {
  /** @param {SceneName} scene @param {number} durationMs */
  const clip = (scene, durationMs) => ({
    scene,
    durationMs,
    playerId: shooterId,
    number: players[shooterId].number,
  });
  return {
    actorId: shooterId,
    action: /** @type {const} */ ('Shoot'),
    outcome: undefined,
    critical: false,
    clips: [clip('closeup', 480), clip('strike', shotStrikeMs), clip('flight', 1100)],
    durationScale: 1,
    pass: undefined,
    delivery: undefined,
    technique: undefined,
    counter: undefined,
    save: undefined,
  };
}

/** @param {ReturnType<typeof sequence> | ReturnType<typeof shotWindup>} script */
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
        save: script.save,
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
