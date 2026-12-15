const ink = '#171426';
const hair = '#131322';
const skin = '#ffba75';
const shadow = '#da7542';
const blue = '#424969';

/** Luna's portrait is drawn in head-local coordinates, mirrored by portrait().
 * @param {CanvasRenderingContext2D} ctx @param {number} angle @param {string} expression */
export function luna(ctx, angle, expression) {
  /** @param {string} path @param {string} color @param {number} [width] */
  function paint(path, color, width = 0) {
    const p = new Path2D(path);
    ctx.fillStyle = color;
    ctx.fill(p);
    if (width) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = width;
      ctx.stroke(p);
    }
  }
  const facing = Math.cos(angle);
  const turn = Math.abs(Math.sin(angle));
  const profile = Math.abs(facing) < 0.38;
  const rear = facing < -0.38;
  // Nape and side curls sit behind the ears.
  paint(
    'M-39 -26 C-54 -14 -49 -4 -46 1 Q-54 10 -44 19 Q-48 30 -37 29 Q-41 40 -28 37 L-32 42 Q-22 43 -17 36 Q-15 44 -9 42 L20 37 Q29 44 37 34 L32 34 Q46 32 42 22 Q52 19 45 7 Q53 -2 40 -27Z',
    hair,
    2,
  );
  paint(
    'M-46 4 Q-47 17 -37 16 Q-43 13 -46 4 M-40 22 Q-39 30 -31 28 L-36 26 M30 33 Q41 31 39 21Z',
    blue,
  );
  if (!rear) {
    ctx.save();
    ctx.translate(profile ? 6 : turn * 12, 0);
    ctx.scale(1 - turn * 0.18, 1);
    for (const side of [-1, 1]) {
      if (side > 0 && turn > 0.5) continue;
      ctx.save();
      ctx.scale(side, 1);
      ctx.translate(profile ? -32 : 0, 0);
      paint('M31 2 C44 -8 47 3 42 12 Q39 22 32 20 L28 11Z', skin, 1.65);
      paint('M33 7 Q42 -4 41 7 Q37 4 36 9 L38 12 L33 16Z', shadow, 0.85);
      ctx.restore();
    }
    if (profile) {
      paint(
        'M-8 -27 L39 -24 Q46 -14 42 0 L53 12 L45 15 L42 27 Q43 38 36 41 L22 40 L0 26 L-3 13 L4 4 L-2 0Z',
        skin,
        2,
      );
      paint('M0 11 L11 -5 L12 21 L25 39 L0 26Z M39 4 L51 12 L40 15Z', shadow);
      paint('M18 -2 Q31 -9 42 0 L41 3 L26 0Z', ink);
      if (expression !== 'Blink') {
        paint('M23 3 L40 4 L31 12Z', '#fff8e3', 1);
        paint('M32 4 L39 4 Q34 16 32 4', ink);
      }
      paint('M30 25 Q36 21 43 22 L42 26Z', ink);
    } else {
      paint(
        'M-34 -26 Q0 -48 34 -23 L33 3 L30 23 Q24 34 7 45 Q0 48 -6 45 L-27 29 L-33 17Z',
        skin,
        2,
      );
      paint(
        'M-33 -24 L32 -23 L32 -12 L20 -17 L13 -10 L3 -14 L-4 -8 L-11 -15 L-22 -9 L-27 7 L-22 22 L-15 32 L-2 45 L-7 43 L-27 28 L-32 17Z',
        shadow,
      );
      ctx.translate(turn * 8, 0);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        paint('M3 -1 Q21 -13 29 -9 L25 -8 L29 -7 Q20 -8 7 2Z', ink);
        if (expression === 'Blink') paint('M5 8 Q16 12 26 6 Q19 16 5 8', ink, 1);
        else {
          paint('M6 5 Q14 -1 26 1 L24 7 Q19 15 10 12Z', '#fff9e8', 1.1);
          paint('M5 6 Q12 -2 29 0 L25 3 Q17 0 5 6Z', ink);
          paint('M10 4 Q15 1 21 2 C23 16 9 16 10 4', '#76442b', 1);
          paint('M11 4 Q16 -1 20 3 Q20 11 15 10 Q11 9 11 4', ink);
          paint('M13 9 Q16 12 20 7 Q19 14 13 9', '#ea9d40');
          ctx.fillStyle = 'white';
          ctx.beginPath();
          ctx.arc(17, 4, 1.7, 0, 2 * Math.PI);
          ctx.fill();
        }
        paint('M14 15 L24 12 L20 14Z M22 17 L26 14 L24 17Z', '#a95335');
        ctx.restore();
      }
      paint('M-1 7 L-5 20 L2 21 L5 19 L0 18Z', shadow);
      paint('M-2 12 L-4 19 L1 20 M4 19 L5 18', 'transparent', 1);
      paint('M0 11 L-1 18 L3 18Z M-20 9 L-23 13 L-22 9Z', '#ffe5b3');
      if (expression === 'Calling') {
        paint('M-10 29 Q-4 25 9 27 L12 32 Q2 31 -9 33Z', '#5a2325', 1.5);
        paint('M-8 29 Q-3 26 8 28 L9 29Z', '#fff8e4');
      } else if (expression === 'Confident') paint('M-11 28 Q1 34 12 25 Q3 35 -11 28', ink, 1);
      else paint('M-10 30 Q-3 27 11 30 L3 30Z', ink, 1);
      paint('M-4 35 Q1 37 6 34 L2 37Z', shadow);
    }
    ctx.restore();
  }
  // Offset scallops and broken highlights give the hair a hand-inked silhouette.
  paint(
    'M-39 5 C-51 0 -55 -10 -48 -16 C-57 -17 -52 -35 -43 -35 Q-47 -49 -32 -47 C-29 -58 -21 -59 -13 -55 Q-2 -68 9 -58 Q23 -66 29 -53 C42 -57 48 -46 44 -39 Q56 -35 49 -24 C56 -16 48 -5 42 -6 L36 5 L32 -20 L-30 -19 L-34 8Z',
    hair,
    2,
  );
  paint('M-46 -23 Q-4 -35 44 -23 L42 -17 Q-1 -25 -45 -17Z', '#ca1738', 1);
  paint('M-43 -21 Q-2 -32 43 -20 Q-10 -28 -43 -19Z', '#ffe7bf');
  if (rear) {
    paint('M-39 -16 Q-4 -22 40 -16 L34 18 L15 36 L-17 37 L-36 21Z', hair);
    paint(
      'M-39 -4 Q-32 10 -17 -4 Q-29 14 -39 -4 M-18 13 Q-11 25 3 9 Q-4 26 -18 13 M4 1 Q11 12 23 0 Q12 17 4 1 M24 18 Q39 13 34 3Z',
      blue,
    );
  } else {
    paint(
      'M-42 -31 Q-49 -19 -36 -13 Q-42 -20 -35 -23 Q-35 -9 -27 -11 Q-33 -15 -26 -23 C-21 -28 -24 -37 -19 -32 C-25 -17 -9 -20 -13 -11 C-4 -16 -17 -20 -9 -27 Q-6 -15 3 -23 C6 -15 -5 -12 -6 -16 C-8 -7 12 -8 11 -24 Q18 -15 26 -25 Q22 -18 29 -14 Q26 -25 36 -23 Q35 -7 44 -12 Q38 -16 46 -26 L39 -35Z',
      hair,
      1,
    );
  }
  paint(
    'M-49 -19 Q-48 -35 -35 -32 Q-45 -28 -45 -19Z M-39 -38 Q-34 -52 -22 -45 Q-33 -46 -39 -38 M-33 -21 Q-33 -36 -18 -35 Q-30 -30 -33 -21 M-23 -43 Q-17 -59 -5 -49 Q-18 -51 -23 -43 M-15 -28 Q-15 -47 0 -40 Q-11 -39 -15 -28 M-7 -52 Q2 -64 12 -53 Q4 -57 -7 -52 M-6 -33 Q4 -45 10 -32 L6 -34 Q4 -40 -6 -33 M12 -47 Q23 -61 30 -45 Q22 -51 12 -47 M15 -31 Q21 -45 31 -31 Q23 -37 15 -31 M33 -44 Q47 -43 39 -30 Q40 -37 33 -44 M39 -28 Q48 -24 42 -15Z',
    blue,
  );
  paint(
    'M-37 -40 L-30 -45 L-27 -44Z M-20 -47 L-13 -52 L-10 -51Z M-10 -38 L-4 -41 L-2 -39Z M15 -48 L22 -52 L25 -50Z M19 -35 L25 -37 L26 -35Z',
    '#8491ab',
  );
}
