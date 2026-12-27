import { redFrontal } from './catch.js';
import { primerPlano } from './volada.js';

// Desde detrás del arco, cada nudo se desplaza según su distancia al impacto.
function redGol(g, x, tension) {
  function hilo(vertical, posicion) {
    g.beginPath();
    for (let paso = -180; paso <= 1000; paso += 20) {
      const u = vertical ? posicion : paso;
      const v = vertical ? paso : posicion;
      const dx = u - 510;
      const dy = v - 220;
      const fuerza = tension * Math.exp(-(dx * dx + dy * dy) / 63000);
      const px = x(u + fuerza * (100 + dx * 0.42));
      const py = v + fuerza * (-32 + dy * 0.42);
      if (paso === -180) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokePath();
  }
  g.lineStyle(6, 0xe6f7ff, 0.87);
  for (let u = 30; u <= 810; u += 130) hilo(true, u);
  for (let v = 45; v <= 645; v += 100) hilo(false, v);
}

export function actualizarGol(escena) {
  const { jugador, pelota, fondo, cesped, lado, sombraJugador, sombraPelota } = escena;
  const { currentFrame, accumulator: ms } = jugador.anims;
  const x = valor => 400 + lado * (valor - 400);
  const vuelo = currentFrame.index === 1;
  const detalle = !vuelo && ms >= 580;
  sombraJugador.setVisible(false);
  sombraPelota.setVisible(false);
  jugador.setVisible(!detalle).setFlipX(vuelo ? lado > 0 : lado < 0);
  fondo.setVisible(!vuelo);
  pelota.setVisible(!vuelo);
  cesped.clear().setDepth(detalle ? 3 : 0);
  if (vuelo) {
    primerPlano(jugador, cesped, ms + 520, valor => x(800 - valor));
    return;
  }

  if (pelota.texture.key !== 'pelotaAerea') pelota.setTexture('pelotaAerea');
  const giro = Math.floor(ms / 30) % (pelota.texture.frameTotal - 1);
  pelota.setFrame(giro).setAngle(0);
  if (!detalle) {
    fondo.setDisplaySize(2400, 1800).setPosition(400, -120);
    redFrontal(cesped);
    const t = ms / 580;
    jugador.setScale(0.48).setPosition(x(26 + 320 * t), 670 - 64 * t);
    const radio = 108 - 40 * t;
    pelota.setPosition(x(-130 + 1030 * t), 310 - 210 * t).setScale(radio / 238);
    return;
  }

  detalleRed(escena, ms - 580, lado);
}

export function detalleRed({ fondo, pelota, cesped }, ms, lado) {
  const x = valor => 400 + lado * (valor - 400);
  fondo.setDisplaySize(2100, 1575).setPosition(400, 740);
  const impacto = ms - 210;
  const entrada = Math.min(0, impacto) / 210;
  const avance = Math.max(0, impacto);
  const tension = 1 - Math.exp(-avance / 140) * Math.cos(avance / 68);
  const radio = 89 + 42 * tension;
  const compresion = Math.max(0, 1 - Math.abs(impacto) / 82);
  pelota.setPosition(x(510 + 640 * entrada + 100 * tension), 220 - 165 * entrada - 32 * tension)
    .setScale(radio * (1 + 0.26 * compresion) / 238, radio * (1 - 0.25 * compresion) / 238);
  redGol(cesped, x, tension);
}
