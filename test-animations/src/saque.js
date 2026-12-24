// El plano cambia al cielo después de que la pelota sale por arriba.
const inicio = [0, 200, 350, 470, 555, 640];
const corte = 850;
const fin = 1700;
export const duracionesSaque = inicio.map((ms, i) => (inicio[i + 1] ?? fin) - ms);
const centros = [359, 385, 391, 374, 396, 360];
const suelo = 510;
const escala = 0.61;

function arco(g, x) {
  g.clear().lineStyle(1.5, 0xffffff, 0.6);
  for (let u = 0; u <= 450; u += 15) {
    g.lineBetween(x(u), 184, x(u), 389);
    g.lineBetween(x(u), 184, x(u + 40), 135);
  }
  for (let y = 184; y < 390; y += 14) {
    g.lineBetween(x(0), y, x(450), y).lineBetween(x(450), y, x(490), y + 8);
  }
  g.lineStyle(5, 0xd1dfe6).lineBetween(x(450), 184, x(490), 135)
    .lineBetween(x(450), 184, x(450), 389);
  g.lineStyle(12, 0xffffff).lineBetween(x(0), 135, x(496), 135)
    .lineBetween(x(490), 135, x(490), 397);
  g.lineStyle(3, 0xffffff, 0.85).lineBetween(0, 397, 800, 397);
}

export function actualizarSaque(escena) {
  const { jugador, lado, pelota, sombraJugador, sombraPelota, fondo, cesped } = escena;
  const { currentFrame, accumulator } = jugador.anims;
  const i = currentFrame.index - 1;
  const ms = inicio[i] + accumulator;
  const x = valor => 400 + lado * (valor - 400);
  const cielo = ms >= corte;
  jugador.setVisible(!cielo);
  cesped.setVisible(!cielo);
  sombraJugador.setVisible(!cielo);
  sombraPelota.setVisible(i === 1 || i === 2);
  pelota.setVisible(i > 0);
  if (pelota.texture.key !== 'pelotaAerea') pelota.setTexture('pelotaAerea');
  const giro = Math.floor(ms / 70 + Math.max(0, ms - inicio[3]) / 32);
  pelota.setFrame(giro % (pelota.texture.frameTotal - 1));

  if (cielo) {
    const t = (ms - corte) / (fin - corte);
    fondo.setDisplaySize(2100, 1575).setPosition(400 - lado * 90 * t, 740);
    pelota.setPosition(x(-60 + 1050 * t), 430 - 175 * t).setScale((12 + 125 * t) / 238);
    return;
  }

  fondo.setDisplaySize(1800, 1350).setPosition(400, -60);
  if (i === 0) arco(cesped, x);
  const salto = Math.min(1, Math.max(0, (ms - inicio[4]) / 210));
  const altura = 41 * escala * salto * (2 - salto);
  jugador.setScale(escala).setPosition(x(centros[i]), suelo + 15 * escala - altura);
  sombraJugador.setPosition(x(398), suelo).setScale(0.84 - salto * 0.22).setAlpha(1 - salto * 0.6);
  if (i === 0) return; // El primer cuadro incluye la pelota entre los guantes.

  const caida = Math.min(1, (ms - inicio[1]) / (inicio[3] - inicio[1]));
  const salida = Math.max(0, ms - inicio[3] - 36);
  const impacto = Math.max(0, 1 - Math.abs(ms - inicio[3] - 18) / 38);
  const radio = (43 + 7 * caida) * escala + 0.29 * salida;
  const px = x(365 + 0.64 * salida);
  pelota.setPosition(px, suelo - (297 - 154 * caida ** 2) * escala - 2.26 * salida)
    .setScale(radio * (1 + 0.42 * impacto) / 238, radio * (1 - 0.32 * impacto) / 238);
  sombraPelota.setPosition(px, suelo - 5).setScale(0.72).setAlpha(0.3 + 0.45 * caida);
}
