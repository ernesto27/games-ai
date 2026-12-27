import { stadiumConcededMs } from './director.js';
import { frontNet } from './stadiumCatch.js';
import { aerialRadius, drawBallCell, fit, screenX } from './stadiumPass.js';

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import('./appearances.js').Appearance} Kit */

// Ported from test-animations' gol.js, in its 800 × 600 frame (see stadiumPass.js): the ball
// flies past the diving keeper, then the shot cuts behind the goal and it bulges the net.
const netCutMs = 580;
// How long after that cut the ball meets the net, and where.
const hitMs = 210;
const hitX = 510;
const hitY = 220;
// test-animations draws him at 0.48. At 0.62 the drawing's cut-off left edge stays outside the
// game's wider frame, which starts at x = -249.
const scale = 0.62;

/** The net close up: every cord bends with its distance to the ball.
 * @param {Context} ctx @param {number} pull 0 at rest, 1 fully stretched.
 * @param {number} heading -1 mirrors it. */
function strikeNet(ctx, pull, heading) {
  ctx.strokeStyle = 'rgba(230,247,255,0.87)';
  ctx.lineWidth = 6 * fit;
  /** @param {(at:number) => [number, number]} cord @param {number} from @param {number} to */
  function draw(cord, from, to) {
    ctx.beginPath();
    for (let at = from; at <= to; at += 20) {
      const [u, v] = cord(at);
      const dx = u - hitX;
      const dy = v - hitY;
      const force = pull * Math.exp(-(dx * dx + dy * dy) / 63000);
      ctx.lineTo(
        screenX(u + force * (100 + dx * 0.42), heading),
        (v + force * (-32 + dy * 0.42)) * fit,
      );
    }
    ctx.stroke();
  }
  for (let u = -230; u <= 1070; u += 130) draw((v) => [u, v], -180, 780);
  for (let v = 45; v <= 645; v += 100) draw((u) => [u, v], -280, 1080);
}

/** The keeper cannot reach the shot and it ends in his net.
 * @param {Context} ctx @param {Kit} kit @param {number} t */
export function drawStadiumConceded(ctx, kit, t) {
  const art = kit.concededAnimation;
  if (!art) return;
  const ms = t * stadiumConcededMs;
  if (ms < netCutMs) {
    const spin = Math.floor(ms / 30) % art.ballCells;
    ctx.drawImage(art.stadium, screenX(400 - 1200), -1020 * fit, 2400 * fit, 1800 * fit);
    frontNet(ctx);
    const u = ms / netCutMs;
    const width = art.src.naturalWidth * scale;
    const height = art.src.naturalHeight * scale;
    const x = screenX(-19 + 320 * u - width / 2);
    ctx.drawImage(art.src, x, (670 - 64 * u - height) * fit, width * fit, height * fit);
    // test-animations' ball starts at x = -130, already inside the game's wider frame.
    const size = ((108 - 40 * u) / aerialRadius) * fit;
    const ballX = screenX(-370 + 1270 * u);
    drawBallCell(ctx, art.ball, art.ballSize, spin, ballX, (310 - 210 * u) * fit, size);
    return;
  }

  drawStruckNet(ctx, art, ms - netCutMs);
}

/** From behind the goal, the ball flies in and bulges the net.
 * @param {Context} ctx
 * @param {Omit<import('./roster.js').ConcededAnimation<HTMLImageElement>,'src'>} art
 * @param {number} ms Since the cut. @param {number} [heading] -1 brings the ball from the right. */
export function drawStruckNet(ctx, art, ms, heading = 1) {
  const spin = Math.floor((ms + netCutMs) / 30) % art.ballCells;
  ctx.drawImage(art.stadium, screenX(400 - 1050), (740 - 787.5) * fit, 2100 * fit, 1575 * fit);
  const since = ms - hitMs;
  const entry = Math.min(0, since) / hitMs;
  const after = Math.max(0, since);
  const pull = 1 - Math.exp(-after / 140) * Math.cos(after / 68);
  const squash = Math.max(0, 1 - Math.abs(since) / 82);
  const wide = 1 + 0.26 * squash;
  const flat = 1 - 0.25 * squash;
  drawBallCell(
    ctx,
    art.ball,
    art.ballSize,
    spin,
    screenX(hitX + 900 * entry + 100 * pull, heading),
    (hitY - 165 * entry - 32 * pull) * fit,
    ((89 + 42 * pull) / aerialRadius) * fit * ((wide + flat) / 2),
    (wide - flat) / (wide + flat),
  );
  // The camera is behind the goal, so the net crosses in front of the ball.
  strikeNet(ctx, pull, heading);
}
