import { impacto, primerPlano } from './volada.js';

// Primer plano, subida al travesaño y golpe seguido del corte al cielo.
export const duracionesPuno = [1200, 550, 980];
const escala = 0.72;
const centro = 480;
const base = 666;
// Nudillos en (151, 18) dentro del tercer cuadro de 724 px.
const golpeX = centro + (151 - 362) * escala;
const golpeY = base + (18 - 724) * escala;

function arcoLateral(g, x) {
  // La red converge hacia la esquina del segundo poste.
  g.lineStyle(2, 0xffffff, 0.75);
  for (let i = 0; i <= 16; i++) {
    g.lineBetween(x(250 - 32 * i), 0, x(400 - 8 * i), 450);
    g.lineBetween(x(400 - 8 * i), 450, x(400 - 8 * i), 600);
  }
  for (let y = 0; y <= 600; y += 18) {
    const borde = Math.min(400, 250 + y / 3);
    g.lineBetween(x(0), y, x(borde), y);
  }
  g.lineStyle(14, 0xffffff).lineBetween(x(250), 0, x(400), 450)
    .lineBetween(x(400), 448, x(400), 600);
}

export function actualizarPuno(escena) {
  const { jugador, fondo, cesped, pelota, lado, sombraJugador, sombraPelota } = escena;
  const { currentFrame, accumulator: ms } = jugador.anims;
  const x = valor => 400 + lado * (valor - 400);
  const vuelo = currentFrame.index === 1;
  const golpe = currentFrame.index === 3;
  const cielo = golpe && ms >= 450;
  sombraJugador.setVisible(false);
  sombraPelota.setVisible(false);
  cesped.clear().setVisible(!cielo);
  fondo.setVisible(!vuelo);
  jugador.setVisible(!cielo);
  pelota.setVisible(!vuelo);

  if (vuelo) {
    primerPlano(jugador, cesped, ms, x);
    return;
  }

  fondo.setDisplaySize(2160, 1620).setPosition(400, cielo ? 810 : 725);
  if (pelota.texture.key !== 'pelotaAerea') pelota.setTexture('pelotaAerea');
  const delta = golpe ? ms : ms - duracionesPuno[1];
  const giro = Math.floor((delta + duracionesPuno[1]) / 32) % (pelota.texture.frameTotal - 1);
  pelota.setFrame(giro).setAngle(0);

  if (cielo) {
    const t = (ms - 450) / (duracionesPuno[2] - 450);
    pelota.setPosition(x(930 - 715 * t), 610 - 660 * t + 160 * t * t)
      .setScale((110 - 65 * t) / 238);
    return;
  }

  arcoLateral(cesped, x);
  if (golpe) impacto(cesped, x, golpeX, golpeY);
  const subida = Math.max(0, -delta / duracionesPuno[1]);
  jugador.setScale(escala).setPosition(x(centro + 45 * subida), base + 250 * subida ** 2);

  const llegada = Math.max(0, -delta);
  const salida = Math.max(0, delta - 55);
  const compresion = golpe ? Math.max(0, 1 - ms / 75) : 0;
  const radio = 54 + 0.07 * llegada;
  const alto = radio * (1 - 0.4 * compresion);
  pelota.setPosition(x(golpeX + 1.32 * llegada + 1.1 * salida),
    golpeY - alto + 6 - 0.31 * llegada - 2.4 * salida)
    .setScale(radio * (1 + 0.23 * compresion) / 238, alto / 238)
    .setAngle(-lado * 18 * compresion);
}
