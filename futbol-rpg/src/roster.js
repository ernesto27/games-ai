/** @typedef {'idle'|'run'|'dribble'|'pass'|'shoot'|'receive'|'tackle'|'block'|'save'|'punch'|'celebrate'} Motion */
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
/** @typedef {{runner?:RunnerSheets<string>,body?:Body,concept?:{name:string,src:string,teamLabel?:string}, captain?:boolean, river97?:'short'|'long'|'keeper', menu?:{avatar:string,portrait:string}, portrait?:'luna'|'rivera'|{src:string,turn?:string}, strideMetres?:number, animations?:Partial<Record<Motion,Strip>>, possessionArt?:string, runAnimation?:RunAnimation<string>, shotAnimation?:ShotAnimation<string>}} Profile */

// Francescoli lifts the opposite knee in cell 4, then reaches in cell 3.
const riverFrontCycle = [1, 1, 2, 2, 4, 3, 5, 5, 6, 6, 7, 7];
// Hold the two support drawings longer than the swing and reach.
const eightFrameStride = [1, 1, 2, 2, 3, 4, 5, 5, 6, 6, 7, 8];

// Team code, then shirt number. Omitted actions use the joint-based renderer.
/** @type {Record<string,Record<number,Profile>>} */
export const roster = {
  RIV: {
    1: {
      animations: {
        // A diving catch, and the rising fist of a punch.
        save: { src: '/players/river/burgos/save.webp', frames: 6, view: 'side' },
        punch: { src: '/players/river/burgos/save-v2.webp', frames: 6, view: 'side' },
      },
      body: { shoulders: 1.13, torso: 1.06, muscle: 1.12 },
      river97: 'keeper',
      portrait: { src: '/players/river/burgos/head.png', turn: '/players/river/burgos/turn.png' },
      concept: { name: 'Germán Burgos', src: '/players/river/burgos/portrait.png' },
      menu: {
        avatar: '/players/river/burgos/avatar.png',
        portrait: '/players/river/burgos/menu.png',
      },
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
      menu: {
        avatar: '/players/river/sorin/avatar.webp',
        portrait: '/players/river/sorin/menu.webp',
      },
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
      menu: {
        avatar: '/players/river/diaz/avatar.webp',
        portrait: '/players/river/diaz/menu.webp',
      },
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
      menu: {
        avatar: '/players/river/salas/avatar.png',
        portrait: '/players/river/salas/menu.png',
      },
    },
    8: { portrait: 'rivera', strideMetres: 3.45 },
    9: {
      possessionArt: '/players/river/francescoli/interception-carry.webp',
      runner: {
        front: '/players/river/francescoli/run-front.webp',
        side: '/players/river/francescoli/run-side.webp',
        frontCycle: riverFrontCycle,
        // Long, unhurried strides: 550 ms per cycle at full speed, like Salas.
        strideMetres: 4.4,
      },
      animations: {
        pass: { src: '/players/river/francescoli/pass-ground.webp', frames: 6 },
        dribble: { src: '/players/river/francescoli/dribble.webp', frames: 6, view: 'side' },
        tackle: { src: '/players/river/francescoli/tackle-v2.webp', frames: 10, view: 'side' },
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
      menu: {
        avatar: '/players/river/francescoli/avatar.png',
        portrait: '/players/river/francescoli/menu.png',
      },
    },
    10: {
      animations: {
        pass: { src: '/players/river/gallardo/pass-ground.webp', frames: 6 },
        dribble: { src: '/players/river/gallardo/dribble.webp', frames: 6, view: 'side' },
        receive: { src: '/players/river/gallardo/receive.webp', frames: 6 },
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
      // Francescoli's six-drawing run in a three-quarter view, played by Phaser in the live view.
      runAnimation: {
        run: '/players/river/francescoli/run-3q.webp',
        carry: '/players/river/francescoli/run-3q-ball.webp',
        frames: 6,
        // The fifth drawing, with both boots on the turf, is the most upright.
        stand: 4,
        sole: 630,
        height: 555,
      },
      // Francescoli's shot from test-animations, ball included, played by Phaser in the strike.
      shotAnimation: {
        src: '/players/river/francescoli/shot-3q.webp',
        frames: 6,
        fps: 8,
        // A slow wind-up and plant, a quick contact and a long finish.
        holdMs: [200, 160, 80, 0, 0, 300],
        sole: 641,
        height: 545,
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
      menu: {
        avatar: '/players/river/gallardo/avatar.png',
        portrait: '/players/river/gallardo/menu.png',
      },
      body: { shoulders: 0.9, torso: 0.94, muscle: 0.9 },
    },
    11: {
      body: { shoulders: 1.01, torso: 1.03, muscle: 1.02 },
      river97: 'short',
      portrait: { src: '/players/river/berti/head.png', turn: '/players/river/berti/turn.png' },
      concept: { name: 'Sergio Berti', src: '/players/river/berti/portrait.png' },
      menu: {
        avatar: '/players/river/berti/avatar.png',
        portrait: '/players/river/berti/menu.png',
      },
    },
  },
  BAY: { 17: { portrait: 'rivera' } },
  // Boca Juniors' 2000 Copa Libertadores final XI. Names and ratings live in
  // data/players.json and positions in formations.js; this file holds artwork only.
  BOC: {
    1: { portrait: 'luna' },
    3: { captain: true },
    9: {
      runner: {
        front: '/players/boca/palermo/run-front.webp',
        side: '/players/boca/palermo/run-side.webp',
        frontCycle: eightFrameStride,
        sideCycle: eightFrameStride,
        // Match River's shared sheets so both teams run at the same cadence.
        strideMetres: 4.6,
      },
      animations: {
        pass: { src: '/players/boca/palermo/pass-ground.webp', frames: 6 },
        dribble: { src: '/players/boca/palermo/dribble.webp', frames: 6, view: 'side' },
        receive: { src: '/players/boca/palermo/receive.webp', frames: 6 },
        shoot: { src: '/players/boca/palermo/shoot.webp', frames: 6 },
        tackle: { src: '/players/boca/palermo/tackle.webp', frames: 6, view: 'side' },
        block: { src: '/players/boca/palermo/block.webp', frames: 6, view: 'side' },
        celebrate: { src: '/players/boca/palermo/celebrate.webp', frames: 6 },
      },
      portrait: {
        src: '/players/boca/palermo/head.webp',
        turn: '/players/boca/palermo/turn.webp',
      },
      concept: {
        name: 'Martín Palermo',
        teamLabel: 'Boca Juniors 1997',
        src: '/players/boca/palermo/portrait.webp',
      },
      menu: {
        avatar: '/players/boca/palermo/avatar.webp',
        portrait: '/players/boca/palermo/menu.webp',
      },
    },
    10: {
      runner: {
        front: '/players/boca/riquelme/run-front.webp',
        side: '/players/boca/riquelme/run-side.webp',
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
      concept: {
        name: 'Juan Román Riquelme',
        teamLabel: 'Boca Juniors 2000',
        src: '/players/boca/riquelme/portrait.png',
      },
      // The front head is cut from the portrait; the side view is drawn to match it.
      portrait: { src: '/players/boca/riquelme/head.png', turn: '/players/boca/riquelme/turn.png' },
      menu: {
        avatar: '/players/boca/riquelme/avatar.png',
        portrait: '/players/boca/riquelme/portrait.png',
      },
      strideMetres: 3.3,
    },
  },
};
