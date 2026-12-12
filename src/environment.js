import { advance } from './scroll.js';
import { drawStadium } from './stadium.js';

const grassTop = 410;
const texelsPerMetre = 32;
const tileHeight = 8 * texelsPerMetre;

/** @param {() => number} random */
function grassTexture(random) {
  const tile = document.createElement('canvas');
  tile.width = 2560;
  tile.height = tileHeight;
  const ctx = tile.getContext('2d');
  if (!ctx) throw new Error('Missing grass canvas context');
  ctx.fillStyle = '#599c37';
  ctx.fillRect(0, 0, tile.width, tileHeight);
  ctx.fillStyle = '#70ae40';
  ctx.fillRect(0, 0, tile.width, tileHeight / 2);
  for (let i = 0; i < 42000; i++) {
    ctx.fillStyle = random() < 0.5 ? '#204c372e' : '#fbef762d';
    ctx.fillRect(random() * tile.width, random() * tileHeight, 1 + random() * 3, 1);
  }

  return tile;
}

/** @param {HTMLCanvasElement} tile @param {CanvasRenderingContext2D} ctx */
function grassRenderer(tile, ctx) {
  const { width, height } = ctx.canvas;
  // Inverse depth projects each screen row onto the pitch. Cache the camera geometry.
  const rows = Array.from({ length: height }, (_, y) => {
    const depth = 800 / (y + 20);
    const span = depth * 2 * texelsPerMetre;
    return { left: (tile.width - span) / 2, span, offset: depth * texelsPerMetre };
  });
  const light = ctx.createLinearGradient(0, 0, 0, height);
  light.addColorStop(0, '#edff9ca6');
  light.addColorStop(0.28, '#f0fa840a');
  light.addColorStop(1, '#04482559');

  const sidelines = new Path2D();
  for (const side of [-1, 1]) {
    const centre = width / 2;
    sidelines.moveTo(centre + side * 146, 0);
    sidelines.lineTo(centre + side * 148, 0);
    sidelines.lineTo(centre + side * 716, 72);
    sidelines.lineTo(centre + side * 690, 72);
    sidelines.closePath();
  }

  /** @param {number} metres */
  return (metres) => {
    const travel = (metres * texelsPerMetre) % tileHeight;
    for (let y = 0; y < height; y++) {
      const { left, span, offset } = rows[y];
      const row = Math.floor((offset + tileHeight - travel) % tileHeight);
      ctx.drawImage(tile, left, row, span, 1, 0, y, width, 1);
    }
    ctx.fillStyle = '#fffadad9';
    ctx.fill(sidelines);
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, width, height);
  };
}

/** @param {import('phaser').Scene} scene */
function skyRenderer(scene) {
  const { width, height } = scene.scale;
  const sky = scene.textures.createCanvas('sky', width, grassTop);
  if (!sky) throw new Error('Could not create sky texture');
  /** @param {string} key */
  function image(key) {
    const source = scene.textures.get(key).getSourceImage();
    if (!(source instanceof HTMLImageElement)) throw new Error(`Missing image: ${key}`);
    return source;
  }
  const background = image('background');
  const cloud = image('cloud');
  scene.add.image(0, 0, 'sky').setOrigin(0);
  const clouds = [
    { x: 460, y: 315, size: 490 },
    { x: 1000, y: 290, size: 390 },
    { x: 250, y: 207, size: 738 },
    { x: 1000, y: 194, size: 770 },
  ];

  // Recompose only when a cloud crosses a pixel. The largest half-width fits
  // inside the offscreen margin on both ends of the wrap.
  const ctx = sky.context;
  let lastNear = -1;
  let lastFar = -1;
  /** @param {number} distance */
  function drawSky(distance) {
    const near = Math.round(distance * 1.1);
    const far = Math.round(distance * 0.3);
    if (lastNear === near && lastFar === far) return;
    lastNear = near;
    lastFar = far;
    ctx.drawImage(background, 0, 0, width, height);
    for (const [i, layer] of clouds.entries()) {
      const { x, y, size } = layer;
      const offset = i < 2 ? far : near;
      ctx.save();
      ctx.translate(((x + 400 + offset) % (width + 800)) - 400, y);
      if (i % 2) ctx.scale(-1, 1);
      ctx.globalAlpha = i < 2 ? 0.76 : 1;
      ctx.drawImage(cloud, -size / 2, -size / 4, size, size / 2);
      ctx.restore();
    }
  }
  return drawSky;
}

/** @param {import('phaser').Scene} scene @param {HTMLButtonElement} control */
export function createEnvironment(scene, control) {
  const { width, height } = scene.scale;
  const drawSky = skyRenderer(scene);
  drawSky(0);
  const stands = scene.textures.createCanvas('stands', 1440, grassTop);
  const grass = scene.textures.createCanvas('grass', width, height - grassTop);
  if (!stands || !grass) throw new Error('Could not create stadium textures');
  drawStadium(stands.context, Math.random);
  const stadium = scene.add.image(width / 2, grassTop, 'stands').setOrigin(0.5, 1);
  const drawGrass = grassRenderer(grassTexture(Math.random), grass.context);
  drawGrass(0);
  scene.add.image(0, grassTop, 'grass').setOrigin(0);

  let speed = 0;
  let metres = 0;
  let running = false;
  control.textContent = 'Run';
  control.hidden = false;
  control.onclick = () => {
    running = !running;
    control.textContent = running ? 'Stop' : 'Run';
  };
  scene.events.once('shutdown', () => {
    scene.events.off('update', scroll);
    control.onclick = null;
    control.hidden = true;
    scene.textures.remove('sky');
    scene.textures.remove('stands');
    scene.textures.remove('grass');
  });

  /** @param {number} _time @param {number} deltaMs */
  function scroll(_time, deltaMs) {
    if (!running && speed === 0) return;
    const step = advance(speed, running, deltaMs / 1000);
    speed = step.speed;
    metres += step.metres;
    drawGrass(metres);
    stadium.setScale(0.92 + 0.08 * Math.exp(-metres / 50));
    drawSky(metres);
  }
  scene.events.on('update', scroll);
}
