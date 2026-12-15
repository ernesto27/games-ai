import { preview } from './match.js';

const bay = {
  player: preview.player,
  team: preview.home.name,
  formation: preview.home.formation,
  shirt: '#fff4da',
  sash: '#12637a',
  shorts: '#12637a',
  shadow: '#103e56',
  fold: '#c3c8bd',
  band: false,
  river: false,
  strideMetres: 3.6,
};

const river = {
  player: { ...preview.player, name: 'Luna', number: 10 },
  team: 'RIV',
  // River lines up two banks of four behind Salas and Francescoli.
  formation: /** @type {import('./formations.js').Formation} */ ('4-4-2'),
  shirt: '#fffdf8',
  sash: '#e41b38',
  shorts: '#292934',
  shadow: '#10101c',
  fold: '#b7b6c4',
  band: false,
  river: true,
  strideMetres: 3.15,
};

/** @param {string} search */
export function selectKit(search) {
  return new URLSearchParams(search).get('kit') === 'river' ? river : bay;
}
