/** @typedef {'idle'|'run'|'dribble'|'pass'|'shoot'|'receive'|'tackle'|'block'|'celebrate'} Motion */
/** @typedef {{src:string, frames:number, frameStarts?:number[], view?:'side'}} Strip */
/** @typedef {{shoulders:number,torso:number,muscle:number}} Body */
/** Sheets for one running style. `strideMetres` is the distance one drawn cycle covers;
 * every player who runs with these sheets uses it, so shared drawings keep one pace.
 * @template T @typedef {{front:T, side:T, steps?:{front:T,side:T}, strideMetres?:number, frontCycle?:number[], sideCycle?:number[], frontIdleCell?:number}} RunnerSheets */
/** A run that Phaser plays as a looping sprite animation, one strip of equal cells per
 * file. `carry` repeats the stride with the ball drawn in. `stand` is the cell held while
 * the player stands still. `sole` is the boots' row and `height` the crown-to-boots size
 * of the body, both in source pixels.
 * @template T @typedef {{run:T, carry:T, frames:number, stand:number, sole:number, height:number}} RunAnimation */
/** A shot that Phaser plays once as a sprite animation, with the ball drawn in each cell.
 * `fps` and `holdMs`, the extra time per cell, set the pace as in test-animations; the
 * whole shot is then fitted to the strike clip. `sole` and `height` as in RunAnimation.
 * @template T @typedef {{src:T, frames:number, fps:number, holdMs:number[], sole:number, height:number}} ShotAnimation */
/** A first touch painted on the receive scene, one ball-less strip of equal cells.
 * `frameStarts` is the fraction of the scene at which each cell begins, `contact` the cell
 * where the boot meets the ball, and `ball` the ball's centre on that cell, in source pixels
 * from the cell's centre and the boot line. `sole` and `height` as in RunAnimation.
 * @template T @typedef {{src:T, frames:number, frameStarts:number[], contact:number, ball:{x:number,y:number}, sole:number, height:number}} ReceiveAnimation */
/** test-animations' "Barrida en estadio", which opens a rival's dribble: a sheet of the run,
 * jump and slide drawings that stadiumSlide.js cuts up, and the stadium behind the jump.
 * @template T @typedef {{src:T, stadium:T, facesLeft?:boolean}} SlideAnimation */
/** test-animations' "Interceptar pase": a strip of square drawings, the close-up of the jump
 * and the low-angle stretch, with the stadium behind the stretch and an aerial ball in square
 * cells that meets the boot.
 * @template T @typedef {{src:T, frames:number, stadium:T, ball:T, ballSize:number, ballCells:number, facesLeft?:boolean}} InterceptAnimation */
/** test-animations' "Festejo de gol": a sheet of the celebration drawings that
 * stadiumCelebration.js cuts up, and the stadium behind them. `confetti` is the two colours of the
 * paper, River's red and white when missing.
 * @template T @typedef {{src:T, stadium:T, confetti?:[string,string]}} Celebration */
/** A dribbler's drawn move past the defenders, one ball-less strip of equal cells. `ball`
 * places the ball in each cell, in source pixels: `x` is its centre from the cell's centre,
 * `lift` the gap between its underside and the boot line, and `diameter` its size, which
 * grows as the move brings it toward the camera. `sole` and `height` as in RunAnimation.
 * @template T @typedef {{src:T, frames:number, ball:{x:number,lift:number,diameter:number}[], sole:number, height:number, facesLeft?:boolean}} BeatAnimation */
/** A side-on tracking shot for the live view, from test-animations: a strip of equal cells,
 * and a separate rolling ball in square cells. `contact` is the drawing
 * at which the boot pushes the ball, once every two strides. `sole` as in RunAnimation.
 * `facesLeft` marks a strip drawn facing left: the whole shot then runs toward the left of the
 * screen, as Boca attacks, with the ball ahead of him and the grass streaming that way.
 * @template T @typedef {{src:T, frames:number, fps:number, sole:number, contact:number, facesLeft?:boolean, ball:T, ballSize:number, ballCells:number}} SideRun */
/** A pass from test-animations' "Pase en estadio": a strip of square kick drawings and an
 * aerial ball in square cells. The run-up borrows the passer's SideRun. `facesLeft` as in SideRun:
 * the whole pass is then framed mirrored, toward the left of the screen.
 * @template T @typedef {{src:T, frames:number, ball:T, ballSize:number, ballCells:number, facesLeft?:boolean}} StadiumPass */
/** A shot from test-animations' "Disparo en estadio": a strip of square volley drawings, the
 * stadium behind the shooter and an aerial ball in square cells.
 * @template T @typedef {{src:T, frames:number, stadium:T, ball:T, ballSize:number, ballCells:number, facesLeft?:boolean}} StadiumShot */
/** A header from test-animations' "Cabezazo": a 2 × 2 grid of drawings, the stadium behind the
 * heading player and an aerial ball in square cells. The jump borrows the interception's first drawing.
 * @template T @typedef {{src:T, stadium:T, ball:T, ballSize:number, ballCells:number, facesLeft?:boolean}} HeaderAnimation */
/** A keeper bracing for a shot, from test-animations' "Previa de la atajada": two drawings side
 * by side, gloves together and arms open, and the stadium behind his net.
 * @template T @typedef {{src:T, stadium:T}} ReadyAnimation */
/** A keeper's punch from test-animations' "Volada y despeje de puño": a strip of square drawings
 * (the dive, the climb and the punch), the stadium behind him and an aerial ball in square cells.
 * @template T @typedef {{src:T, frames:number, stadium:T, ball:T, ballSize:number, ballCells:number}} PunchAnimation */
/** A keeper's catch from test-animations' "Volada y atajada a dos manos": a strip of two square
 * drawings, gloves open and the ball held, the stadium and an aerial ball in square cells. Its
 * opening dive borrows the first drawing of his PunchAnimation.
 * @template T @typedef {{src:T, frames:number, stadium:T, ball:T, ballSize:number, ballCells:number}} CatchAnimation */
/** A keeper's goal kick from test-animations' "Saque de arquero": a 3 × 2 sheet of the drop and
 * the volley, the stadium behind him and an aerial ball in square cells.
 * @template T @typedef {{src:T, stadium:T, ball:T, ballSize:number, ballCells:number}} GoalKickAnimation */
/** A keeper beaten by a shot, from test-animations' "Gol recibido": one drawing of him at full
 * stretch, twice as wide as tall, the stadium and an aerial ball in square cells.
 * @template T @typedef {{src:T, stadium:T, ball:T, ballSize:number, ballCells:number}} ConcededAnimation */
/** A keeper facing a penalty from test-animations' "Espera de penal": the drawing in which he waits,
 * the stadium and an aerial ball in square cells. `dives` holds one square drawing for each side, as
 * the kicker sees it. Without one for the center he stays on his feet there.
 * @template T @typedef {{src:T, stadium:T, ball:T, ballSize:number, ballCells:number, dives:{Left:T, Center?:T, Right:T}}} PenaltyAnimation */
/** A corner kick from test-animations' "Tiro de esquina": a strip of square drawings of the taker
 * beside the flag, the stadium and an aerial ball in square cells. `height` is his crown-to-boots
 * size and `bootX` the standing boot's column in each drawing, both in source pixels.
 * @template T @typedef {{src:T, frames:number, height:number, bootX:number[], stadium:T, ball:T, ballSize:number, ballCells:number, facesLeft?:boolean}} CornerAnimation */
/** A pass arriving in the area from test-animations' "Área – Pase": one drawing of the waiting
 * receiver, the stadium and an aerial ball in square cells.
 * @template T @typedef {{src:T, stadium:T, ball:T, ballSize:number, ballCells:number, facesLeft?:boolean}} AreaPassAnimation */
/** A first touch on a dropping pass from test-animations' "Recepción de pase": a 3 × 2 sheet of
 * 420 × 672 cells and a ball in square cells. It plays over the live stadium.
 * @template T @typedef {{src:T, ball:T, ballSize:number, facesLeft?:boolean}} TrapAnimation */
/** @typedef {{runner?:RunnerSheets<string>,body?:Body,concept?:{name:string,src:string,teamLabel?:string}, captain?:boolean, river97?:'short'|'long', menu?:{avatar:string}, portrait?:'luna'|'rivera'|{src:string,turn?:string}, strideMetres?:number, animations?:Partial<Record<Motion,Strip>>, possessionArt?:string, runAnimation?:RunAnimation<string>, shotAnimation?:ShotAnimation<string>, receiveAnimation?:ReceiveAnimation<string>, slideAnimation?:SlideAnimation<string>, beatAnimation?:BeatAnimation<string>, sideRun?:SideRun<string>, stadiumPass?:StadiumPass<string>, stadiumShot?:StadiumShot<string>, interceptAnimation?:InterceptAnimation<string>, headerAnimation?:HeaderAnimation<string>, celebration?:Celebration<string>, readyAnimation?:ReadyAnimation<string>, penaltyAnimation?:PenaltyAnimation<string>, punchAnimation?:PunchAnimation<string>, catchAnimation?:CatchAnimation<string>, goalKickAnimation?:GoalKickAnimation<string>, concededAnimation?:ConcededAnimation<string>, cornerAnimation?:CornerAnimation<string>, areaPassAnimation?:AreaPassAnimation<string>, trapAnimation?:TrapAnimation<string>, driveDetails?:string}} Profile */

// Ball positions on each drawing of the "Regate" strip, whose sheets all have the same layout.
// The ball follows the viewer's positions: lifted on cells 2 to 4, then carried across the body in
// the cut back.
/** @type {BeatAnimation<string>['ball']} */
const regateBall = [
  { x: 0, lift: 0, diameter: 59 },
  { x: 12, lift: 1, diameter: 60 },
  { x: 55, lift: 80, diameter: 62 },
  { x: 87, lift: 67, diameter: 63 },
  { x: 118, lift: 28, diameter: 64 },
  { x: 165, lift: 0, diameter: 66 },
  { x: 119, lift: 0, diameter: 68 },
  { x: -47, lift: 2, diameter: 69 },
  { x: -149, lift: 1, diameter: 70 },
  { x: -152, lift: 1, diameter: 73 },
  { x: -87, lift: 5, diameter: 77 },
  { x: -37, lift: 0, diameter: 80 },
];

// Hold the two support drawings longer than the swing and reach.
const eightFrameStride = [1, 1, 2, 2, 3, 4, 5, 5, 6, 6, 7, 8];

/** Every scene a keeper plays, from test-animations' keeper drawings. Both keepers' sheets share
 * one layout, so a folder with these eight files is all a new keeper needs. `penaltyCenter` adds
 * the drawing of his jump when he stays in the middle for a penalty.
 * @param {string} folder @param {{penaltyCenter?:boolean}} [options] */
function keeperArt(folder, { penaltyCenter } = {}) {
  const stadium = '/scenes/monumental.webp';
  const scene = { stadium, ball: '/scenes/aerial-ball.webp', ballSize: 480, ballCells: 12 };
  return {
    readyAnimation: { src: folder + '/ready-stadium.webp', stadium },
    // How he waits for a penalty, behind the menu, and how he dives for it.
    penaltyAnimation: {
      src: folder + '/penalty-stadium.webp',
      ...scene,
      dives: {
        Left: folder + '/penalty-left-stadium.webp',
        Center: penaltyCenter ? folder + '/penalty-center-stadium.webp' : undefined,
        Right: folder + '/penalty-right-stadium.webp',
      },
    },
    // The first drawing of the punch is the dive that opens every save.
    punchAnimation: { src: folder + '/punch-stadium.webp', frames: 3, ...scene },
    catchAnimation: { src: folder + '/catch-stadium.webp', frames: 2, ...scene },
    goalKickAnimation: { src: folder + '/goal-kick-stadium.webp', ...scene },
    concededAnimation: { src: folder + '/conceded-stadium.webp', ...scene },
  };
}

/** Every scene an outfielder plays, from test-animations. The sheets share one layout, so a new
 * player needs a folder with these nine files and the measurements of his corner kick: `height` is
 * his size from crown to boots and `bootX` the standing boot's column in each of the six drawings,
 * both in source pixels. They keep that boot still on the grass while he kicks.
 * `facesLeft` marks drawings that face left, as Boca attacks. `confetti` is the two colours of the
 * paper when he scores, River's red and white when missing.
 * @param {string} folder
 * @param {{corner:{height:number,bootX:number[]}, facesLeft?:boolean, confetti?:[string,string]}} options */
function outfielderArt(folder, { corner, facesLeft, confetti }) {
  const stadium = '/scenes/monumental.webp';
  const flight = { ball: '/scenes/aerial-ball.webp', ballSize: 480, ballCells: 12, facesLeft };
  return {
    // Controlling him switches the live view to this side-on shot.
    sideRun: {
      src: folder + '/run-side-stadium.webp',
      frames: 6,
      fps: 10,
      sole: 568,
      contact: 3.3,
      facesLeft,
      ball: '/scenes/rolling-ball.webp',
      ballSize: 144,
      ballCells: 40,
    },
    // Every ordinary pass: a run-up on sideRun, a low-angle kick and the ball's flight.
    stadiumPass: { src: folder + '/pass-stadium.webp', frames: 6, ...flight },
    // Shown instead of the duels when his dribble wins.
    beatAnimation: {
      src: folder + '/dribble-beat.webp',
      frames: 12,
      ball: regateBall,
      sole: 640,
      height: 530,
      facesLeft,
    },
    // Plays before a rival's duels.
    slideAnimation: { src: folder + '/slide-stadium.webp', stadium, facesLeft },
    // Cuts out a rival's pass. Its first drawing also opens the header.
    interceptAnimation: { src: folder + '/intercept-stadium.webp', frames: 2, stadium, ...flight },
    headerAnimation: { src: folder + '/header-stadium.webp', stadium, ...flight },
    stadiumShot: { src: folder + '/shot-stadium.webp', frames: 8, stadium, ...flight },
    cornerAnimation: {
      src: folder + '/corner-stadium.webp',
      frames: 6,
      ...corner,
      stadium,
      ...flight,
    },
    celebration: { src: folder + '/celebrate-stadium.webp', stadium, confetti },
  };
}

/** How a teammate waits for a pass in the rival's area. Players without their own share the team's.
 * @param {string} folder @param {boolean} [facesLeft] */
function areaPassArt(folder, facesLeft) {
  return {
    src: folder + '/area-pass-stadium.webp',
    stadium: '/scenes/monumental.webp',
    ball: '/scenes/aerial-ball.webp',
    ballSize: 480,
    ballCells: 12,
    facesLeft,
  };
}

/** How a teammate brings down a pass outside the area. Players without their own share the team's.
 * @param {string} folder @param {boolean} [facesLeft] */
function trapArt(folder, facesLeft) {
  return {
    src: folder + '/trap-stadium.webp',
    ball: '/scenes/rolling-ball.webp',
    ballSize: 144,
    facesLeft,
  };
}

// Boca's drawings face left. Riquelme's and Palermo's are traced over the same poses, so they
// share the corner's measurements too.
/** @type {Parameters<typeof outfielderArt>[1]} */
const boca = {
  corner: { height: 448, bootX: [257, 256, 253, 254, 275, 271] },
  facesLeft: true,
  confetti: ['#0849bd', '#ffcf14'],
};

// Team code, then shirt number. Omitted actions use the joint-based renderer.
/** @type {Record<string,Record<number,Profile>>} */
export const roster = {
  RIV: {
    1: {
      ...keeperArt('/players/river/burgos', { penaltyCenter: true }),
      concept: { name: 'Germán Burgos', src: '/players/river/burgos/portrait.png' },
      menu: { avatar: '/players/river/burgos/avatar.png' },
    },
    2: {
      // His own stadium scenes, instead of the ones the other River outfielders share.
      ...outfielderArt('/players/river/ayala', {
        corner: { height: 438, bootX: [252, 255, 259, 269, 241, 250] },
      }),
      areaPassAnimation: areaPassArt('/players/river/ayala'),
      trapAnimation: trapArt('/players/river/ayala'),
    },
    3: {
      // His own stadium scenes, instead of the ones the other River outfielders share.
      ...outfielderArt('/players/river/sorin', {
        corner: { height: 442, bootX: [240, 247, 251, 274, 236, 249] },
      }),
      areaPassAnimation: areaPassArt('/players/river/sorin'),
      trapAnimation: trapArt('/players/river/sorin'),
      river97: 'short',
      portrait: {
        src: '/players/river/sorin/head.webp',
        turn: '/players/river/sorin/turn.webp',
      },
      concept: { name: 'Juan Pablo Sorín', src: '/players/river/sorin/portrait.webp' },
      menu: { avatar: '/players/river/sorin/avatar.webp' },
    },
    4: {
      // His own stadium scenes, instead of the ones the other River outfielders share.
      ...outfielderArt('/players/river/diaz', {
        corner: { height: 441, bootX: [243, 250, 254, 267, 245, 247] },
      }),
      areaPassAnimation: areaPassArt('/players/river/diaz'),
      trapAnimation: trapArt('/players/river/diaz'),
      river97: 'short',
      portrait: {
        src: '/players/river/diaz/head.webp',
        turn: '/players/river/diaz/turn.webp',
      },
      concept: { name: 'Hernán Díaz', src: '/players/river/diaz/portrait.webp' },
      menu: { avatar: '/players/river/diaz/avatar.webp' },
    },
    5: {
      // Astrada's own stadium scenes, instead of the ones the other River outfielders share.
      ...outfielderArt('/players/river/astrada', {
        corner: { height: 437, bootX: [229, 229, 253, 226, 204, 228] },
      }),
      areaPassAnimation: areaPassArt('/players/river/astrada'),
      trapAnimation: trapArt('/players/river/astrada'),
    },
    6: {
      // His own stadium scenes, instead of the ones the other River outfielders share.
      ...outfielderArt('/players/river/berizzo', {
        corner: { height: 442, bootX: [237, 250, 252, 264, 234, 242] },
      }),
      areaPassAnimation: areaPassArt('/players/river/berizzo'),
      trapAnimation: trapArt('/players/river/berizzo'),
    },
    7: {
      // His own stadium scenes, instead of the ones the other River outfielders share.
      ...outfielderArt('/players/river/salas', {
        corner: { height: 457, bootX: [252, 256, 259, 262, 238, 244] },
      }),
      areaPassAnimation: areaPassArt('/players/river/salas'),
      trapAnimation: trapArt('/players/river/salas'),
      body: { shoulders: 1.04, torso: 0.95, muscle: 1.09 },
      river97: 'short',
      strideMetres: 4.4,
      portrait: { src: '/players/river/salas/head.png', turn: '/players/river/salas/turn.png' },
      concept: { name: 'Marcelo Salas', src: '/players/river/salas/portrait.png' },
      menu: { avatar: '/players/river/salas/avatar.png' },
    },
    8: {
      // His own stadium scenes, instead of the ones the other River outfielders share.
      ...outfielderArt('/players/river/monserrat', {
        corner: { height: 443, bootX: [254, 268, 256, 264, 237, 226] },
      }),
      areaPassAnimation: areaPassArt('/players/river/monserrat'),
      trapAnimation: trapArt('/players/river/monserrat'),
      portrait: 'rivera',
      strideMetres: 3.45,
    },
    9: {
      // Francescoli's stadium scenes, for every River outfielder without his own.
      ...outfielderArt('/players/river/francescoli', {
        corner: { height: 457, bootX: [252, 255, 258, 258, 235, 239] },
      }),
      areaPassAnimation: areaPassArt('/players/river/francescoli'),
      trapAnimation: trapArt('/players/river/francescoli'),
      // His face and his boot, side by side, for his special shot.
      driveDetails: '/players/river/francescoli/drive-shot.webp',
      animations: {
        // Only his own shot is used, on his character sheet; the rest comes from RIV[10].
        shoot: {
          src: '/players/river/francescoli/shoot-v2.webp',
          frames: 6,
          frameStarts: [0, 0.15, 0.24, 0.38, 0.52, 0.76],
        },
      },
      body: { shoulders: 0.96, torso: 1.07, muscle: 0.95 },
      concept: { name: 'Enzo Francescoli', src: '/players/river/francescoli/portrait.png' },
      captain: true,
      river97: 'long',
      portrait: {
        src: '/players/river/francescoli/head.png',
        turn: '/players/river/francescoli/turn.png',
      },
      menu: { avatar: '/players/river/francescoli/avatar.png' },
    },
    10: {
      animations: {
        // Redrawn pass, refitted to the old 640 × 512 grid: same runner height and boot line,
        // with the kicking boot reaching the waiting ball on cells 3 and 4.
        pass: { src: '/players/river/francescoli/pass-v2.webp', frames: 6 },
        dribble: { src: '/players/river/gallardo/dribble.webp', frames: 6, view: 'side' },
        tackle: { src: '/players/river/gallardo/tackle.webp', frames: 6, view: 'side' },
        block: { src: '/players/river/gallardo/block.webp', frames: 6, view: 'side' },
        celebrate: { src: '/players/river/gallardo/celebrate.webp', frames: 6 },
        shoot: {
          src: '/players/river/gallardo/shoot-v2.webp',
          frames: 6,
          // Adjusting step, left plant, swing, contact, follow-through, recovery.
          frameStarts: [0, 0.19, 0.29, 0.38, 0.44, 0.68],
        },
      },
      // His own stadium scenes, instead of the ones the other River outfielders share.
      ...outfielderArt('/players/river/gallardo', {
        corner: { height: 442, bootX: [230, 235, 255, 224, 201, 224] },
      }),
      areaPassAnimation: areaPassArt('/players/river/gallardo'),
      trapAnimation: trapArt('/players/river/gallardo'),
      runner: {
        front: '/players/river/francescoli/run-front-v2.webp',
        frontIdleCell: 2,
        side: '/players/river/gallardo/run-side-v3.webp',
        frontCycle: eightFrameStride,
        sideCycle: eightFrameStride,
        strideMetres: 4.6,
      },
      portrait: {
        src: '/players/river/gallardo/head.png',
        turn: '/players/river/gallardo/turn.png',
      },
      concept: { name: 'Marcelo Gallardo', src: '/players/river/gallardo/portrait.png' },
      menu: { avatar: '/players/river/gallardo/avatar.png' },
      body: { shoulders: 0.9, torso: 0.94, muscle: 0.9 },
    },
    11: {
      // His own stadium scenes, instead of the ones the other River outfielders share.
      ...outfielderArt('/players/river/berti', {
        corner: { height: 455, bootX: [250, 253, 262, 264, 239, 243] },
      }),
      areaPassAnimation: areaPassArt('/players/river/berti'),
      trapAnimation: trapArt('/players/river/berti'),
      body: { shoulders: 1.01, torso: 1.03, muscle: 1.02 },
      river97: 'short',
      portrait: { src: '/players/river/berti/head.png', turn: '/players/river/berti/turn.png' },
      concept: { name: 'Sergio Berti', src: '/players/river/berti/portrait.png' },
      menu: { avatar: '/players/river/berti/avatar.png' },
    },
  },
  BAY: { 17: { portrait: 'rivera' } },
  // Boca Juniors' 2000 Copa Libertadores final XI. Names and ratings live in
  // data/players.json and positions in formations.js; this file holds artwork only.
  BOC: {
    1: {
      ...keeperArt('/players/boca/cordoba'),
      concept: {
        name: 'Óscar Córdoba',
        teamLabel: 'Boca Juniors 2000',
        src: '/players/boca/cordoba/portrait.webp',
      },
    },
    2: {
      // His own stadium scenes, instead of the ones the other Boca outfielders share.
      ...outfielderArt('/players/boca/bermudez', {
        ...boca,
        corner: { height: 447, bootX: [254, 262, 257, 261, 269, 270] },
      }),
      areaPassAnimation: areaPassArt('/players/boca/bermudez', true),
      trapAnimation: trapArt('/players/boca/bermudez', true),
      captain: true,
    },
    3: {
      // His own stadium scenes, instead of the ones the other Boca outfielders share.
      ...outfielderArt('/players/boca/arruabarrena', {
        ...boca,
        corner: { height: 447, bootX: [263, 261, 250, 240, 252, 257] },
      }),
      areaPassAnimation: areaPassArt('/players/boca/arruabarrena', true),
      trapAnimation: trapArt('/players/boca/arruabarrena', true),
    },
    4: {
      // His own stadium scenes, instead of the ones the other Boca outfielders share.
      ...outfielderArt('/players/boca/ibarra', {
        ...boca,
        corner: { height: 447, bootX: [261, 263, 260, 252, 270, 264] },
      }),
      areaPassAnimation: areaPassArt('/players/boca/ibarra', true),
      trapAnimation: trapArt('/players/boca/ibarra', true),
    },
    5: {
      // His own stadium scenes, instead of the ones the other Boca outfielders share.
      ...outfielderArt('/players/boca/serna', {
        ...boca,
        corner: { height: 447, bootX: [258, 257, 249, 247, 280, 270] },
      }),
      areaPassAnimation: areaPassArt('/players/boca/serna', true),
      trapAnimation: trapArt('/players/boca/serna', true),
    },
    6: {
      // His own stadium scenes, instead of the ones the other Boca outfielders share.
      ...outfielderArt('/players/boca/samuel', {
        ...boca,
        corner: { height: 447, bootX: [261, 262, 255, 251, 280, 278] },
      }),
      areaPassAnimation: areaPassArt('/players/boca/samuel', true),
      trapAnimation: trapArt('/players/boca/samuel', true),
    },
    7: {
      // His own stadium scenes, instead of the ones the other Boca outfielders share.
      ...outfielderArt('/players/boca/schelotto', {
        ...boca,
        corner: { height: 448, bootX: [267, 264, 254, 243, 269, 254] },
      }),
      areaPassAnimation: areaPassArt('/players/boca/schelotto', true),
      trapAnimation: trapArt('/players/boca/schelotto', true),
    },
    8: {
      // His own stadium scenes, instead of the ones the other Boca outfielders share.
      ...outfielderArt('/players/boca/battaglia', {
        ...boca,
        corner: { height: 449, bootX: [253, 257, 258, 237, 269, 260] },
      }),
      areaPassAnimation: areaPassArt('/players/boca/battaglia', true),
      trapAnimation: trapArt('/players/boca/battaglia', true),
    },
    9: {
      // His own stadium scenes, instead of the ones the other Boca outfielders share.
      ...outfielderArt('/players/boca/palermo', boca),
      areaPassAnimation: areaPassArt('/players/boca/palermo', true),
      trapAnimation: trapArt('/players/boca/palermo', true),
      // Both heads are cut from the portrait, which looks to one side; the turn is its mirror image.
      portrait: {
        src: '/players/boca/palermo/head.webp',
        turn: '/players/boca/palermo/turn.webp',
      },
      concept: {
        name: 'Martín Palermo',
        teamLabel: 'Boca Juniors 2000',
        src: '/players/boca/palermo/portrait.webp',
      },
    },
    // Boca outfielders without their own drawings move with Riquelme's (see appearance in appearances.js).
    10: {
      runner: {
        front: '/players/boca/riquelme/run-front.webp',
        side: '/players/boca/riquelme/run-side.webp',
        // Match River's shared sheets so both teams run at the same cadence.
        strideMetres: 4.6,
      },
      animations: {
        pass: { src: '/players/boca/riquelme/pass-ground.webp', frames: 6 },
        dribble: { src: '/players/boca/riquelme/dribble.webp', frames: 6, view: 'side' },
        shoot: {
          src: '/players/boca/riquelme/shoot.webp',
          frames: 6,
          frameStarts: [0, 0.15, 0.27, 0.36, 0.47, 0.72],
        },
      },
      // Riquelme's stadium scenes, for every Boca outfielder without his own.
      ...outfielderArt('/players/boca/riquelme', boca),
      areaPassAnimation: areaPassArt('/players/boca/riquelme', true),
      trapAnimation: trapArt('/players/boca/riquelme', true),
      concept: {
        name: 'Juan Román Riquelme',
        teamLabel: 'Boca Juniors 2000',
        src: '/players/boca/riquelme/portrait.png',
      },
      // The front head is cut from the portrait; the side view is drawn to match it.
      portrait: { src: '/players/boca/riquelme/head.png', turn: '/players/boca/riquelme/turn.png' },
    },
    11: {
      // His own stadium scenes, instead of the ones the other Boca outfielders share.
      ...outfielderArt('/players/boca/basualdo', {
        ...boca,
        corner: { height: 448, bootX: [252, 263, 253, 253, 269, 279] },
      }),
      areaPassAnimation: areaPassArt('/players/boca/basualdo', true),
      trapAnimation: trapArt('/players/boca/basualdo', true),
    },
  },
};
