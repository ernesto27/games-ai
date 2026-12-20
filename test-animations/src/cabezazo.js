import { lineasDeSalto } from './intercepcion.js';

// Cortes a 60 fps desde 1:12:04. El cuadro 75 es el golpe de frente.
const cortes = [0, 45, 75, 86, 96, 120].map(n => n * 1000 / 60);
export const duracionesCabezazo = cortes.slice(1).map((fin, i) => fin - cortes[i]);

function trayectoria(pelota, ms, lado) {
  // La frente está en (359, 130) al cambiar de pose. El borde de la pelota
  // acompaña la cabeza solo durante los primeros 25 ms de contacto.
  const llegada = Math.max(0, -ms);
  const contacto = Math.min(25, Math.max(0, ms));
  const salida = Math.max(0, ms - 25);
  const compresion = ms >= 0 && ms < 40 ? 0.065 * Math.sin(Math.PI * ms / 40) : 0;

  // La misma perspectiva gobierna el avance y el diámetro al acercarse a cámara.
  const perspectiva = 1 / (1 - salida / 615);
  const radio = 52 * perspectiva;
  const x = 410 + 0.52 * llegada + 0.2 * contacto - radio * compresion + 0.62 * salida * perspectiva;
  const y = 134 - 0.60 * llegada + 0.16 * contacto + 0.41 * salida * perspectiva;
  if (pelota.texture.key !== 'pelotaAerea') pelota.setTexture('pelotaAerea');
  const giro = Math.floor(8 - llegada / 46 + salida / 34) % (pelota.texture.frameTotal - 1);
  pelota.setVisible(true).setFrame(giro)
    .setPosition(400 + lado * (x - 400), y)
    .setScale(radio * (1 - compresion) / 238, radio * (1 + compresion * 0.5) / 238)
    .setAngle(0);
}

export function actualizarCabezazo(escena) {
  const { jugador, pelota, lado, fondo, cesped, sombraJugador, sombraPelota } = escena;
  const { currentFrame, accumulator: ms } = jugador.anims;
  const i = currentFrame.index - 1;
  const t = ms / duracionesCabezazo[i];
  const horizontal = x => 400 + lado * (x - 400);
  sombraJugador.setVisible(false);
  sombraPelota.setVisible(false);
  cesped.setVisible(i === 0);
  fondo.setVisible(i !== 0);
  pelota.setVisible(false);

  if (i === 0) {
    lineasDeSalto(cesped, ms, lado);
    jugador.setScale(0.98).setPosition(horizontal(345 + 25 * t), 837 - 136 * t);
    return;
  }

  // El contrapicado recorta el cielo del Monumental. Se mantiene el corte
  // de los muslos por debajo del borde de la pantalla en las cuatro poses.
  const tiempo = cortes[i] + ms;
  fondo.setDisplaySize(2160, 1620).setPosition(405, 806 - (tiempo - cortes[1]) * 0.11);
  if (i === 1) {
    const subida = Math.max(0, 1 - ms / 340) ** 2;
    jugador.setScale(1).setPosition(horizontal(148 - 78 * subida + 12 * t), 648 + 210 * subida - 16 * t);
  } else if (i === 2) {
    // Frente en (536, 207) del cuadro de 656 × 632, origen al centro inferior.
    jugador.setScale(1.14).setPosition(horizontal(122 + 37 * t), 614 + 30 * t);
  } else if (i === 3) {
    jugador.setScale(1.13).setPosition(horizontal(130 + 94 * t), 645 + 28 * t);
  } else {
    jugador.setScale(1.13).setPosition(horizontal(322 + 24 * t), 644 + 29 * t * t);
  }

  if (tiempo >= 925 && tiempo < 1690) trayectoria(pelota, tiempo - cortes[2], lado);
}
