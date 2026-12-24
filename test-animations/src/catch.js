import { impacto, primerPlano } from './volada.js';

export const duracionesCatch = [1250, 450, 1400];

export function redFrontal(g) {
  g.fillStyle(0xe4f1ff, 0.42).fillRect(0, 0, 800, 600);
  g.lineStyle(2, 0xffffff, 0.75);
  for (let x = 0; x <= 800; x += 36) {
    g.lineBetween(x, 0, x, 600);
    for (let y = 0; y < 600; y += 32) {
      g.lineBetween(x, y, x + 18, y + 4).lineBetween(x + 18, y + 4, x + 36, y);
    }
  }
}

export function actualizarCatch(escena) {
  const { jugador, pelota, fondo, cesped, sombraJugador, sombraPelota, lado } = escena;
  const { currentFrame, accumulator: ms } = jugador.anims;
  const x = valor => 400 + lado * (valor - 400);
  const vuelo = currentFrame.index === 1;
  const agarre = currentFrame.index === 3;
  sombraJugador.setVisible(false);
  sombraPelota.setVisible(false);
  fondo.setVisible(!vuelo);
  cesped.clear();
  pelota.setVisible(!vuelo && !agarre);
  jugador.setFlipX(vuelo ? lado > 0 : lado < 0);
  if (vuelo) {
    primerPlano(jugador, cesped, ms, valor => x(800 - valor));
    return;
  }

  fondo.setDisplaySize(2400, 1800).setPosition(400, -120);
  redFrontal(cesped);
  const restante = agarre ? 0 : Math.max(0, 1 - ms / duracionesCatch[1]);
  const amortiguacion = agarre ? Math.sin(Math.PI * Math.min(1, ms / 200)) : 0;
  const escala = 0.83;
  const centro = 364 - 295 * restante + 10 * amortiguacion;
  const base = 745 + 215 * restante - 6 * amortiguacion;
  jugador.setScale(escala).setPosition(x(centro), base);

  // El último sprite ya contiene la pelota entre los dedos, en (740, 195).
  const destinoX = 364 + (740 - 443.5) * escala;
  const destinoY = 745 + (195 - 887) * escala;
  if (agarre) {
    impacto(cesped, x, destinoX, destinoY);
    return;
  }
  if (pelota.texture.key !== 'pelotaAerea') pelota.setTexture('pelotaAerea');
  const giro = Math.floor(ms / 30) % (pelota.texture.frameTotal - 1);
  const radio = 94 + 85 * restante;
  pelota.setFrame(giro).setPosition(x(destinoX - 820 * restante), destinoY + 300 * restante)
    .setScale(radio / 238, radio * (1 + 0.25 * restante) / 238).setAngle(-lado * 32 * restante);
}
