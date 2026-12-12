/** @typedef {'idle'|'run'|'dribble'|'pass'|'shoot'|'receive'|'tackle'|'block'|'save'|'celebrate'} Motion */
/** @typedef {{src:string, frames:number}} Strip */
/** @typedef {{name?:string, concept?:{name:string,src:string}, captain?:boolean, river97?:'short'|'long', menu?:{avatar:string,portrait:string}, portrait?:'luna'|'rivera'|{src:string,turn?:string}, strideMetres?:number, animations?:Partial<Record<Motion,Strip>>}} Profile */

// Team code, then shirt number. Omitted actions use the joint-based renderer.
/** @type {Record<string,Record<number,Profile>>} */
export const roster = {
  RIV: {
    7: {
      name: 'Salas',
      river97: 'short',
      strideMetres: 3.3,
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
      concept: { name: 'Enzo Francescoli', src: '/players/river/francescoli/portrait.png' },
      captain: true,
      river97: 'long',
      strideMetres: 3.55,
      portrait: {
        src: '/players/river/francescoli/head.png',
        turn: '/players/river/francescoli/turn.png',
      },
      menu: {
        avatar: '/players/river/francescoli/avatar.png',
        portrait: '/players/river/francescoli/menu.png',
      },
    },
    10: { portrait: 'luna' },
  },
  BAY: { 17: { portrait: 'rivera' } },
  VIO: {
    1: { portrait: 'luna' },
    10: { portrait: 'rivera', strideMetres: 3.3 },
  },
};
