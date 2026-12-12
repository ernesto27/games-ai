/** @typedef {'idle'|'run'|'dribble'|'pass'|'shoot'|'receive'|'tackle'|'block'|'save'|'celebrate'} Motion */
/** @typedef {{src:string, frames:number}} Strip */
/** @typedef {{name?:string, captain?:boolean, menu?:{avatar:string,portrait:string}, portrait?:'luna'|'rivera'|{src:string,turn?:string}, strideMetres?:number, animations?:Partial<Record<Motion,Strip>>}} Profile */

// Team code, then shirt number. Omitted actions use the joint-based renderer.
/** @type {Record<string,Record<number,Profile>>} */
export const roster = {
  RIV: {
    8: { portrait: 'rivera', strideMetres: 3.45 },
    9: {
      name: 'Francescoli',
      captain: true,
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
