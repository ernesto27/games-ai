import { radius } from './dribble.js';

/** @typedef {{x:number,y:number,z:number}} Vertex */
/** @typedef {CanvasRenderingContext2D} Context */
const tau = 2 * Math.PI;

// The twelve pentagons lie on the vertices of an icosahedron. Cutting each
// edge at one third leaves the short seams between adjacent pentagons.
function panelGeometry() {
  const centres = [
    { x: 0, y: 1, z: 0 },
    { x: 0, y: -1, z: 0 },
  ];
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10;
    centres.push({
      x: (2 * Math.cos(a)) / Math.sqrt(5),
      y: (i % 2 ? 1 : -1) / Math.sqrt(5),
      z: (2 * Math.sin(a)) / Math.sqrt(5),
    });
  }
  /** @param {Vertex} a @param {Vertex} b */
  function corner(a, b) {
    const x = 2 * a.x + b.x,
      y = 2 * a.y + b.y,
      z = 2 * a.z + b.z;
    const length = Math.hypot(x, y, z);
    return { x: x / length, y: y / length, z: z / length };
  }
  return centres.map((a) => {
    const neighbours = centres.filter((b) => a !== b && a.x * b.x + a.y * b.y + a.z * b.z > 0);
    // Sort around the local normal, including at the poles.
    const axis = Math.abs(a.y) > 0.99 ? { x: 1, z: 0 } : { x: a.z, z: -a.x };
    /** @param {Vertex} b */
    function angle(b) {
      return Math.atan2(
        b.x * a.y * axis.z + b.y * (a.z * axis.x - a.x * axis.z) - b.z * a.y * axis.x,
        b.x * axis.x + b.z * axis.z,
      );
    }
    return neighbours
      .sort((b, c) => angle(b) - angle(c))
      .map((b) => ({ start: corner(a, b), end: corner(b, a) }));
  });
}
const panels = panelGeometry();

/** @param {Context} ctx @param {number} roll @param {number} angle */
function pattern(ctx, roll, angle) {
  const cr = Math.cos(roll),
    sr = Math.sin(roll),
    ca = Math.cos(angle),
    sa = Math.sin(angle);
  /** @param {Vertex} point */
  function project({ x, y, z }) {
    const forward = y * sr + z * cr;
    const depth = forward * ca - x * sa;
    const horizontal = x * ca + forward * sa;
    const vertical = z * sr - y * cr;
    // Pin hidden corners to the outline as a panel rolls out of sight.
    const scale = depth < 0 ? 1 / (Math.hypot(horizontal, vertical) || 1) : 1;
    return { x: horizontal * scale, y: vertical * scale, visible: depth >= 0 };
  }
  ctx.fillStyle = '#172039';
  ctx.strokeStyle = '#343348';
  ctx.lineWidth = 0.032;
  for (const panel of panels) {
    const points = panel.map((edge) => project(edge.start));
    if (!points.some((p) => p.visible)) continue;
    ctx.beginPath();
    for (const p of points) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!p.visible) continue;
      const next = project(panel[i].end);
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(next.x, next.y);
    }
    ctx.stroke();
  }
}

/** @param {Context} ctx @param {ReturnType<typeof import('./dribble.js').dribble>} ball
 * @param {number} angle @param {number} x @param {number} ground @param {number} scale */
export function drawBall(ctx, ball, angle, x, ground, scale) {
  // The ball never sinks into the ground: one that drops below it, like a goal falling
  // into the net, rests on the turf. A negative lift would also give the shadow a negative
  // radius, which the canvas rejects by throwing.
  const lift = Math.max(0, ball.lift);
  ctx.save();
  ctx.translate(x, ground);
  const size = radius * scale;
  ctx.fillStyle = `rgba(11,33,41,${0.6 - lift * 0.02})`;
  ctx.beginPath();
  ctx.ellipse(4, 0, size * 0.98, 6 + lift * 0.1, 0, 0, tau);
  ctx.fill();
  ctx.translate(0, -size - lift);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, tau);
  ctx.fillStyle = '#fff8e4';
  ctx.fill();
  ctx.strokeStyle = '#17192b';
  ctx.lineWidth = 0.075;
  ctx.stroke();
  ctx.clip();
  pattern(ctx, ball.roll, angle);
  const shade = ctx.createRadialGradient(-0.31, -0.43, 0.1, -0.31, -0.43, 1.5);
  shade.addColorStop(0, '#ffffff40');
  shade.addColorStop(0.61, '#ffffff00');
  shade.addColorStop(0.62, '#27376835');
  shade.addColorStop(1, '#18284a99');
  ctx.fillStyle = shade;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
