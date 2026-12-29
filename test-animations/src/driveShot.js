// Cortes del video desde 37:05,4. Los tiempos son absolutos dentro del ciclo.
const planos = [
  // inicio, textura, cuadro
  [0, 'detalle', 0],
  [1950, 'tiro', 0], [3510, 'tiro', 1], [3590, 'tiro', 2], [3650, 'tiro', 3],
  [3700, 'blanco', 1], [3750, 'negro', 1], [3800, 'detalle', 1],
  [4300, 'tiro', 4], [4430, 'tiro', 5], [4620, 'tiro', 6], [4900, 'tiro', 7],
  [5900, 'vuelo', 7],
];

export function cuadrosDrive(textura, tiro) {
  for (let i = 0; i < 2; i++) textura.add(i, 0, i * 512, 0, 512, 1024);
  return planos.map(([inicio, tipo, frame], i) => ({
    key: tipo === 'tiro' || tipo === 'vuelo' ? tiro : textura.key,
    frame,
    duration: (planos[i + 1]?.[0] ?? 6900) - inicio,
  }));
}

function velocidad(g, ms, x, vuelo) {
  g.fillGradientStyle(0x020f51, 0x073cbb, 0x0756cf, 0x001560).fillRect(0, 0, 800, 600);
  const pendiente = vuelo ? 1.15 : 0.26;
  for (let i = 0; i < 125; i++) {
    const y = (i * 131 + ms * (0.5 + (i % 5) * 0.27)) % 1200 - 600;
    const a = i * 379 % 1700 - 100 - pendiente * y;
    const largo = 130 + i * 97 % 470;
    g.lineStyle(1 + i % 12, i % 3 ? 0x001047 : 0x42caff, 0.08 + i % 6 * 0.037)
      .lineBetween(x(a), y, x(a - pendiente * largo), y + largo);
  }
}

function destello(g, blanco) {
  const tinta = blanco ? 0x000000 : 0xffffff;
  g.fillStyle(blanco ? 0xffffff : 0x000000).fillRect(0, 0, 800, 600);
  g.lineStyle(6, tinta).strokeCircle(400, 300, 163);
  g.fillStyle(tinta);
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7 + 0.25;
    g.fillTriangle(400 + 48 * Math.cos(a), 300 + 48 * Math.sin(a),
      400 + 550 * Math.cos(a - 0.06), 300 + 550 * Math.sin(a - 0.06),
      400 + 550 * Math.cos(a + 0.06), 300 + 550 * Math.sin(a + 0.06));
  }
}

export function actualizarDrive(escena) {
  const { jugador, pelota, fondo, cesped: g, sombraJugador, sombraPelota, lado } = escena;
  const { currentFrame, accumulator } = jugador.anims;
  const [inicio, tipo] = planos[currentFrame.index - 1];
  const ms = inicio + accumulator;
  const x = v => 400 + lado * (v - 400);
  const avance = (desde, duracion) => Math.max(0, Math.min(1, (ms - desde) / duracion));

  fondo.setVisible(false);
  sombraJugador.setVisible(false);
  sombraPelota.setVisible(false);
  g.clear().setVisible(true);
  jugador.setVisible(false);
  pelota.setVisible(false);
  if (tipo === 'blanco' || tipo === 'negro') {
    destello(g, tipo === 'blanco');
    return;
  }
  velocidad(g, ms, x, tipo === 'vuelo');
  const pose = (cx, y, escala) => jugador.setVisible(true).setPosition(x(cx), y).setScale(escala);
  if (ms < 1950) {
    const escala = 1.72 + 0.18 * avance(0, 1950);
    pose(400, 204 + 540 * escala, escala);
    return;
  }

  if (pelota.texture.key !== 'pelotaAerea') pelota.setTexture('pelotaAerea');
  const balon = (cx, y, radio, ancho, luz = false) => {
    if (luz) {
      for (let i = 20; i >= 0; i--) {
        const d = radio * (2 + i * 0.0425);
        g.fillStyle(i ? 0x00eaff : 0xdfffff, i ? 0.07 : 1).fillEllipse(x(cx), y, d * ancho, d);
      }
    }
    pelota.setVisible(true).setAlpha(luz ? 0.43 : 1)
      .setFrame(Math.floor(ms / (luz ? 32 : 95)) % (pelota.texture.frameTotal - 1))
      .setPosition(x(cx), y).setScale(radio * ancho / 238, radio / 238)
      .setAngle(lado * (luz ? -15 : ms >= 3800 ? 18 : 0));
  };

  if (ms < 3700) {
    const carga = avance(1950, 1560);
    const giro = avance(3510, 190);
    pose(330 - 20 * carga, 918 + 54 * carga - 322 * giro, 2.03 + 0.13 * carga - 1.12 * giro);
    balon(510 - 252 * giro, 451 + 57 * carga + 9 * giro, 65, 1);
  } else if (ms < 4300) {
    const golpe = avance(3800, 500);
    pose(314 + 28 * golpe, 560, 0.97);
    balon(470 + 28 * golpe, 366, 125, 1.42 + 0.1 * Math.sin(Math.PI * golpe));
  } else if (ms < 5900) {
    // La cámara retrocede con la pelota. El pie de apoyo queda sobre la línea de césped.
    const retroceso = 1 - (1 - avance(4300, 470)) ** 3;
    const salida = avance(4400, 480);
    const pie = 445 - 280 * retroceso;
    const escala = 1.09 - 0.84 * retroceso;
    g.fillStyle(0x518e18).fillTriangle(x(0), 457, x(720), 600, x(0), 600);
    pose(pie, 457 + pie * 0.199 + 16 * escala, escala);
    balon(345 + 345 * salida, 367 - 410 * salida, 71 + 75 * salida, 1.48, true);
  } else {
    const vuelo = avance(5900, 1000);
    balon(-75 + 710 * vuelo, 630 - 550 * vuelo, 100 * (1 - vuelo) ** 2 + 5, 1.42, true);
  }
}
