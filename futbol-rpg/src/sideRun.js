import Phaser from 'phaser';
import { topSpeed } from './scroll.js';

/** @typedef {NonNullable<import('./appearances.js').Appearance['sideRun']>} SideRun */

// test-animations draws this shot at the strip's own size in an 800 × 600 view. The live
// view scales the runner to its 592 px height; the offsets below are in strip pixels.
const runnerScale = 0.92;
// The boots' row on screen, high enough to clear the scoreboard and map at the bottom.
export const feetY = 535;
// How far behind the centre the runner stands, leaving room for the ball ahead of him.
export const runnerBackX = 60;

/** Where the pushed ball is in the side-on run, in strip pixels from the runner's boots:
 * the leading boot meets it once every two strides, then it rolls ahead and he catches up.
 * Ported from test-animations' conduccion.js.
 * @param {number} drawings Drawings run so far. @param {{frames:number, contact:number}} art */
export function pushedBall(drawings, { frames, contact }) {
  const period = 2 * frames;
  const phase = ((((drawings - contact) % period) + period) % period) / period;
  const reach = phase < 0.34 ? 1 - (1 - phase / 0.34) ** 2 : 1 - ((phase - 0.34) / 0.66) ** 1.3;
  return {
    ahead: 118 + 245 * reach,
    // test-animations rests the ball a few pixels below the boots, nearer the camera.
    ground: 4 + 47 * reach,
    radius: 46 + 19 * reach,
    bounce: phase < 0.3 ? 11 * Math.sin((Math.PI * phase) / 0.3) : 0,
    // Two turns per touch, quickening off the boot.
    turns: 2 * phase + 0.12 * Math.sin(2 * Math.PI * phase),
  };
}

/** The side-on tracking shot for a runner with a `sideRun` strip, ported from
 * test-animations' "Conducción en estadio" over the game's own stadium, held still: grass
 * blades streaming past, two shadows and a separate ball he pushes ahead every second stride. Everything follows
 * the metres run, so the shot freezes when he stops and behind the command menu.
 * @param {import('phaser').Scene} scene */
export function createSideRun(scene) {
  const { width } = scene.scale;
  /** @type {Set<string>} */
  const keys = new Set();
  const grass = scene.add.graphics();
  const runnerShadow = scene.add.ellipse(0, 0, 148, 22, 0x172917, 0.29);
  const ballShadow = scene.add.ellipse(0, 0, 70, 18, 0x172917, 0.25);
  const runner = scene.add.sprite(0, 0, '__DEFAULT');
  const ball = scene.add.sprite(0, 0, '__DEFAULT');
  const parts = [grass, runnerShadow, ballShadow, runner, ball];
  for (const part of parts) part.setVisible(false);

  // Seeded as in test-animations, so the blades keep one layout between visits.
  const random = new Phaser.Math.RandomDataGenerator(['cancha']);
  const blades = Array.from({ length: 100 }, () => ({
    x: random.between(0, 900),
    phase: random.frac(),
    length: random.between(7, 30),
    color: random.pick([0x245724, 0x4a7628, 0xe2ef82]),
  }));

  scene.events.once('shutdown', () => {
    for (const key of keys) scene.textures.remove(key);
    keys.clear();
  });

  /** Add a loaded image as a texture once, keyed by its URL.
   * @param {HTMLImageElement} image @param {number} [frameWidth] @param {number} [frameHeight] */
  function texture(image, frameWidth, frameHeight) {
    const key = image.src;
    if (!scene.textures.exists(key)) {
      if (frameWidth && frameHeight)
        scene.textures.addSpriteSheet(key, image, { frameWidth, frameHeight });
      else scene.textures.addImage(key, image);
      keys.add(key);
    }
    return key;
  }

  /** Blades leave the horizon and cross the foreground faster than the grass by the stands.
   * @param {number} drawings @param {number} heading 1 to the right of the screen, -1 to the left. */
  function drawGrass(drawings, heading) {
    grass.clear();
    for (const blade of blades) {
      const phase = (blade.phase + drawings / 14) % 1;
      const depth = phase * phase;
      const y = feetY + runnerScale * (-68 + depth * 129);
      // test-animations' 900 px band, stretched across the wider live view.
      const x = width / 2 + heading * 1.6 * (((blade.x + 900 - depth * 565) % 900) - 450);
      const length = blade.length * (0.18 + depth);
      grass.fillStyle(blade.color, 0.1 + 0.46 * phase);
      grass.fillTriangle(x, y, x + heading * length, y - length * 0.23, x, y + 2.8 * phase);
    }
  }

  /** He runs toward the right of the screen, or the left if his strip faces left, whichever
   * way he moves on the map.
   * @param {SideRun} art @param {boolean} withBall @param {number} metres Run so far. */
  function show(art, withBall, metres) {
    // One drawing per 0.8 m: the strip's 10 drawings a second at the 8 m/s top speed.
    const drawings = (metres * art.fps) / topSpeed;
    const heading = art.facesLeft ? -1 : 1;
    const cellWidth = art.src.naturalWidth / art.frames;
    const cellHeight = art.src.naturalHeight;
    runner
      .setTexture(texture(art.src, cellWidth, cellHeight), Math.floor(drawings) % art.frames)
      .setOrigin(0.5, art.sole / cellHeight)
      .setScale(runnerScale)
      .setPosition(width / 2 - heading * runnerBackX, feetY);
    drawGrass(drawings, heading);
    const support = Math.cos((2 * Math.PI * (drawings - 1)) / 3);
    runnerShadow
      .setPosition(runner.x - heading * 9 * runnerScale, feetY)
      .setScale(runnerScale * (1.06 + 0.12 * support), runnerScale * 0.85);
    for (const part of [grass, runnerShadow, runner]) part.setVisible(true);
    ball.setVisible(withBall);
    ballShadow.setVisible(withBall);
    if (!withBall) return;

    const pushed = pushedBall(drawings, art);
    const radius = runnerScale * pushed.radius;
    const x = runner.x + heading * runnerScale * pushed.ahead;
    const ground = feetY + runnerScale * pushed.ground;
    const bounce = runnerScale * pushed.bounce;
    const turns = pushed.turns;
    ball
      .setTexture(
        texture(art.ball, art.ballSize, art.ballSize),
        Math.floor(turns * art.ballCells) % art.ballCells,
      )
      .setPosition(x, ground - radius - bounce)
      .setScale(radius / 70);
    ballShadow
      .setPosition(x, ground - 3)
      .setScale(radius / 45)
      .setAlpha(1 - bounce / (20 * runnerScale));
  }

  function hide() {
    for (const part of parts) part.setVisible(false);
  }

  return { show, hide };
}
