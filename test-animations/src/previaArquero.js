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
