import { roster } from './roster.js';

/** @typedef {import('./roster.js').Motion} Motion */
/** @typedef {ReturnType<typeof import('./kits.js').selectKit>} Kit */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {{image:HTMLImageElement, frames:number, frameStarts?:number[]}} AnimationStrip */
/** @typedef {Omit<Kit,'player'> & {runner?:import('./roster.js').RunnerSheets<HTMLImageElement>,player:{number:number,name:string},captain:boolean,river97?:import('./roster.js').Profile['river97'],portrait:'luna'|'rivera'|{front:HTMLImageElement,turn?:HTMLImageElement}, animations:Partial<Record<Motion,AnimationStrip>>}} Appearance */

/** @param {Kit} kit @param {Match} match @param {Match['players'][number]} player */
export function appearance(kit, match, player) {
  const home = player.team === 'home';
  const team = home ? match.home.name : match.away.name;
  const profile = roster[team]?.[player.number];
  const keeper = player.role === 'keeper';
  const uniform = home
    ? kit
    : {
        // Boca Juniors 2000: royal blue with a gold chest band. The keeper keeps a sash.
        river: false,
        band: !keeper,
        shirt: keeper ? '#ffb428' : '#1f3c9f',
        sash: keeper ? '#153047' : '#f7c21b',
        fold: keeper ? '#c3c8bd' : '#162d80',
        shorts: '#17307f',
        shadow: '#0b1645',
        strideMetres: 3.6,
      };
  return {
    ...uniform,
    ...(profile?.river97 === 'keeper'
      ? { shirt: '#972982', fold: '#591349', shorts: '#842273', shadow: '#430e40' }
      : {}),
    team,
    runner: profile?.runner,
    player: { number: player.number, name: player.name },
    river97: profile?.river97,
    captain: profile?.captain ?? false,
    portrait: profile?.portrait ?? (uniform.river ? 'luna' : 'rivera'),
    strideMetres: profile?.strideMetres ?? uniform.strideMetres,
    animations: profile?.animations ?? {},
  };
}

/** Decode once per URL and keep browser objects outside the match.
 * @param {ReturnType<typeof appearance>[]} designs @returns {Promise<Appearance[]>} */
export async function loadAppearances(designs) {
  /** @type {Map<string,Promise<HTMLImageElement>>} */
  const cache = new Map();
  /** @param {string} src */
  function image(src) {
    const existing = cache.get(src);
    if (existing) return existing;
    const img = new Image();
    img.src = src;
    const decoded = img.decode().then(
      () => img,
      () => {
        throw new Error('Could not load ' + src);
      },
    );
    cache.set(src, decoded);
    return decoded;
  }
  return Promise.all(
    designs.map(async (design) => {
      if (!(design.strideMetres > 0 && Number.isFinite(design.strideMetres)))
        throw new Error('Invalid stride for ' + design.team + ' #' + design.player.number);
      /** @type {Appearance['animations']} */
      const animations = {};
      const motions = /** @type {Motion[]} */ (Object.keys(design.animations));
      await Promise.all(
        motions.map(async (motion) => {
          const strip = design.animations[motion];
          if (!strip) return;
          const { src, frames, frameStarts } = strip;
          const img = await image(src);
          if (!Number.isInteger(frames) || frames < 1 || img.naturalWidth % frames !== 0)
            throw new Error('Invalid frame count for ' + src);
          if (
            frameStarts &&
            (frameStarts.length !== frames ||
              frameStarts[0] !== 0 ||
              frameStarts.some(
                (start, i) =>
                  !Number.isFinite(start) || start >= 1 || (i > 0 && start <= frameStarts[i - 1]),
              ))
          )
            throw new Error('Invalid frame timing for ' + src);
          animations[motion] = { image: img, frames, frameStarts };
        }),
      );
      const portrait =
        typeof design.portrait === 'string'
          ? design.portrait
          : {
              front: await image(design.portrait.src),
              turn: design.portrait.turn ? await image(design.portrait.turn) : undefined,
            };
      let runner;
      if (design.runner) {
        const [front, side, frontSteps, sideSteps] = await Promise.all([
          image(design.runner.front),
          image(design.runner.side),
          image(design.runner.frontSteps),
          image(design.runner.sideSteps),
        ]);
        runner = { front, side, frontSteps, sideSteps };
        for (const atlas of Object.values(runner)) {
          if (atlas.naturalWidth !== 1536 || atlas.naturalHeight !== 1024)
            throw new Error('Expected a 1536 × 1024 runner sheet for ' + atlas.src);
        }
      }
      return { ...design, portrait, animations, runner };
    }),
  );
}
