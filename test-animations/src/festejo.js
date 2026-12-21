// Pausa con los puños bajos, apertura de brazos y saludo a la tribuna.
const inicio = [0, 200, 340, 465, 600, 870];
export const duracionesFestejo = inicio.map((ms, i) => (inicio[i + 1] ?? 2310) - ms);

function papelitos(g, tiempo, colores = [0xffffff, 0xf32239]) {
  g.clear();
  for (let i = 0; i < 95; i++) {
    const t = tiempo - (i * 137 % 1300) / 1000;
    if (t < 0) continue;
    const y = -10 + t * (145 + i % 8 * 17) + 32 * t * t;
    if (y > 550) continue;
    const x = (i * 317) % 800 + 25 * Math.sin(4 * t + i) + 20 * t;
    const ancho = 1 + 6 * Math.abs(Math.sin(i + t * 8));
    const giro = Math.cos(i + t * 5) * 5;
    g.fillStyle(colores[i % 2], 0.92);
    g.fillTriangle(x, y, x + ancho, y, x + giro, y + 10);
    g.fillTriangle(x + ancho, y, x + giro, y + 10, x + giro + ancho, y + 10);
  }
}

export function actualizarFestejo(escena) {
  const { jugador, pelota, sombraPelota, sombraJugador, cesped } = escena;
  const { currentFrame, accumulator } = jugador.anims;
  const ms = inicio[currentFrame.index - 1] + accumulator;
  pelota.setVisible(false);
  sombraPelota.setVisible(false);

  // Los seis cuadros tienen 24 px de margen debajo de los botines.
  jugador.setScale(1.05).setPosition(400, 554 + 24 * 1.05);
  sombraJugador.setPosition(400, 554).setScale(1.65, 0.8);
  papelitos(cesped, (ms - inicio[3]) / 1000, escena.actual.colores);
}
