import Phaser from 'phaser';

// Tras el impacto, la pierna cruza el cuerpo, se extiende y baja.
// El pie de apoyo permanece en el centro de los ocho cuadros.
const inicio = [0, 600, 683, 767, 850, 933, 1033, 1380];
const fin = 2000;
export const duracionesDisparo = inicio.map((ms, i) => (inicio[i + 1] ?? fin) - ms);

export function actualizarDisparo(escena) {
  const { jugador, pelota, lado, fondo, cesped, sombraJugador, sombraPelota } = escena;
  const anim = jugador.anims;
  const ms = inicio[anim.currentFrame.index - 1] + anim.accumulator;
  const horizontal = x => 400 + lado * (x - 400);
  const retroceso = Phaser.Math.SmoothStep(ms, inicio[4], fin - 110);

  // Al seguir el balón, el jugador se aleja hacia el costado del plano.
  const escala = 0.93 - 0.46 * retroceso;
  const apoyoX = horizontal(512 - 212 * retroceso);
  const apoyoY = 560 - 24 * retroceso;
  jugador.setScale(escala).setPosition(apoyoX, apoyoY + 16 * escala);
  sombraJugador.setPosition(apoyoX, apoyoY).setScale(escala, 0.84 * escala);
  cesped.setVisible(false);
  fondo.setScale(0.94 - 0.26 * retroceso)
    .setPosition(horizontal(345 + 55 * retroceso), 202 + 98 * retroceso);

  // La pelota baja al empeine y se mantiene ahí durante el contacto.
  const caida = Math.min(ms / inicio[3], 1);
  const salida = Math.max(0, ms - (inicio[3] + 42));
  const avance = Phaser.Math.SmoothStep(salida, 0, 55);
  const vuelo = Math.min(salida / 250, 1);
  const cerca = Phaser.Math.SmoothStep(salida, 105, 310);
  const x = horizontal(371 - 36 * caida + 120 * vuelo);
  const altura = 597 * vuelo + 70 * Math.sin(Math.PI * vuelo);
  const y = 402 + 106 * caida ** 1.5 - altura - 115 * Phaser.Math.SmoothStep(ms, 1740, fin);
  const radio = 35 + 8 * caida + 32 * vuelo + 120 * cerca;
  if (pelota.texture.key !== 'pelotaAerea') pelota.setTexture('pelotaAerea');
  const giro = Math.floor(ms / 92 + salida / 30);
  pelota.setFrame(giro % (pelota.texture.frameTotal - 1))
    .setPosition(x, y)
    .setScale(radio * (1 + 0.32 * avance) / 238, radio / 238)
    .setAngle(-9 * lado * avance * (1 - cerca));
  sombraPelota.setVisible(salida < 100).setPosition(x, 552)
    .setScale(0.7 + 0.45 * caida).setAlpha((0.3 + 0.7 * caida) * Math.max(0, 1 - salida / 100));
}
