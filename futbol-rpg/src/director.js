import { distance } from './actions.js';
import { inPenaltyArea } from './match.js';
import { driveShot } from './techniques.js';

// A goal celebration lingers so the moment can sink in. Space still skips it.
export const celebrateMs = 3000;

/** @typedef {'closeup'|'counter'|'slide'|'duel'|'beat'|'runUp'|'runOffBall'|'carry'|'strike'|'flight'|'receive'|'ready'|'punchDive'|'punch'|'catchDive'|'catch'|'conceded'|'goalKick'|'corner'|'missed'|'areaPass'|'trap'|'drive'|'celebrate'|'watch'|'whistle'|'penalty'|'penaltyDive'|'netHit'} SceneName */
/** @typedef {{scene:SceneName, durationMs:number, playerId:number, number:number, firstTime?:boolean}} Clip */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */

// A shot's strike scene. River's drawn shot needs 1490 ms at test-animations' pace;
// this plays it about a third faster while leaving room for wind-up and follow-through.
export const shotStrikeMs = 1100;
// A stadium pass from test-animations: two strides of the side-on run, then the kick.
export const runUpMs = 1200;
export const stadiumKickMs = 1020;
export const stadiumReturnMs = 420;
export const oneTwoRunMs = 1200;
const oneTwoFlightMs = 500;
// A shot from test-animations' "Disparo en estadio" at its own pace: the wind-up, the volley
// and the camera pulling back as the shooter follows through.
export const stadiumShotMs = 2000;
export const stadiumHeaderMs = 2000;
// Francescoli's special shot from test-animations' "Drive Shot" at its own pace.
export const driveShotMs = 6900;
// A River defender's slide from test-animations' "Barrida en estadio" at its own pace: one
// second of the run, 550 ms of the jump and 1150 ms of the slide.
export const stadiumSlideMs = 2700;
// A River interception from test-animations' "Interceptar pase": the close-up of the jump,
// cut on its 34th frame at 60 fps, then 600 ms of the low-angle stretch to the ball.
export const stadiumInterceptMs = 1167;
// The same jump when the ball gets past him, then 900 ms for it to pass under his leg.
export const stadiumMissMs = 1467;
// The keeper bracing for a shot, from test-animations' "Previa de la atajada" at its own pace:
// 500 ms with his gloves together, then a second with his arms open.
export const stadiumReadyMs = 1500;
// The keeper's punch, from test-animations' "Volada y despeje de puño" at its own pace: the dive,
// then the climb, the punch and the ball in the sky.
export const stadiumPunchDiveMs = 1200;
export const stadiumPunchMs = 1530;
// His catch, from "Volada y atajada a dos manos": the dive, then the stretch and the held ball.
export const stadiumCatchDiveMs = 1250;
export const stadiumCatchMs = 1850;
// His goal kick, from "Saque de arquero" at its own pace: the drop, the volley and the ball
// crossing the sky.
export const stadiumGoalKickMs = 1700;
// A goal he lets in, from "Gol recibido" without its short dive: the ball past his glove and
// then into the net, seen from behind.
export const stadiumConcededMs = 2350;
// A corner kick from test-animations' "Tiro de esquina" at its own pace: the kick beside the
// flag and the cross against the sky.
export const stadiumCornerMs = 970;
// A pass reaching a teammate in the area, from test-animations' "Área – Pase": the ball crosses
// in 740 ms there, and drops on toward him until the cut.
export const stadiumAreaPassMs = 1000;
// A pass brought down outside the area, from test-animations' "Recepción de pase": six drawings
// at its own 8 a second.
export const stadiumTrapMs = 750;
// The referee before each half and at full time: he checks his watch, then whistles.
export const refereeWatchMs = 1500;
export const refereeWhistleMs = 1500;
// The keeper on his line before the penalty menu opens over him.
export const penaltyWaitMs = 600;
// A penalty seen from the spot: the ball's flight, then a stopped one stays in his gloves, while a
// goal cuts to the net, for as long as `conceded` shows it.
export const penaltyFlightMs = 1080;
export const penaltyHeldMs = 900;
export const netHitMs = 1770;

/** Which participants have drawn art that changes a dribble's scenes.
 * @typedef {{slide?:(id:number) => boolean, beat?:(id:number) => boolean, stadiumPass?:(id:number) => boolean, stadiumShot?:(id:number) => boolean, header?:(id:number) => boolean, drive?:(id:number) => boolean, intercept?:(id:number) => boolean, sideRun?:(id:number) => boolean, corner?:(id:number) => boolean, areaPass?:(id:number) => boolean, trap?:(id:number) => boolean, penalty?:(id:number) => boolean, referee?:boolean}} DrawnArt */

/** What the referee gives when he stops play.
 * @typedef {'Corner'|'Free kick'|'Penalty'} Call */

/** @param {import('./actions.js').ActionResult} result @returns {Call | undefined} */
function refereeDecision({ foul, penaltyKeeperId, cornerWon }) {
  if (foul) return penaltyKeeperId === undefined ? 'Free kick' : 'Penalty';
  return cornerWon ? 'Corner' : undefined;
}

/** Copy only display data. Playback has no reference to the mutable match.
 * @param {import('./actions.js').ActionResult} result @param {Match['players']} players
 * @param {DrawnArt} [art]
 * @param {{kind:'out',metres:number}|{kind:'back'}} [leg] */
export function sequence(result, players, art = {}, leg) {
  const { action, outcome, faced, playerId, critical } = result;
  const durationScale = action === 'Dribble' ? 1.75 : 1;
  const pass =
    outcome === 'Pass complete' && !result.technique && !result.delivery
      ? {
          receiverId: playerId,
          metres:
            leg?.kind === 'out' ? leg.metres : distance(players[result.actorId], players[playerId]),
        }
      : undefined;
  // A drawn keeper answers a penalty in one shot from the spot.
  const penaltyDive = Boolean(result.penalty && art.penalty?.(result.faced[0]));
  /** @type {Clip[]} */
  const clips = [];
  let interception = false;
  /** @param {SceneName} scene @param {number} durationMs @param {number} [id] */
  function add(scene, durationMs, id = result.actorId) {
    clips.push({
      scene,
      durationMs: durationMs * durationScale,
      playerId: id,
      number: players[id].number,
      ...(scene === 'strike' && leg?.kind === 'back' && { firstTime: true }),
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
  const keeps = (/** @type {number} */ id) => players[id].role === 'keeper';
  // A keeper plays any ball with his goal kick, to a teammate or at goal.
  const goalKick = !answered && action !== 'Dribble' && keeps(result.actorId);
  const corner = Boolean(result.corner) && Boolean(art.corner?.(result.actorId));
  // A drawn header replaces the strike of a shot the user chose to head.
  const header =
    action === 'Shoot' &&
    !answered &&
    Boolean(result.header) &&
    Boolean(art.header?.(result.actorId));
  // A drawn stadium shot replaces the strike of every other shot its shooter takes, special or not.
  const stadiumShot =
    action === 'Shoot' && !answered && !header && Boolean(art.stadiumShot?.(result.actorId));
  // A drawn special shot is one scene, with its own title and its own flight.
  const drive =
    !answered && result.technique === driveShot.title && Boolean(art.drive?.(result.actorId));
  // Only a special technique opens on a title card, with its name. Passes and shots start
  // on the kick, dribbles on the slide, the first duel or the run.
  if (!answered && result.technique && !drive) add('closeup', 830);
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
    // A keeper dives at the dribbler's feet: he holds the ball, knocks it
    // loose or is left behind.
    const keeperLast = last !== undefined && keeps(last);
    for (const id of faced) {
      if (result.counter?.playerId === id) add('counter', 620, id);
      if (beat || slide) continue;
      if (id !== last || !keeperLast) add('duel', 1460, id);
      else {
        add('catchDive', stadiumCatchDiveMs / durationScale, id);
        if (outcome === 'Tackled') add('catch', stadiumCatchMs / durationScale, id);
        if (outcome === 'Loose ball') add('punch', stadiumPunchMs / durationScale, id);
      }
    }
    if (beat) add('beat', 800);
    // A drawn move, or a drawn slide that wins the ball, ends where play resumes. Other
    // dribbles close on the winner's run.
    else if (!((slide || keeperLast) && outcome === 'Tackled') && outcome !== 'Loose ball')
      add('carry', faced.length ? 620 : 1100, playerId);
  } else if (!answered) {
    // A corner is kicked from where the ball rests.
    if (stadium && !result.corner && !leg) add('runUp', runUpMs);
    // The goal kick includes the ball's flight, so it replaces both scenes.
    if (goalKick) add('goalKick', stadiumGoalKickMs);
    // So does a drawn corner.
    else if (corner) add('corner', stadiumCornerMs);
    else if (drive) add('drive', driveShotMs);
    else {
      add(
        'strike',
        leg?.kind === 'back'
          ? stadiumReturnMs
          : stadium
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
      // A drawn penalty shows its flight from the spot instead.
      if (!penaltyDive)
        add(
          'flight',
          leg
            ? oneTwoFlightMs
            : pass
              ? 2 * (420 + Math.min(440, Math.round(pass.metres * 9)))
              : action === 'Shoot'
                ? 550
                : 440,
        );
    }
  }
  if (penaltyDive) {
    const saved = outcome === 'Saved';
    add('penaltyDive', penaltyFlightMs + (saved ? penaltyHeldMs : 0), faced[0]);
    if (!saved) {
      add('netHit', netHitMs, faced[0]);
      add('celebrate', celebrateMs);
    }
  } else if (action !== 'Dribble') {
    const receiver = players[playerId];
    const runOffBall = leg?.kind === 'out' && outcome === 'Pass complete';
    // A pass or a cross completed in the rival's area shows its receiver waiting for the ball.
    const inArea =
      !runOffBall &&
      outcome === 'Pass complete' &&
      inPenaltyArea(receiver, receiver.team === 'home' ? 'home' : 'away') &&
      Boolean(art.areaPass?.(playerId));
    // The last outfielder the ball beat on its way stretches for it in vain. An answered shot
    // already flew in before the save menu.
    const beaten = faced.filter((id) => !keeps(id)).at(-1);
    const gotPast =
      outcome === 'Pass complete' ||
      (action === 'Shoot' && !answered && faced.length > 0 && keeps(faced[faced.length - 1]));
    if (gotPast && beaten !== undefined && art.intercept?.(beaten))
      add('missed', stadiumMissMs, beaten);
    if (runOffBall) add('runOffBall', oneTwoRunMs);
    if (inArea) add('areaPass', stadiumAreaPassMs, playerId);
    const trap =
      !runOffBall && !inArea && outcome === 'Pass complete' && Boolean(art.trap?.(playerId));
    if (trap) add('trap', stadiumTrapMs, playerId);
    const keeperId = action === 'Shoot' ? faced.at(-1) : undefined;
    if (keeperId !== undefined && keeps(keeperId)) {
      // The user's keeper already braced before the save menu. The dive never gives away how
      // it ends: he holds the ball, knocks it away or lets it in.
      // Before a penalty he already waited behind the menu.
      if (!answered && !result.penalty) add('ready', stadiumReadyMs, keeperId);
      if (result.save === 'Punch') add('punchDive', stadiumPunchDiveMs, keeperId);
      else add('catchDive', stadiumCatchDiveMs, keeperId);
      if (outcome === 'Saved') add('catch', stadiumCatchMs, keeperId);
      else if (outcome === 'Goal') add('conceded', stadiumConcededMs, keeperId);
      else if (outcome !== 'Wide') add('punch', stadiumPunchMs, keeperId);
    } else if (!(
      outcome === 'Pass complete' &&
      (runOffBall || inArea || trap || stadium || art.sideRun?.(playerId))
    )) {
      // A completed pass to a receiver who runs on in the side-on view, such as a River
      // outfielder, cuts from the ball's flight straight to live play: after a stadium pass,
      // a keeper's throw or kick, or a special pass. Other passes show the first touch, and a
      // drawn interception plays at its own pace, whether he keeps the ball or it spills loose.
      interception = outcome !== 'Pass complete' && Boolean(art.intercept?.(playerId));
      // A keeper holds the pass he cuts out, or punches it loose.
      if (outcome !== 'Pass complete' && keeps(playerId)) {
        if (outcome === 'Intercepted') add('catch', stadiumCatchMs, playerId);
        else add('punch', stadiumPunchMs, playerId);
      } else
        add(
          'receive',
          interception ? stadiumInterceptMs : outcome === 'Pass complete' ? 560 : 920,
          playerId,
        );
    }
    if (outcome === 'Goal') add('celebrate', celebrateMs);
  }
  // add() stretches dribble clips, so take that back for the referee's own pace.
  const call = refereeDecision(result);
  if (call && art.referee) add('whistle', refereeWhistleMs / durationScale);
  const { penaltyKeeperId } = result;
  if (penaltyKeeperId !== undefined && art.penalty?.(penaltyKeeperId))
    add('penalty', penaltyWaitMs / durationScale, penaltyKeeperId);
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
    interception,
    header,
    delivery: result.delivery,
    technique: result.technique,
    counter: result.counter?.title,
    save: result.save,
    penalty: result.penalty,
    call,
  };
}

/** A rival shot up to the moment the user's keeper must react: the strike, the ball hanging
 * in the air as long as a short pass and the keeper bracing for it. No roll
 * has been made, so the script carries no outcome the scenes could show.
 * @param {number} shooterId @param {Match['players']} players
 * @param {DrawnArt} [art] @param {boolean} [headed] @param {boolean} [special] */
export function shotWindup(shooterId, players, art = {}, headed = false, special = false) {
  const drive = special && Boolean(art.drive?.(shooterId));
  const header = headed && Boolean(art.header?.(shooterId));
  const stadiumShot = !header && Boolean(art.stadiumShot?.(shooterId));
  const { team } = players[shooterId];
  const keeper = players.find((p) => p.team !== team && p.role === 'keeper');
  /** @param {SceneName} scene @param {number} durationMs @param {number} [id] */
  const clip = (scene, durationMs, id = shooterId) => ({
    scene,
    durationMs,
    playerId: id,
    number: players[id].number,
  });
  const strikeMs = header ? stadiumHeaderMs : stadiumShot ? stadiumShotMs : shotStrikeMs;
  const clips = drive
    ? [clip('drive', driveShotMs)]
    : [clip('strike', strikeMs), clip('flight', 1100)];
  if (keeper) clips.push(clip('ready', stadiumReadyMs, keeper.id));
  return {
    actorId: shooterId,
    action: /** @type {const} */ ('Shoot'),
    outcome: undefined,
    critical: false,
    clips,
    durationScale: 1,
    pass: undefined,
    stadium: false,
    stadiumShot,
    interception: false,
    header,
    delivery: undefined,
    technique: special ? driveShot.title : undefined,
    counter: undefined,
    save: undefined,
    penalty: undefined,
    call: undefined,
  };
}

/** The referee opens each half and ends the match, or gives a `call`, which needs no look at his
 * watch. No player takes part, so the clips carry the first player only to keep one clip shape.
 * @param {Match['players']} players @param {Call} [call] */
export function refereeCall(players, call) {
  /** @param {SceneName} scene @param {number} durationMs */
  const clip = (scene, durationMs) => ({
    scene,
    durationMs,
    playerId: 0,
    number: players[0].number,
  });
  return {
    actorId: 0,
    action: /** @type {const} */ ('Whistle'),
    outcome: undefined,
    critical: false,
    clips: [...(call ? [] : [clip('watch', refereeWatchMs)]), clip('whistle', refereeWhistleMs)],
    durationScale: 1,
    pass: undefined,
    stadium: false,
    stadiumShot: false,
    interception: false,
    header: false,
    delivery: undefined,
    technique: undefined,
    counter: undefined,
    save: undefined,
    penalty: undefined,
    call,
  };
}

/** @param {import('./actions.js').ActionResult} result @param {Match['players']} players
 * @param {DrawnArt} [art] */
export function playResolvedAction(result, players, art) {
  const { oneTwo } = result;
  if (!oneTwo) return playback(sequence(result, players, art));
  const first = sequence(oneTwo.first, players, art, { kind: 'out', metres: oneTwo.metres });
  if (oneTwo.first.outcome !== 'Pass complete') return playback(first);
  return playback(first, sequence(result, players, art, { kind: 'back' }));
}

/** @param {...(ReturnType<typeof sequence> | ReturnType<typeof shotWindup> | ReturnType<typeof refereeCall>)} scripts */
export function playback(...scripts) {
  const scenes = scripts.flatMap((script) => script.clips.map((clip) => ({ script, clip })));
  let index = 0;
  let elapsedMs = 0;
  let rate = 1;
  /** @param {number} index @param {number} elapsedMs */
  function frameAt(index, elapsedMs) {
    const scene = scenes[index];
    if (!scene) return null;
    const { script } = scene;
    /** @type {Clip} */
    const clip = scene.clip;
    return {
      ...clip,
      actorId: script.actorId,
      pass: script.pass,
      stadium: script.stadium,
      stadiumShot: script.stadiumShot,
      interception: script.interception,
      header: script.header,
      action: script.action,
      outcome: script.outcome,
      critical: script.critical,
      delivery: script.delivery,
      technique: script.technique,
      counter: script.counter,
      save: script.save,
      penalty: script.penalty,
      call: script.call,
      // Slow the runner's feet and touches along with the camera.
      motionSeconds: elapsedMs / script.durationScale / 1000,
      progress: elapsedMs / clip.durationMs,
      lastDuel:
        clip.scene === 'duel' && (!scenes[index + 1] || scenes[index + 1].clip.scene === 'carry'),
      final: index === scenes.length - 1,
    };
  }
  return {
    get frame() {
      return frameAt(index, elapsedMs);
    },
    /** The picture that stays behind the menu when the play ends on a pass in the area or a
     * penalty, or null. */
    get still() {
      const last = scenes.length - 1;
      const clip = scenes[last]?.clip;
      return clip && ['areaPass', 'penalty'].includes(clip.scene)
        ? frameAt(last, clip.durationMs)
        : null;
    },
    get rate() {
      return rate;
    },
    changeSpeed() {
      rate = rate === 1 ? 2 : rate === 2 ? 0.5 : 1;
    },
    skip() {
      index = scenes.length;
    },
    /** @param {number} deltaMs */
    advance(deltaMs) {
      elapsedMs += deltaMs * rate;
      while (index < scenes.length && elapsedMs >= scenes[index].clip.durationMs) {
        elapsedMs -= scenes[index].clip.durationMs;
        index++;
      }
    },
  };
}
