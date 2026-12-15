/** @typedef {'idle'|'run'|'dribble'|'pass'|'shoot'|'receive'|'tackle'|'block'|'save'|'celebrate'} Motion */
/** @typedef {{src:string, frames:number, frameStarts?:number[], view?:'side'}} Strip */
/** @typedef {{shoulders:number,torso:number,muscle:number}} Body */
/** Sheets for one running style. `strideMetres` is the distance one drawn cycle covers;
 * every player who runs with these sheets uses it, so shared drawings keep one pace.
 * @template T @typedef {{front:T, side:T, steps?:{front:T,side:T}, strideMetres?:number, frontCycle?:number[]}} RunnerSheets */
/** @typedef {{runner?:RunnerSheets<string>,body?:Body,name?:string, concept?:{name:string,src:string,teamLabel?:string}, captain?:boolean, river97?:'short'|'long'|'keeper', menu?:{avatar:string,portrait:string}, portrait?:'luna'|'rivera'|{src:string,turn?:string}, strideMetres?:number, animations?:Partial<Record<Motion,Strip>>}} Profile */

// Team code, then shirt number. Omitted actions use the joint-based renderer.
/** @type {Record<string,Record<number,Profile>>} */
export const roster = {
  RIV: {
    1: {
      name: 'Burgos',
      body: { shoulders: 1.13, torso: 1.06, muscle: 1.12 },
      river97: 'keeper',
      portrait: { src: '/players/river/burgos/head.png', turn: '/players/river/burgos/turn.png' },
      concept: { name: 'Germán Burgos', src: '/players/river/burgos/portrait.png' },
      menu: {
        avatar: '/players/river/burgos/avatar.png',
        portrait: '/players/river/burgos/menu.png',
      },
    },
    7: {
      name: 'Salas',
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
      name: 'Francescoli',
      runner: {
        front: '/players/river/francescoli/run-front.webp',
        side: '/players/river/francescoli/run-side.webp',
        // Long, unhurried strides: 550 ms per cycle at full speed, like Salas.
        strideMetres: 4.4,
      },
      animations: {
        pass: { src: '/players/river/francescoli/pass-ground.webp', frames: 6 },
        dribble: { src: '/players/river/francescoli/dribble.webp', frames: 6, view: 'side' },
        tackle: { src: '/players/river/francescoli/tackle-v2.webp', frames: 10, view: 'side' },
        shoot: {
          src: '/players/river/francescoli/shoot.webp',
          frames: 6,
          frameStarts: [0, 0.15, 0.27, 0.36, 0.47, 0.72],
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
      name: 'Gallardo',
      animations: {
        pass: { src: '/players/river/gallardo/pass-ground.webp', frames: 6 },
        dribble: { src: '/players/river/gallardo/dribble.webp', frames: 6, view: 'side' },
      },
      runner: {
        front: '/players/river/gallardo/run-front.webp',
        side: '/players/river/gallardo/run-side.webp',
        strideMetres: 4.4,
      },
      portrait: 'luna',
      body: { shoulders: 0.94, torso: 0.96, muscle: 0.94 },
    },
    11: {
      name: 'Berti',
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
  // Boca Juniors' 2000 Copa Libertadores final XI, placed in the game's 4-3-3 slots:
  // 1 keeper, 2–5 defenders, 6–8 midfielders, 9–11 forwards.
  BOC: {
    1: { name: 'Córdoba', portrait: 'luna' },
    2: { name: 'Ibarra' },
    3: { name: 'Bermúdez', captain: true },
    4: { name: 'Samuel' },
    5: { name: 'Arruabarrena' },
    6: { name: 'Battaglia' },
    7: { name: 'Traverso' },
    8: { name: 'Basualdo' },
    9: { name: 'Palermo' },
    10: {
      name: 'Riquelme',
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
    11: { name: 'Barros Schelotto' },
  },
};
