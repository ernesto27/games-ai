import { detalleRed } from './gol.js';

function dibujarArco(g, lado) {
  const x = valor => lado > 0 ? valor : 800 - valor;
  const travesano = u => 14 + u * 0.24;
  g.clear().lineStyle(2, 0xffffff, 0.65);
  for (let u = 0; u <= 780; u += 39) {
    g.lineBetween(x(u), travesano(u), x(u - 96), travesano(u) + 126);
    g.lineBetween(x(u - 96), travesano(u) + 126, x(u - 96), 600);
  }
  for (let i = 1; i <= 5; i++) {
    const y = 30 * i;
    g.lineBetween(x(0), travesano(0) + y, x(780 - 19.2 * i), travesano(780) + 25.2 * i);
  }
  for (let y = 188; y < 610; y += 38) {
    g.lineBetween(x(0), y, x(684), y + 164);
    g.lineBetween(x(684), y + 164, x(780), y + 38);
  }
  g.lineStyle(18, 0xc7dfed).lineBetween(x(0), 14, x(780), travesano(780))
    .lineBetween(x(780), travesano(780) - 9, x(780), 600);
  g.lineStyle(11, 0xffffff).lineBetween(x(0), 11, x(780), travesano(780) - 3)
    .lineBetween(x(783), travesano(780) - 9, x(783), 600);
}

export function actualizarPrevia(escena, tiempo) {
  const { jugador, lado, fondo, cesped, pelota, sombraJugador, sombraPelota } = escena;
  if (tiempo === 0) {
    pelota.setVisible(false);
    sombraJugador.setVisible(false);
    sombraPelota.setVisible(false);
    fondo.setDisplaySize(1120, 840).setPosition(400, 396);
    dibujarArco(cesped, lado);
  }

  // El centro de la cadera queda a 430 px del borde del cuadro en ambas poses.
  const apertura = jugador.anims.currentFrame.index === 2;
  const avance = apertura ? Math.min(jugador.anims.accumulator / 150, 1) : 0;
  const escala = 0.63 + 0.02 * avance;
  jugador.setScale(escala).setPosition(400 + lado * (130 * escala - 85 + 10 * avance), 604);
}

// Vista desde el punto penal. El arquero espera sobre la línea de gol.
export function esperaPenal(escena, tiempo) {
  if (tiempo !== 0) return;
  escena.pelota.setVisible(false);
  prepararArco(escena, 0);
}

function prepararArco(escena, destino) {
  const { jugador, fondo, cesped: g, sombraJugador, sombraPelota } = escena;
  jugador.setVisible(true);
  sombraJugador.setVisible(true);
  g.setDepth(0);
  sombraPelota.setVisible(false);
  fondo.setDisplaySize(2400, 1800).setPosition(400, -260);
  // Destino desde la vista del pateador. En el centro mantiene los pies en la línea.
  const espera = destino === 0;
  const x = 400 + destino * escena.lado * 162;
  jugador.setPosition(x, espera ? 373 : 334).setScale(espera ? 0.23 : 0.25);
  sombraJugador.setPosition(x, 365).setScale(espera ? 1.15 : 0.86, 0.55)
    .setAlpha(espera ? 1 : 0.55);

  g.clear().fillStyle(0xe4f1ff, 0.24).fillRect(50, 140, 700, 200);
  g.lineStyle(1.5, 0xffffff, 0.64);
  for (let i = 0; i <= 50; i++) {
    const x = 50 + i * 14;
    g.lineBetween(20 + i * 15.2, 110, x, 140).lineBetween(x, 140, x, 340);
  }
  for (let y = 140; y <= 340; y += 10) {
    const borde = 110 + (y - 140) * 1.25;
    g.lineBetween(20, borde, 50, y).lineBetween(50, y, 750, y)
      .lineBetween(750, y, 780, borde);
  }
  g.lineStyle(3, 0xffffff, 0.85).lineBetween(0, 360, 800, 360);
  for (const [grosor, color] of [[15, 0xb6cddd], [10, 0xffffff]]) {
    g.lineStyle(grosor, color).lineBetween(20, 360, 20, 110)
      .lineBetween(14, 110, 786, 110).lineBetween(780, 110, 780, 360);
  }
}

export function penalArquero(escena, tiempo, destino) {
  const { jugador, pelota, cesped, sombraJugador, lado } = escena;
  const ms = tiempo % 2200;
  const vuelo = 1080;
  // El disparo va al palo opuesto. Si el arquero se queda en el centro, sale a la izquierda.
  const palo = -(destino || 1) * lado;
  if (tiempo === 0 || (ms < vuelo && !jugador.visible)) {
    prepararArco(escena, destino);
    pelota.setTexture('pelotaAerea').setVisible(true);
  }

  const giro = Math.floor(Math.min(ms, vuelo + 230) / 32);
  pelota.setFrame(giro % (pelota.texture.frameTotal - 1));
  if (ms >= vuelo) {
    jugador.setVisible(false);
    sombraJugador.setVisible(false);
    cesped.clear().setDepth(3);
    pelota.setAngle(0);
    detalleRed(escena, ms - vuelo, palo);
    return;
  }

  // El balón cruza el primer plano y pierde tamaño al alejarse de la cámara.
  const t = ms / vuelo;
  const radio = 15 + 174 * (1 - t);
  const x = 400 + palo * 335 * t;
  const y = 650 - 505 * t - 44 * Math.sin(Math.PI * t);
  pelota.setPosition(x, y).setAngle(palo * 22)
    .setScale(radio * (1.32 - 0.32 * t) / 238, radio / 238);
}
