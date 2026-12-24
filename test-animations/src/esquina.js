const inicio = [0, 95, 205, 260, 305, 365];
const contacto = inicio[4];
const corte = 550;
const fin = 970;
export const duracionesEsquina = inicio.map((ms, i) => (inicio[i + 1] ?? fin) - ms);

export function actualizarEsquina(escena, tiempo) {
  const { jugador, pelota, sombraJugador, sombraPelota, cesped, lado } = escena;
  const x = px => 400 + lado * (px - 400);
  if (tiempo === 0) {
    pelota.setTexture('pelotaAerea');
    // Banderín y líneas de banda y de fondo en perspectiva.
    cesped.clear().fillStyle(0xffffff, 0.92);
    cesped.fillTriangle(x(202), 529, x(800), 570, x(800), 580);
    cesped.fillTriangle(x(202), 529, x(67), 600, x(85), 600);
    cesped.fillTriangle(x(198), 532, x(206), 532, x(202), 134);
    cesped.fillStyle(0xe52538, 1).fillTriangle(x(200), 134, x(200), 201, x(104), 164);
  }

  const anim = jugador.anims;
  const ms = inicio[anim.currentFrame.index - 1] + anim.accumulator;
  const salida = Math.max(0, ms - contacto);
  const primerPlano = ms >= corte;
  jugador.setVisible(!primerPlano);
  cesped.setVisible(!primerPlano);
  sombraJugador.setVisible(!primerPlano);
  sombraPelota.setVisible(!primerPlano);
  pelota.setVisible(true).setFrame(Math.floor(salida / 26) % (pelota.texture.frameTotal - 1));

  if (primerPlano) {
    // Contraplano del centro sobre el cielo del Monumental.
    const t = (ms - corte) / (fin - corte);
    escena.fondo.setDisplaySize(2600, 1950).setPosition(x(500 - 250 * t), 975);
    pelota.setPosition(x(240 + 280 * t), 440 - 250 * t - 125 * Math.sin(Math.PI * t))
      .setScale(0.12 * 18 ** t);
    return;
  }

  escena.fondo.setDisplaySize(800, 600).setPosition(400, 300);
  // Compensar el desplazamiento del botín de apoyo en cada dibujo.
  const apoyoX = escena.actual.apoyoX[anim.currentFrame.index - 1];
  const escala = 500 / escena.actual.alturaSprite; // Misma altura visible que en conducción.
  jugador.setScale(escala).setPosition(x(474) + (256 - apoyoX) * escala * (jugador.flipX ? -1 : 1), 554 + 22 * escala);
  sombraJugador.setPosition(x(474), 554).setScale(1);
  const t = salida / (corte - contacto);
  const centroX = 433 + 371 * t;
  sombraPelota.setPosition(x(centroX), 554).setScale(1)
    .setAlpha(Math.max(0, 1 - salida / 90));
  pelota.setPosition(x(centroX), 510 - 775 * t + 65 * t * t)
    .setScale((44 + 145 * t ** 2) / 238);
}
