const ink = '#17192b';
const skin = '#ffbd84';
const shade = '#d87858';
export const expressions = ['Focused', 'Calling', 'Confident', 'Blink'];

/** @param {CanvasRenderingContext2D} ctx @param {number} angle @param {string} expression */
export function portrait(ctx, angle, expression, curls = false) {
  ctx.save();
  const facing = Math.cos(angle);
  const profile = Math.abs(Math.sin(angle));
  ctx.scale(Math.sin(angle) < 0 ? -1 : 1, 1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  /** @param {string} d @param {string} fill @param {number} [width] */
  function paint(d, fill, width = 2.6) {
    const path = new Path2D(d);
    ctx.fillStyle = fill;
    ctx.fill(path);
    if (width) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }
  paint('M-39 16 Q-60 -23 -29 -44 Q2 -67 40 -36 Q57 -18 39 24 L24 42 L-24 40Z', ink);
  const shift = 19 * profile;
  if (facing > 0.38) {
    ctx.save();
    ctx.translate(shift, 0);
    ctx.scale(1 - 0.32 * profile, 1);
    paint('M-38 -24 Q-6 -47 36 -25 L36 6 L41 14 L36 16 L31 30 L8 47 Q3 50 -3 47 L-32 27 Z', skin);
    paint(
      'M-36 -21 L34 -24 L35 -8 L19 -13 L10 -2 L9 -10 L-14 -3 L-27 10 L-22 26 L6 47 L-2 46 L-32 26Z',
      shade,
      0,
    );
    for (const sign of [-1, 1]) {
      if (sign === 1 && profile > 0.85) continue;
      ctx.save();
      ctx.translate(11 * profile, 0);
      ctx.scale(sign, 1);
      if (expression === 'Blink') paint('M6 8 Q16 13 26 5 Q17 10 6 8', ink, 1);
      else {
        paint('M5 3 Q14 0 26 -2 Q27 15 14 16 Q7 16 5 3Z', '#fff9ee', 1.5);
        paint('M9 3 Q10 17 17 14 Q22 13 20 1Z', ink, 1);
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(13, 5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      paint('M3 1 L27 -10 L24 -5 L5 4Z', ink, 1);
      paint('M17 20 L21 17 M22 20 L25 17', skin, 1);
      ctx.restore();
    }
    ctx.translate(13 * profile, 0);
    paint('M3 12 L0 20 L5 21', shade, 1.2);
    if (expression === 'Calling') {
      paint('M-9 27 Q0 24 13 26 L10 38 L-5 37 Z', '#7c3340', 1.8);
      paint('M-7 27 L11 27 L10 30 L-6 30Z', '#fffbea', 0);
    } else if (expression === 'Confident') paint('M-10 29 Q3 34 13 26 Q4 37 -10 29', ink, 1);
    else paint('M-7 31 L1 29 L12 30', ink, 1.3);
    ctx.restore();
    ctx.save();
    ctx.translate(-36 + profile * 28, 12);
    paint('M3 -6 Q-13 -15 -8 1 Q-2 17 5 10', skin, 2);
    paint('M-4 -3 L1 0 L-1 4', shade, 1);
    ctx.restore();
  }
  if (curls) {
    paint(
      'M-36 17 Q-57 15 -49 -1 Q-65 -16 -49 -28 Q-55 -47 -35 -46 Q-29 -65 -10 -55 Q5 -69 19 -55 Q41 -60 43 -39 Q61 -34 49 -18 Q56 -5 40 3 L34 -21 Q18 -13 13 -26 Q0 -11 -12 -26 Q-26 -13 -32 -20Z',
      '#442539',
    );
    paint('M-45 -21 Q-5 -34 43 -22 L43 -12 Q0 -22 -43 -10Z', '#fffdf8', 1.5);
    paint('M-43 -16 Q0 -28 42 -17 L42 -14 Q0 -24 -43 -13Z', '#db1434', 0);
    paint(
      'M-35 -35 Q-20 -50 -12 -34 Q-22 -41 -35 -35 M-7 -37 Q2 -55 16 -38 Q4 -46 -7 -37 M21 -39 Q35 -47 39 -32Z',
      '#a25342',
      0,
    );
  } else {
    // Swept locks form the same silhouette in every view.
    paint(
      'M-31 27 Q-47 26 -56 13 L-45 15 Q-58 9 -65 -8 Q-48 2 -44 -6 Q-58 -14 -60 -34 Q-42 -20 -33 -25 Q-51 -39 -43 -57 Q-33 -44 -13 -45 L-24 -60 Q-3 -60 17 -48 Q8 -59 7 -64 Q37 -57 42 -34 L52 -43 L49 -27 L61 -30 L51 -15 L59 -18 L43 3 L40 -13 L31 -4 L34 -20 Q17 -6 3 -5 L13 -22 Q-4 -5 -19 -3 L-14 -14 L-32 8Z',
      ink,
    );
  }
  if (Math.abs(facing) <= 0.38) {
    paint(
      'M3 -8 L26 -15 L23 -5 L40 -14 L40 1 L50 13 L43 16 L40 33 L22 44 L0 29 L-3 15 Q-20 13 -16 1 Q-13 -4 -6 1 L-3 10Z',
      skin,
    );
    paint('M-2 11 L8 -6 L6 18 L20 41 L0 28Z', shade, 0);
    paint('M17 1 L39 6 L26 15Z', '#fffef0', 1.5);
    if (expression !== 'Blink') paint('M29 4 L37 6 Q31 22 29 4', ink, 1);
    paint('M13 -5 L39 3 L33 5Z', ink, 1);
    paint('M27 24 L41 22 L38 27Z', expression === 'Calling' ? '#9d4045' : skin, 1);
    paint('M-12 4 L-7 6 L-8 10', shade, 1);
  }
  if (facing < -0.38) {
    paint(
      'M-46 -18 L36 -21 L42 28 L34 24 L36 39 L21 32 L15 43 L3 36 L-15 43 L-23 32 L-39 36Z',
      ink,
      1,
    );
  }
  if (curls) {
    if (facing < -0.38) paint('M-44 -17 Q0 -6 44 -17 L43 -6 Q0 3 -44 -6Z', '#fffdf8', 1.5);
  } else {
    paint(
      'M-46 -29 Q-22 -15 8 -36 L-4 -24 L18 -32 Q-13 -10 -46 -29 M-37 -43 Q-20 -34 0 -43 Q-24 -29 -37 -43',
      '#384466',
      0,
    );
    paint('M12 -49 Q32 -43 29 -29 L34 -35 L32 -24 Q44 -38 12 -49', '#edac53', 0);
  }
  ctx.restore();
}
