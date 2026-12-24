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
/** A corner kick from test-animations' "Tiro de esquina": a strip of square drawings of the taker
 * beside the flag, the stadium and an aerial ball in square cells. `height` is his crown-to-boots
 * size and `bootX` the standing boot's column in each drawing, both in source pixels.
 * @template T @typedef {{src:T, frames:number, height:number, bootX:number[], stadium:T, ball:T, ballSize:number, ballCells:number, facesLeft?:boolean}} CornerAnimation */
/** @typedef {{runner?:RunnerSheets<string>,body?:Body,concept?:{name:string,src:string,teamLabel?:string}, captain?:boolean, river97?:'short'|'long', menu?:{avatar:string}, portrait?:'luna'|'rivera'|{src:string,turn?:string}, strideMetres?:number, animations?:Partial<Record<Motion,Strip>>, possessionArt?:string, runAnimation?:RunAnimation<string>, shotAnimation?:ShotAnimation<string>, receiveAnimation?:ReceiveAnimation<string>, slideAnimation?:SlideAnimation<string>, beatAnimation?:BeatAnimation<string>, sideRun?:SideRun<string>, stadiumPass?:StadiumPass<string>, stadiumShot?:StadiumShot<string>, interceptAnimation?:InterceptAnimation<string>, headerAnimation?:HeaderAnimation<string>, celebration?:Celebration<string>, readyAnimation?:ReadyAnimation<string>, punchAnimation?:PunchAnimation<string>, catchAnimation?:CatchAnimation<string>, goalKickAnimation?:GoalKickAnimation<string>, concededAnimation?:ConcededAnimation<string>, cornerAnimation?:CornerAnimation<string>}} Profile */

// Ball positions on each drawing of the "Regate" strip, shared by Francescoli's and Riquelme's, whose
// sheets have the same layout. The ball follows the viewer's positions: lifted on cells 2 to 4,
// then carried across the body in the cut back.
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
 * one layout, so a folder with these five files is all a new keeper needs.
 * @param {string} folder */
function keeperArt(folder) {
  const stadium = '/scenes/monumental.webp';
  const scene = { stadium, ball: '/scenes/aerial-ball.webp', ballSize: 480, ballCells: 12 };
  return {
    readyAnimation: { src: folder + '/ready-stadium.webp', stadium },
    // The first drawing of the punch is the dive that opens every save.
    punchAnimation: { src: folder + '/punch-stadium.webp', frames: 3, ...scene },
    catchAnimation: { src: folder + '/catch-stadium.webp', frames: 2, ...scene },
    goalKickAnimation: { src: folder + '/goal-kick-stadium.webp', ...scene },
    concededAnimation: { src: folder + '/conceded-stadium.webp', ...scene },
  };
}

// Team code, then shirt number. Omitted actions use the joint-based renderer.
/** @type {Record<string,Record<number,Profile>>} */
export const roster = {
  RIV: {
    1: {
      ...keeperArt('/players/river/burgos'),
      concept: { name: 'Germán Burgos', src: '/players/river/burgos/portrait.png' },
      menu: { avatar: '/players/river/burgos/avatar.png' },
    },
    3: {
      river97: 'short',
      runner: {
        front: '/players/river/sorin/run-front.webp',
        side: '/players/river/sorin/run-side.webp',
        frontCycle: eightFrameStride,
        sideCycle: eightFrameStride,
        strideMetres: 4.2,
      },
      animations: {
        pass: { src: '/players/river/sorin/pass-ground.webp', frames: 6 },
        dribble: { src: '/players/river/sorin/dribble.webp', frames: 6, view: 'side' },
        receive: { src: '/players/river/sorin/receive.webp', frames: 6 },
        shoot: { src: '/players/river/sorin/shoot.webp', frames: 6 },
        tackle: { src: '/players/river/sorin/tackle.webp', frames: 6, view: 'side' },
        block: { src: '/players/river/sorin/block.webp', frames: 6, view: 'side' },
        celebrate: { src: '/players/river/sorin/celebrate.webp', frames: 6 },
      },
      portrait: {
        src: '/players/river/sorin/head.webp',
        turn: '/players/river/sorin/turn.webp',
      },
      concept: { name: 'Juan Pablo Sorín', src: '/players/river/sorin/portrait.webp' },
      menu: { avatar: '/players/river/sorin/avatar.webp' },
    },
    4: {
      river97: 'short',
      runner: {
        front: '/players/river/diaz/run-front.webp',
        side: '/players/river/diaz/run-side.webp',
        frontCycle: eightFrameStride,
        sideCycle: eightFrameStride,
        strideMetres: 4.2,
      },
      animations: {
        pass: { src: '/players/river/diaz/pass-ground.webp', frames: 6 },
        dribble: { src: '/players/river/diaz/dribble.webp', frames: 6, view: 'side' },
        receive: { src: '/players/river/diaz/receive.webp', frames: 6 },
        shoot: { src: '/players/river/diaz/shoot.webp', frames: 6 },
        tackle: { src: '/players/river/diaz/tackle.webp', frames: 6, view: 'side' },
        block: { src: '/players/river/diaz/block.webp', frames: 6, view: 'side' },
        celebrate: { src: '/players/river/diaz/celebrate.webp', frames: 6 },
      },
      portrait: {
        src: '/players/river/diaz/head.webp',
        turn: '/players/river/diaz/turn.webp',
      },
      concept: { name: 'Hernán Díaz', src: '/players/river/diaz/portrait.webp' },
      menu: { avatar: '/players/river/diaz/avatar.webp' },
    },
    7: {
      animations: {
        pass: { src: '/players/river/salas/pass-ground.png', frames: 6 },
        shoot: {
          src: '/players/river/salas/shoot-v2.png',
          frames: 8,
          // Run-up, plant, swing, contact, two follow-throughs, recovery and landing.
          frameStarts: [0, 0.14, 0.24, 0.32, 0.38, 0.47, 0.62, 0.78],
        },
      },
      runner: {
        front: '/players/river/salas/run-front.png',
        side: '/players/river/salas/run-side.png',
        steps: {
          front: '/players/river/salas/step-front.png',
          side: '/players/river/salas/step-side.png',
        },
      },
      body: { shoulders: 1.04, torso: 0.95, muscle: 1.09 },
      river97: 'short',
      strideMetres: 4.4,
      portrait: { src: '/players/river/salas/head.png', turn: '/players/river/salas/turn.png' },
      concept: { name: 'Marcelo Salas', src: '/players/river/salas/portrait.png' },
      menu: { avatar: '/players/river/salas/avatar.png' },
    },
    8: { portrait: 'rivera', strideMetres: 3.45 },
    9: {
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
      // Francescoli's "Pase en estadio" from test-animations: a run-up on sideRun, a low-angle
      // kick and the ball's flight toward the camera, for every ordinary River pass.
      stadiumPass: {
        src: '/players/river/francescoli/pass-stadium.webp',
        frames: 6,
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
      },
      // Francescoli's "Conducción en estadio" from test-animations. Controlling a River
      // outfielder switches the live view to this side-on shot.
      sideRun: {
        src: '/players/river/francescoli/run-side-stadium.webp',
        frames: 6,
        fps: 10,
        sole: 568,
        contact: 3.3,
        ball: '/scenes/rolling-ball.webp',
        ballSize: 144,
        ballCells: 40,
      },
      // Francescoli's "Regate" from test-animations, shown instead of the duels when a River
      // dribble wins. Its 4 × 3 grid is laid out here as one strip. The ball follows the
      // viewer's positions: lifted on cells 2 to 4, then carried across the body in the cut back.
      beatAnimation: {
        src: '/players/river/francescoli/dribble-beat-v2.webp',
        frames: 12,
        ball: regateBall,
        sole: 640,
        height: 530,
      },
      // Francescoli's "Barrida en estadio" from test-animations. A River defender plays it
      // before a rival's duels.
      slideAnimation: {
        src: '/players/river/francescoli/slide-stadium.webp',
        stadium: '/scenes/monumental.webp',
      },
      // Francescoli's "Interceptar pase" from test-animations, for every River outfielder who
      // cuts out a rival's pass.
      // Francescoli's "Festejo de gol" from test-animations, for every River outfielder who scores.
      celebration: {
        src: '/players/river/francescoli/celebrate-stadium.webp',
        stadium: '/scenes/monumental.webp',
      },
      // Francescoli's "Cabezazo" from test-animations, for every River outfielder who heads
      // a pass received in the area.
      headerAnimation: {
        src: '/players/river/francescoli/header-stadium.webp',
        stadium: '/scenes/monumental.webp',
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
      },
      interceptAnimation: {
        src: '/players/river/francescoli/intercept-stadium.webp',
        frames: 2,
        stadium: '/scenes/monumental.webp',
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
      },
      // Francescoli's "Tiro de esquina" from test-animations, for whoever takes River's corners.
      cornerAnimation: {
        src: '/players/river/francescoli/corner-stadium.webp',
        frames: 6,
        height: 457,
        bootX: [252, 255, 258, 258, 235, 239],
        stadium: '/scenes/monumental.webp',
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
      },
      // Francescoli's "Disparo en estadio" from test-animations: a volley in front of the stand
      // while the camera pulls back, for every River outfielder's shot. Its 4 × 2 grid is laid
      // out here as one strip.
      stadiumShot: {
        src: '/players/river/francescoli/shot-stadium.webp',
        frames: 8,
        stadium: '/scenes/monumental.webp',
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
      },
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
    3: { captain: true },
    9: {
      portrait: {
        src: '/players/boca/palermo/head.webp',
        turn: '/players/boca/palermo/turn.webp',
      },
      concept: {
        name: 'Martín Palermo',
        teamLabel: 'Boca Juniors 1997',
        src: '/players/boca/palermo/portrait.webp',
      },
    },
    // Every Boca outfielder moves with Riquelme's drawings (see appearance in appearances.js).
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
      // Riquelme's "Pase en estadio" from test-animations, for every ordinary Boca pass: River's
      // shot framed the other way round, toward the left of the screen.
      stadiumPass: {
        src: '/players/boca/riquelme/pass-stadium.webp',
        frames: 6,
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
        facesLeft: true,
      },
      // Riquelme's "Correr" from test-animations, for every Boca outfielder. It is River's
      // side-on shot drawn facing left, so Boca runs toward the left of the screen.
      sideRun: {
        src: '/players/boca/riquelme/run-side-stadium.webp',
        frames: 6,
        fps: 10,
        sole: 568,
        contact: 3.3,
        facesLeft: true,
        ball: '/scenes/rolling-ball.webp',
        ballSize: 144,
        ballCells: 40,
      },
      // Riquelme's "Regate" from test-animations, the same strip as Francescoli's drawn facing left.
      beatAnimation: {
        src: '/players/boca/riquelme/dribble-beat.webp',
        frames: 12,
        ball: regateBall,
        sole: 640,
        height: 530,
        facesLeft: true,
      },
      // Riquelme's "Barrida en estadio", for every Boca defender who sets up a rival's duels.
      slideAnimation: {
        src: '/players/boca/riquelme/slide-stadium.webp',
        stadium: '/scenes/monumental.webp',
        facesLeft: true,
      },
      // Riquelme's "Interceptar pase", for every Boca outfielder who cuts out a rival's pass.
      interceptAnimation: {
        src: '/players/boca/riquelme/intercept-stadium.webp',
        frames: 2,
        stadium: '/scenes/monumental.webp',
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
        facesLeft: true,
      },
      // Riquelme's "Cabezazo", for every Boca outfielder who heads a pass received in the area.
      headerAnimation: {
        src: '/players/boca/riquelme/header-stadium.webp',
        stadium: '/scenes/monumental.webp',
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
        facesLeft: true,
      },
      // Riquelme's "Tiro de esquina" from test-animations, for Boca's corners.
      cornerAnimation: {
        src: '/players/boca/riquelme/corner-stadium.webp',
        frames: 6,
        height: 448,
        bootX: [257, 256, 253, 254, 275, 271],
        stadium: '/scenes/monumental.webp',
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
        facesLeft: true,
      },
      // Riquelme's "Disparo en estadio", for every Boca outfielder's shot. Its 4 × 2 grid is
      // laid out here as one strip.
      stadiumShot: {
        src: '/players/boca/riquelme/shot-stadium.webp',
        frames: 8,
        stadium: '/scenes/monumental.webp',
        ball: '/scenes/aerial-ball.webp',
        ballSize: 480,
        ballCells: 12,
        facesLeft: true,
      },
      // Riquelme's "Festejo de gol", with Boca's blue and gold paper instead of River's red and white.
      celebration: {
        src: '/players/boca/riquelme/celebrate-stadium.webp',
        stadium: '/scenes/monumental.webp',
        confetti: ['#0849bd', '#ffcf14'],
      },
      concept: {
        name: 'Juan Román Riquelme',
        teamLabel: 'Boca Juniors 2000',
        src: '/players/boca/riquelme/portrait.png',
      },
      // The front head is cut from the portrait; the side view is drawn to match it.
      portrait: { src: '/players/boca/riquelme/head.png', turn: '/players/boca/riquelme/turn.png' },
    },
  },
};
