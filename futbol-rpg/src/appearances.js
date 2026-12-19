import { roster } from './roster.js';

// Leg cadence for drawn running sheets: lower is slower. Only the animation changes;
// map speed and match timing are untouched. At 1.05 a 4.2 m sheet loops every 4 m, so at
// the 8 m/s top speed a stride takes half a second, the pace of an anime sprint.
export const runCadence = 1.05;

/** @typedef {import('./roster.js').Motion} Motion */
/** @typedef {ReturnType<typeof import('./kits.js').selectKit>} Kit */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {Omit<import('./roster.js').Strip,'src'> & {image:HTMLImageElement}} AnimationStrip */
/** @typedef {Omit<Kit,'player'|'formation'> & {runner?:import('./roster.js').RunnerSheets<HTMLImageElement>,body:import('./roster.js').Body,player:{number:number,name:string},captain:boolean,river97?:import('./roster.js').Profile['river97'],portrait:'luna'|'rivera'|{front:HTMLImageElement,turn?:HTMLImageElement}, animations:Partial<Record<Motion,AnimationStrip>>, possessionArt?:HTMLImageElement, runAnimation?:import('./roster.js').RunAnimation<HTMLImageElement>, shotAnimation?:import('./roster.js').ShotAnimation<HTMLImageElement>}} Appearance */

/** @param {Kit} kit @param {Match} match @param {Match['players'][number]} player */
export function appearance(kit, match, player) {
  const home = player.team === 'home';
  const team = home ? match.home.name : match.away.name;
  const profile = roster[team]?.[player.number];
  const keeper = player.role === 'keeper';
  const sharedSprites =
    team === 'BOC' ? roster.BOC?.[9] : team === 'RIV' ? roster.RIV?.[10] : undefined;
  const motionProfile = keeper ? profile : (sharedSprites ?? profile);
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
  const runner = motionProfile?.runner;
  const strideMetres = runner?.strideMetres ?? motionProfile?.strideMetres ?? uniform.strideMetres;
  const animations = { ...motionProfile?.animations };
  const ownShot = team === 'RIV' && player.number === 9 ? profile?.animations?.shoot : undefined;
  if (ownShot) animations.shoot = ownShot;
  return {
    ...uniform,
    ...(profile?.river97 === 'keeper'
      ? { shirt: '#972982', fold: '#591349', shorts: '#842273', shadow: '#430e40' }
      : {}),
    team,
    runner,
    body: profile?.body ?? { shoulders: 1, torso: 1, muscle: 1 },
    player: { number: player.number, name: player.name },
    river97: profile?.river97,
    captain: profile?.captain ?? false,
    portrait: profile?.portrait ?? (uniform.river ? 'luna' : 'rivera'),
    // Drawn running sheets set their own pace; the joint-based body uses the player's stride.
    strideMetres: runner ? strideMetres / runCadence : strideMetres,
    animations,
    possessionArt: profile?.possessionArt,
    runAnimation: motionProfile?.runAnimation,
    shotAnimation: motionProfile?.shotAnimation,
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
          const { src, frames, frameStarts, view } = strip;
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
          animations[motion] = { image: img, frames, frameStarts, view };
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
        const { front, side, steps, frontCycle, sideCycle } = design.runner;
        const width = steps ? 1536 : 2048;
        const [frontImage, sideImage, stepFront, stepSide] = await Promise.all([
          image(front),
          image(side),
          steps && image(steps.front),
          steps && image(steps.side),
        ]);
        for (const [index, atlas] of [frontImage, sideImage, stepFront, stepSide].entries()) {
          const cycle = index === 0 ? frontCycle : sideCycle;
          const rows = steps ? 2 : Math.ceil((Math.max(7, ...(cycle ?? [])) + 1) / 4);
          const height = 512 * rows;
          if (atlas && (atlas.naturalWidth !== width || atlas.naturalHeight !== height))
            throw new Error(`Expected a ${width} × ${height} runner sheet for ${atlas.src}`);
        }
        runner = {
          front: frontImage,
          frontIdleCell: design.runner.frontIdleCell,
          frontCycle,
          side: sideImage,
          sideCycle,
          steps: stepFront && stepSide ? { front: stepFront, side: stepSide } : undefined,
        };
      }
      const possessionArt = design.possessionArt ? await image(design.possessionArt) : undefined;
      if (
        possessionArt &&
        (possessionArt.naturalWidth !== 2048 || possessionArt.naturalHeight !== 1536)
      ) {
        throw new Error(`Expected a 2048 × 1536 possession sheet for ${possessionArt.src}`);
      }
      let runAnimation;
      if (design.runAnimation) {
        const { frames } = design.runAnimation;
        const [run, carry] = await Promise.all([
          image(design.runAnimation.run),
          image(design.runAnimation.carry),
        ]);
        // Phaser cuts each strip into equal cells, and both strips share the boot line.
        for (const strip of [run, carry]) {
          if (strip.naturalWidth % frames !== 0 || strip.naturalHeight !== run.naturalHeight)
            throw new Error('Invalid run animation strip ' + strip.src);
        }
        runAnimation = { ...design.runAnimation, run, carry };
      }
      let shotAnimation;
      if (design.shotAnimation) {
        const { frames, holdMs } = design.shotAnimation;
        const shot = await image(design.shotAnimation.src);
        if (shot.naturalWidth % frames !== 0 || holdMs.length !== frames)
          throw new Error('Invalid shot animation strip ' + shot.src);
        shotAnimation = { ...design.shotAnimation, src: shot };
      }
      return {
        ...design,
        portrait,
        animations,
        runner,
        possessionArt,
        runAnimation,
        shotAnimation,
      };
    }),
  );
}
