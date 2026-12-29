import { roster } from './roster.js';

// Leg cadence for drawn running sheets: lower is slower. Only the animation changes;
// map speed and match timing are untouched. At 1.05 a 4.2 m sheet loops every 4 m, so at
// the 8 m/s top speed a stride takes half a second, the pace of an anime sprint.
export const runCadence = 1.05;

/** @typedef {import('./roster.js').Motion} Motion */
/** @typedef {ReturnType<typeof import('./kits.js').selectKit>} Kit */
/** @typedef {ReturnType<typeof import('./simulation.js').createMatch>} Match */
/** @typedef {Omit<import('./roster.js').Strip,'src'> & {image:HTMLImageElement}} AnimationStrip */
/** @typedef {Omit<Kit,'player'|'formation'> & {runner?:import('./roster.js').RunnerSheets<HTMLImageElement>,body:import('./roster.js').Body,player:{number:number,name:string},captain:boolean,river97?:import('./roster.js').Profile['river97'],portrait:'luna'|'rivera'|{front:HTMLImageElement,turn?:HTMLImageElement}, animations:Partial<Record<Motion,AnimationStrip>>, possessionArt?:HTMLImageElement, runAnimation?:import('./roster.js').RunAnimation<HTMLImageElement>, shotAnimation?:import('./roster.js').ShotAnimation<HTMLImageElement>, receiveAnimation?:import('./roster.js').ReceiveAnimation<HTMLImageElement>, slideAnimation?:import('./roster.js').SlideAnimation<HTMLImageElement>, beatAnimation?:import('./roster.js').BeatAnimation<HTMLImageElement>, sideRun?:import('./roster.js').SideRun<HTMLImageElement>, stadiumPass?:import('./roster.js').StadiumPass<HTMLImageElement>, stadiumShot?:import('./roster.js').StadiumShot<HTMLImageElement>, interceptAnimation?:import('./roster.js').InterceptAnimation<HTMLImageElement>, headerAnimation?:import('./roster.js').HeaderAnimation<HTMLImageElement>, celebration?:import('./roster.js').Celebration<HTMLImageElement>, readyAnimation?:import('./roster.js').ReadyAnimation<HTMLImageElement>, penaltyAnimation?:import('./roster.js').PenaltyAnimation<HTMLImageElement>, punchAnimation?:import('./roster.js').PunchAnimation<HTMLImageElement>, catchAnimation?:import('./roster.js').CatchAnimation<HTMLImageElement>, goalKickAnimation?:import('./roster.js').GoalKickAnimation<HTMLImageElement>, concededAnimation?:import('./roster.js').ConcededAnimation<HTMLImageElement>, cornerAnimation?:import('./roster.js').CornerAnimation<HTMLImageElement>, areaPassAnimation?:import('./roster.js').AreaPassAnimation<HTMLImageElement>, trapAnimation?:import('./roster.js').TrapAnimation<HTMLImageElement>, driveDetails?:HTMLImageElement}} Appearance */

/** @param {Kit} kit @param {Match} match @param {Match['players'][number]} player */
export function appearance(kit, match, player) {
  const home = player.team === 'home';
  const team = home ? match.home.name : match.away.name;
  const profile = roster[team]?.[player.number];
  const keeper = player.role === 'keeper';
  const sharedSprites =
    team === 'BOC' ? roster.BOC?.[10] : team === 'RIV' ? roster.RIV?.[10] : undefined;
  const motionProfile = keeper ? profile : (sharedSprites ?? profile);
  // A player's own stadium scenes replace the ones his team shares: Francescoli's for River,
  // Riquelme's for Boca.
  const sharedScenes = team === 'RIV' && !keeper ? roster.RIV?.[9] : motionProfile;
  const scenes = { ...sharedScenes, ...profile };
  // Keepers only exist as drawings. One without his own borrows Burgos's.
  const keeperArt = keeper ? (profile?.goalKickAnimation ? profile : roster.RIV?.[1]) : undefined;
  const uniform = home
    ? kit
    : {
        // Boca Juniors 2000: royal blue with a gold chest band.
        river: false,
        band: true,
        shirt: '#1f3c9f',
        sash: '#f7c21b',
        fold: '#162d80',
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
    receiveAnimation: motionProfile?.receiveAnimation,
    slideAnimation: scenes.slideAnimation,
    beatAnimation: scenes.beatAnimation,
    sideRun: scenes.sideRun,
    stadiumPass: scenes.stadiumPass,
    stadiumShot: scenes.stadiumShot,
    interceptAnimation: scenes.interceptAnimation,
    headerAnimation: scenes.headerAnimation,
    celebration: scenes.celebration,
    cornerAnimation: scenes.cornerAnimation,
    areaPassAnimation: scenes.areaPassAnimation,
    trapAnimation: scenes.trapAnimation,
    // Only his: team-mates never share it.
    driveDetails: profile?.driveDetails,
    readyAnimation: keeperArt?.readyAnimation,
    penaltyAnimation: keeperArt?.penaltyAnimation,
    punchAnimation: keeperArt?.punchAnimation,
    catchAnimation: keeperArt?.catchAnimation,
    goalKickAnimation: keeperArt?.goalKickAnimation,
    concededAnimation: keeperArt?.concededAnimation,
  };
}

/** What a match needs of a design. The stadium scenes replace every older drawing of a player who
 * has them all; only his character sheet still shows those, so the match does not download them.
 * @param {ReturnType<typeof appearance>} design @returns {ReturnType<typeof appearance>} */
export function matchArtwork(design) {
  const scenes = [
    design.sideRun,
    design.stadiumPass,
    design.stadiumShot,
    design.beatAnimation,
    design.slideAnimation,
    design.interceptAnimation,
    design.headerAnimation,
    design.cornerAnimation,
    design.areaPassAnimation,
    design.celebration,
  ];
  if (!scenes.every(Boolean)) return design;
  return { ...design, animations: {}, runner: undefined, portrait: 'rivera' };
}

/** Every image file named anywhere in a design.
 * @param {unknown} value @param {Set<string>} [files] */
function artworkFiles(value, files = new Set()) {
  if (typeof value === 'string') {
    if (/^\/.+\.(webp|png)$/.test(value)) files.add(value);
  } else if (value && typeof value === 'object') {
    for (const entry of Object.values(value)) artworkFiles(entry, files);
  }
  return files;
}

/** Load once per URL and keep browser objects outside the match.
 * @param {ReturnType<typeof appearance>[]} designs
 * @param {(progress:number) => void} [onProgress] Share of the files loaded so far, from 0 to 1.
 * @returns {Promise<Appearance[]>} */
export async function loadAppearances(designs, onProgress) {
  /** @type {Map<string,Promise<HTMLImageElement>>} */
  const cache = new Map();
  /** @param {string} src */
  function image(src) {
    const existing = cache.get(src);
    if (existing) return existing;
    const img = new Image();
    const loaded = new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('No se pudo cargar ' + src));
    });
    // Artwork paths start at the site's root; the dot keeps them inside the published folder.
    img.src = '.' + src;
    // decode() only warms the pixels up. Chrome refuses it once its decode cache is full
    // (about 256 MB across every image), even for a valid file, so a refusal is not fatal.
    const decoded = loaded.then(() => img.decode().catch(() => {})).then(() => img);
    cache.set(src, decoded);
    return decoded;
  }
  for (const { strideMetres, team, player } of designs) {
    if (!(strideMetres > 0 && Number.isFinite(strideMetres)))
      throw new Error('Invalid stride for ' + team + ' #' + player.number);
  }
  // Ask for every file at once: it is quicker than one drawing after another, and the total is
  // known from the start.
  const files = artworkFiles(designs);
  let done = 0;
  await Promise.all(
    Array.from(files, async (src) => {
      await image(src);
      onProgress?.(++done / files.size);
    }),
  );
  return Promise.all(
    designs.map(async (design) => {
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
      let receiveAnimation;
      if (design.receiveAnimation) {
        const { frames, frameStarts, contact } = design.receiveAnimation;
        const receive = await image(design.receiveAnimation.src);
        if (
          receive.naturalWidth % frames !== 0 ||
          frameStarts.length !== frames ||
          frameStarts[0] !== 0 ||
          !(contact > 0 && contact < frames)
        )
          throw new Error('Invalid receive animation strip ' + receive.src);
        receiveAnimation = { ...design.receiveAnimation, src: receive };
      }
      let slideAnimation;
      if (design.slideAnimation) {
        const [slide, stadium] = await Promise.all([
          image(design.slideAnimation.src),
          image(design.slideAnimation.stadium),
        ]);
        // stadiumSlide.js cuts its drawings from this exact 1728 × 1860 layout.
        if (slide.naturalWidth !== 1728 || slide.naturalHeight !== 1860)
          throw new Error('Invalid slide sheet ' + slide.src);
        slideAnimation = { ...design.slideAnimation, src: slide, stadium };
      }
      let beatAnimation;
      if (design.beatAnimation) {
        const { frames, ball } = design.beatAnimation;
        const beat = await image(design.beatAnimation.src);
        if (beat.naturalWidth % frames !== 0 || ball.length !== frames)
          throw new Error('Invalid beat animation strip ' + beat.src);
        beatAnimation = { ...design.beatAnimation, src: beat };
      }
      let sideRun;
      if (design.sideRun) {
        const { frames, ballSize, ballCells } = design.sideRun;
        const [strip, ball] = await Promise.all([
          image(design.sideRun.src),
          image(design.sideRun.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        if (strip.naturalWidth % frames !== 0 || ballCells < 1 || ballCells > ballGrid)
          throw new Error('Invalid side run sheets ' + strip.src);
        sideRun = { ...design.sideRun, src: strip, ball };
      }
      let stadiumPass;
      if (design.stadiumPass) {
        const { frames, ballSize, ballCells } = design.stadiumPass;
        const [kick, ball] = await Promise.all([
          image(design.stadiumPass.src),
          image(design.stadiumPass.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        // The kick choreography places square cells, one per drawing.
        if (
          kick.naturalWidth !== frames * kick.naturalHeight ||
          ballCells < 1 ||
          ballCells > ballGrid
        )
          throw new Error('Invalid stadium pass sheets ' + kick.src);
        stadiumPass = { ...design.stadiumPass, src: kick, ball };
      }
      let celebration;
      if (design.celebration) {
        const [sheet, stadium] = await Promise.all([
          image(design.celebration.src),
          image(design.celebration.stadium),
        ]);
        // stadiumCelebration.js cuts its drawings from this exact 1536 × 1024 layout.
        if (sheet.naturalWidth !== 1536 || sheet.naturalHeight !== 1024)
          throw new Error('Invalid celebration sheet ' + sheet.src);
        celebration = { ...design.celebration, src: sheet, stadium };
      }
      let readyAnimation;
      if (design.readyAnimation) {
        const [sheet, stadium] = await Promise.all([
          image(design.readyAnimation.src),
          image(design.readyAnimation.stadium),
        ]);
        // stadiumReady.js cuts its two 1120 × 896 drawings from this exact layout.
        if (sheet.naturalWidth !== 2240 || sheet.naturalHeight !== 896)
          throw new Error('Invalid ready sheet ' + sheet.src);
        readyAnimation = { src: sheet, stadium };
      }
      let penaltyAnimation;
      if (design.penaltyAnimation) {
        const { dives } = design.penaltyAnimation;
        const [drawing, stadium, ball, Left, Center, Right] = await Promise.all([
          image(design.penaltyAnimation.src),
          image(design.penaltyAnimation.stadium),
          image(design.penaltyAnimation.ball),
          image(dives.Left),
          dives.Center ? image(dives.Center) : undefined,
          image(dives.Right),
        ]);
        penaltyAnimation = {
          ...design.penaltyAnimation,
          src: drawing,
          stadium,
          ball,
          dives: { Left, Center, Right },
        };
      }
      let punchAnimation;
      if (design.punchAnimation) {
        const { frames, ballSize, ballCells } = design.punchAnimation;
        const [strip, stadium, ball] = await Promise.all([
          image(design.punchAnimation.src),
          image(design.punchAnimation.stadium),
          image(design.punchAnimation.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        // The choreography places square cells, one per drawing.
        if (
          strip.naturalWidth !== frames * strip.naturalHeight ||
          ballCells < 1 ||
          ballCells > ballGrid
        )
          throw new Error('Invalid punch sheets ' + strip.src);
        punchAnimation = { ...design.punchAnimation, src: strip, stadium, ball };
      }
      let catchAnimation;
      if (design.catchAnimation) {
        const { frames, ballSize, ballCells } = design.catchAnimation;
        const [strip, stadium, ball] = await Promise.all([
          image(design.catchAnimation.src),
          image(design.catchAnimation.stadium),
          image(design.catchAnimation.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        // The choreography places square cells, one per drawing.
        if (
          strip.naturalWidth !== frames * strip.naturalHeight ||
          ballCells < 1 ||
          ballCells > ballGrid
        )
          throw new Error('Invalid catch sheets ' + strip.src);
        catchAnimation = { ...design.catchAnimation, src: strip, stadium, ball };
      }
      let goalKickAnimation;
      if (design.goalKickAnimation) {
        const { ballSize, ballCells } = design.goalKickAnimation;
        const [sheet, stadium, ball] = await Promise.all([
          image(design.goalKickAnimation.src),
          image(design.goalKickAnimation.stadium),
          image(design.goalKickAnimation.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        // stadiumGoalKick.js cuts its drawings from this exact 1254 × 1268 layout.
        if (
          sheet.naturalWidth !== 1254 ||
          sheet.naturalHeight !== 1268 ||
          ballCells < 1 ||
          ballCells > ballGrid
        )
          throw new Error('Invalid goal kick sheets ' + sheet.src);
        goalKickAnimation = { ...design.goalKickAnimation, src: sheet, stadium, ball };
      }
      let concededAnimation;
      if (design.concededAnimation) {
        const { ballSize, ballCells } = design.concededAnimation;
        const [drawing, stadium, ball] = await Promise.all([
          image(design.concededAnimation.src),
          image(design.concededAnimation.stadium),
          image(design.concededAnimation.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        if (
          drawing.naturalWidth !== 2 * drawing.naturalHeight ||
          ballCells < 1 ||
          ballCells > ballGrid
        )
          throw new Error('Invalid conceded goal sheets ' + drawing.src);
        concededAnimation = { ...design.concededAnimation, src: drawing, stadium, ball };
      }
      let cornerAnimation;
      if (design.cornerAnimation) {
        const { frames, bootX, ballSize, ballCells } = design.cornerAnimation;
        const [strip, stadium, ball] = await Promise.all([
          image(design.cornerAnimation.src),
          image(design.cornerAnimation.stadium),
          image(design.cornerAnimation.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        // The choreography places square cells, one per drawing.
        if (
          strip.naturalWidth !== frames * strip.naturalHeight ||
          bootX.length !== frames ||
          ballCells < 1 ||
          ballCells > ballGrid
        )
          throw new Error('Invalid corner sheets ' + strip.src);
        cornerAnimation = { ...design.cornerAnimation, src: strip, stadium, ball };
      }
      let areaPassAnimation;
      if (design.areaPassAnimation) {
        const [drawing, stadium, ball] = await Promise.all([
          image(design.areaPassAnimation.src),
          image(design.areaPassAnimation.stadium),
          image(design.areaPassAnimation.ball),
        ]);
        areaPassAnimation = { ...design.areaPassAnimation, src: drawing, stadium, ball };
      }
      let trapAnimation;
      if (design.trapAnimation) {
        const [sheet, ball] = await Promise.all([
          image(design.trapAnimation.src),
          image(design.trapAnimation.ball),
        ]);
        // stadiumTrap.js cuts its drawings from this exact layout.
        if (sheet.naturalWidth !== 1260 || sheet.naturalHeight !== 1344)
          throw new Error('Invalid trap sheet ' + sheet.src);
        trapAnimation = { ...design.trapAnimation, src: sheet, ball };
      }
      let interceptAnimation;
      if (design.interceptAnimation) {
        const { frames, ballSize, ballCells } = design.interceptAnimation;
        const [strip, stadium, ball] = await Promise.all([
          image(design.interceptAnimation.src),
          image(design.interceptAnimation.stadium),
          image(design.interceptAnimation.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        // The choreography places square cells, one per drawing.
        if (
          strip.naturalWidth !== frames * strip.naturalHeight ||
          ballCells < 1 ||
          ballCells > ballGrid
        )
          throw new Error('Invalid interception sheets ' + strip.src);
        interceptAnimation = { ...design.interceptAnimation, src: strip, stadium, ball };
      }
      let headerAnimation;
      if (design.headerAnimation) {
        const { ballSize, ballCells } = design.headerAnimation;
        const [grid, stadium, ball] = await Promise.all([
          image(design.headerAnimation.src),
          image(design.headerAnimation.stadium),
          image(design.headerAnimation.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        // stadiumHeader.js cuts its drawings from this exact 2 × 2 layout of 656 × 632 cells.
        if (
          grid.naturalWidth !== 1312 ||
          grid.naturalHeight !== 1264 ||
          ballCells < 1 ||
          ballCells > ballGrid
        )
          throw new Error('Invalid header sheets ' + grid.src);
        headerAnimation = { ...design.headerAnimation, src: grid, stadium, ball };
      }
      let stadiumShot;
      if (design.stadiumShot) {
        const { frames, ballSize, ballCells } = design.stadiumShot;
        const [volley, stadium, ball] = await Promise.all([
          image(design.stadiumShot.src),
          image(design.stadiumShot.stadium),
          image(design.stadiumShot.ball),
        ]);
        const ballGrid =
          Math.floor(ball.naturalWidth / ballSize) * Math.floor(ball.naturalHeight / ballSize);
        // The volley choreography places square cells, one per drawing.
        if (
          volley.naturalWidth !== frames * volley.naturalHeight ||
          ballCells < 1 ||
          ballCells > ballGrid
        )
          throw new Error('Invalid stadium shot sheets ' + volley.src);
        stadiumShot = { ...design.stadiumShot, src: volley, stadium, ball };
      }
      const driveDetails = design.driveDetails ? await image(design.driveDetails) : undefined;
      // driveShot.js cuts its two drawings from this exact layout.
      if (
        driveDetails &&
        (driveDetails.naturalWidth !== 1024 || driveDetails.naturalHeight !== 1024)
      )
        throw new Error('Invalid drive shot sheet ' + driveDetails.src);
      return {
        ...design,
        driveDetails,
        portrait,
        animations,
        runner,
        possessionArt,
        runAnimation,
        shotAnimation,
        receiveAnimation,
        slideAnimation,
        beatAnimation,
        sideRun,
        stadiumPass,
        stadiumShot,
        interceptAnimation,
        headerAnimation,
        celebration,
        readyAnimation,
        penaltyAnimation,
        punchAnimation,
        catchAnimation,
        goalKickAnimation,
        concededAnimation,
        cornerAnimation,
        areaPassAnimation,
        trapAnimation,
      };
    }),
  );
}
