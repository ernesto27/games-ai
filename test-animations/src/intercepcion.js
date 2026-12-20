// A 60 fps el corte ocurre en el cuadro 34 y el desvío en el 49.
const corte = 34 * 1000 / 60;
const contacto = 15 * 1000 / 60;
const saltoX = 347;
const saltoY = 682;
export const duracionesIntercepcion = [corte, 600];

export function lineasDeSalto(g, ms, lado) {
  g.clear().fillGradientStyle(0x288ccc, 0xcbe1d2, 0x98cce4, 0x41b98f)
    .fillRect(0, 0, 800, 600);
  for (let i = 0; i < 96; i++) {
    const y = (i * 59 + ms * (1 + i % 5 * 0.3)) % 1150 - 550;
    const x = (i * 137 % 1120) - 80 - y * 0.33;
    const largo = 190 + (i * 83) % 355;
    const desde = lado > 0 ? x : 800 - x;
    g.lineStyle(2 + i % 12, i % 3 ? 0xffffff : 0x175684, 0.06 + i % 4 * 0.035)
      .lineBetween(desde, y, desde - lado * largo * 0.33, y + largo);
  }
}

export function actualizarIntercepcion(escena) {
  const { jugador, pelota, lado, fondo, cesped, sombraJugador, sombraPelota } = escena;
  const { currentFrame, accumulator: ms } = jugador.anims;
  const horizontal = x => lado > 0 ? x : 800 - x;
  const primerPlano = currentFrame.index === 1;
  sombraJugador.setVisible(false);
  sombraPelota.setVisible(false);
  cesped.setVisible(primerPlano);
  fondo.setVisible(!primerPlano);
  pelota.setVisible(!primerPlano);

  if (primerPlano) {
    const t = ms / corte;
    lineasDeSalto(cesped, ms, lado);
    jugador.setScale(0.98).setPosition(horizontal(350 + 18 * t), 816 - 112 * t);
    return;
  }

  // Contrapicado. La cámara acompaña al jugador al llegar al pase.
  const t = Math.min(ms / contacto, 1);
  const despues = Math.max(0, ms - contacto);
  const x = saltoX - 226 * (1 - t) + 18 * (1 - Math.exp(-despues / 80));
  const y = saltoY - 57 * (1 - t) + 0.00042 * despues ** 2;
  fondo.setDisplaySize(1520, 1140).setPosition(700 - 0.08 * ms * lado, 545 - ms * 0.07);
  jugador.setScale(610 / 704).setPosition(horizontal(x), y);

  // El borde exterior del botín está a (+242, -301) del anclaje del jugador.
  const delta = ms - contacto;
  const compresion = Math.max(0, 1 - Math.abs(delta - 8) / 36);
  const px = saltoX + 242 + 39 + Math.max(-delta, delta - 12, 0) * 1.56;
  const py = saltoY - 301 - delta * 0.99;
  if (pelota.texture.key !== 'pelotaAerea') pelota.setTexture('pelotaAerea');
  const giro = Math.floor(ms / 26) % (pelota.texture.frameTotal - 1);
  const escala = 47 / 238;
  pelota.setFrame(giro).setPosition(horizontal(px), py)
    .setScale(escala * (1 + 0.26 * compresion), escala * (1 - 0.29 * compresion))
    .setAngle(lado * 26 * compresion);
}
