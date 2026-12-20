import { distance } from './actions.js';

// A goal celebration lingers so the moment can sink in. Space still skips it.
export const celebrateMs = 3000;

/** @typedef {'closeup'|'counter'|'slide'|'duel'|'beat'|'runUp'|'carry'|'strike'|'flight'|'receive'|'goalmouth'|'keeperCloseup'|'leap'|'clearance'|'celebrate'} SceneName */
/** @typedef {{scene:SceneName, durationMs:number, playerId:number, number:number}} Clip */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */

// A shot's strike scene. River's drawn shot needs 1490 ms at test-animations' pace;
// this plays it about a third faster while leaving room for wind-up and follow-through.
export const shotStrikeMs = 1100;
// A stadium pass from test-animations: two strides of the side-on run, then the kick.
export const runUpMs = 1200;
export const stadiumKickMs = 1020;
// A shot from test-animations' "Disparo en estadio" at its own pace: the wind-up, the volley
// and the camera pulling back as the shooter follows through.
export const stadiumShotMs = 2000;
export const stadiumHeaderMs = 2000;
// A River defender's slide from test-animations' "Barrida en estadio" at its own pace: one
// second of the run, 550 ms of the jump and 1150 ms of the slide.
export const stadiumSlideMs = 2700;
// A River interception from test-animations' "Interceptar pase": the close-up of the jump,
// cut on its 34th frame at 60 fps, then 600 ms of the low-angle stretch to the ball.
export const stadiumInterceptMs = 1167;

/** Which participants have drawn art that changes a dribble's scenes.
 * @typedef {{slide?:(id:number) => boolean, beat?:(id:number) => boolean, stadiumPass?:(id:number) => boolean, stadiumShot?:(id:number) => boolean, header?:(id:number) => boolean, intercept?:(id:number) => boolean, sideRun?:(id:number) => boolean}} DrawnArt */

/** Copy only display data. Playback has no reference to the mutable match.
 * @param {import('./actions.js').ActionResult} result @param {Match['players']} players
 * @param {DrawnArt} [art] */
export function sequence(result, players, art = {}) {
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
  // A shot the user's keeper answered already played its strike and flight
  // before the save menu (see `shotWindup`), so only the save remains.
  const answered = Boolean(result.save);
  // A drawn stadium pass runs up and kicks the same way whatever the outcome, so the opening
  // gives nothing away.
  const stadium =
    action === 'Pass' &&
    !result.technique &&
    !result.delivery &&
    Boolean(art.stadiumPass?.(result.actorId));
  // A drawn header replaces the strike of a shot the user chose to head.
  const header =
    action === 'Shoot' &&
    !answered &&
    Boolean(result.header) &&
    Boolean(art.header?.(result.actorId));
  // A drawn stadium shot replaces the strike of every other shot its shooter takes, special or not.
  const stadiumShot =
    action === 'Shoot' && !answered && !header && Boolean(art.stadiumShot?.(result.actorId));
  // Only a special technique opens on a title card, with its name. Passes and shots start
  // on the kick, dribbles on the slide, the first duel or the run.
  if (!answered && result.technique) add('closeup', 830);
  if (action === 'Dribble') {
    // The defender who settles the dribble opens it with his drawn slide.
    const last = faced.at(-1);
    // A drawn slide shows the challenge itself, so it replaces the side-on duels.
    const slide = last !== undefined && Boolean(art.slide?.(last));
    // add() stretches dribble clips, so take that back to keep the slide's own pace.
    if (slide) add('slide', stadiumSlideMs / durationScale, last);
    // A drawn winner shows his own move past the defenders instead of the side-on duels.
    const beat =
      outcome === 'Beat tackle' && !result.technique && Boolean(art.beat?.(result.actorId));
    for (const id of faced) {
      if (result.counter?.playerId === id) add('counter', 620, id);
      if (!beat && !slide) add('duel', 1460, id);
    }
    if (beat) add('beat', 800);
    // A drawn move, or a drawn slide that wins the ball, ends where play resumes. Other
    // dribbles close on the winner's run.
    else if (!(slide && outcome === 'Tackled') && outcome !== 'Loose ball')
      add('carry', faced.length ? 620 : 1100, playerId);
  } else if (!answered) {
    if (stadium) add('runUp', runUpMs);
    add(
      'strike',
      stadium
        ? stadiumKickMs
        : header
          ? stadiumHeaderMs
          : stadiumShot
            ? stadiumShotMs
            : pass
              ? 760
              : action === 'Shoot'
                ? shotStrikeMs
                : 650,
    );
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
    } else if (!(outcome === 'Pass complete' && (stadium || art.sideRun?.(playerId)))) {
      // A completed pass to a receiver who runs on in the side-on view, such as a River
      // outfielder, cuts from the ball's flight straight to live play: after a stadium pass,
      // a keeper's throw or kick, or a special pass. Other passes show the first touch, and a
      // drawn interception plays at its own pace.
      const drawnInterception = outcome === 'Intercepted' && Boolean(art.intercept?.(playerId));
      add(
        'receive',
        drawnInterception ? stadiumInterceptMs : outcome === 'Pass complete' ? 560 : 920,
        playerId,
      );
    }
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
    stadium,
    stadiumShot,
    header,
    delivery: result.delivery,
    technique: result.technique,
    counter: result.counter?.title,
    save: result.save,
  };
}

/** A rival shot up to the moment the user's keeper must react: the strike and the ball
 * hanging in the air as long as a short pass. No roll has been made,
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
    clips: [clip('strike', shotStrikeMs), clip('flight', 1100)],
    durationScale: 1,
    pass: undefined,
    stadium: false,
    stadiumShot: false,
    header: false,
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
        stadium: script.stadium,
        stadiumShot: script.stadiumShot,
        header: script.header,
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
