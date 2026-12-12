/** @typedef {CanvasRenderingContext2D} Context */

/** @param {Context} ctx @param {number} x @param {number} y */
function floodlight(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(x < 720 ? 0.1 : -0.1);
  ctx.fillStyle = '#344d76';
  ctx.fillRect(-6, 0, 12, 136);
  ctx.fillStyle = '#d2deec';
  ctx.fillRect(-5, 0, 5, 136);
  ctx.fillStyle = '#263d65';
  ctx.fillRect(-44, -21, 88, 45);
  ctx.fillStyle = '#8daaca';
  ctx.fillRect(-43, -20, 86, 2);
  ctx.fillStyle = '#fff9dc';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 9; col++) ctx.fillRect(-39 + col * 9, -16 + row * 9, 6, 6);
  }
  ctx.restore();
}

/** @param {Context} ctx @param {number} x @param {number} y @param {string} color */
function flag(ctx, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#fff3d2';
  ctx.fillRect(0, -54, 2, 56);
  for (let i = 0; i < 44; i++) {
    const wave = Math.sin(i / 7) * 3 + i / 7;
    ctx.fillStyle = color;
    ctx.fillRect(-i, wave - 52, 1, 23);
    ctx.fillStyle = '#fff8da';
    ctx.fillRect(-i, wave - 44, 1, 7);
  }
  ctx.restore();
}

/** @param {Context} ctx @param {() => number} random */
function crowd(ctx, random) {
  const shirts = ['#ffda87', '#ed6764', '#fff2d7', '#75c4f0', '#505fba', '#1c3562'];
  for (let row = 0; row < 13; row++) {
    for (let x = 0; x < 1440; x += 4) {
      if (x % 144 < 9) continue;
      const y = roof(x) + 5 + row * 5 + random() * 2;
      ctx.fillStyle = shirts[Math.floor(random() * shirts.length)];
      ctx.fillRect(x + random(), y, 3, 3);
      ctx.fillStyle = random() < 0.5 ? '#ffc798' : '#283b63';
      ctx.fillRect(x + 1, y - 2, 2, 2);
    }
  }
}

/** @param {number} x */
function roof(x) {
  return 310 - 44 * ((x - 720) / 720) ** 2;
}

/** @param {Context} ctx @param {() => number} random */
export function drawStadium(ctx, random) {
  for (const x of [196, 1244]) floodlight(ctx, x, roof(x) - 115);
  for (const x of [122, 340, 504, 936, 1100, 1318]) {
    flag(ctx, x, roof(x), x < 720 ? '#127aa8' : '#843baf');
  }
  // Paint the bowl in one-pixel columns so the tiers follow the same curve.
  for (let x = 0; x < 1440; x++) {
    const y = Math.floor(roof(x));
    ctx.fillStyle = '#233664';
    ctx.fillRect(x, y, 1, 420 - y);
    ctx.fillStyle = '#fff4cd';
    ctx.fillRect(x, y, 1, 3);
    ctx.fillStyle = '#6485b0';
    if (x % 144 < 9) ctx.fillRect(x, y + 4, 1, 66);
  }
  crowd(ctx, random);
  for (let x = 0; x < 1440; x++) {
    const y = Math.floor(roof(x));
    ctx.fillStyle = '#203058';
    ctx.fillRect(x, y + 29, 1, 6);
    ctx.fillStyle = '#f7daaa';
    ctx.fillRect(x, y + 29, 1, 2);
    ctx.fillRect(x, y + 70, 1, 3);
  }
  const colors = ['#1866ad', '#db4749', '#167f89', '#523693'];
  for (let i = 0; i < 16; i++) {
    const x = i * 90;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, 387, 88, 20);
    ctx.fillStyle = '#fff6d7';
    for (let j = 0; j < 3; j++) {
      const left = x + 24 + j * 13;
      ctx.beginPath();
      ctx.moveTo(left, 403);
      ctx.lineTo(left + 9, 391);
      ctx.lineTo(left + 18, 391);
      ctx.lineTo(left + 9, 403);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffefcf';
  ctx.fillRect(0, 407, 1440, 3);
}
