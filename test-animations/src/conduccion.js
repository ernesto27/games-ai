import Phaser from 'phaser';
import { actualizarPase } from './paseEstadio.js';

// La cámara acompaña al corredor. Las briznas se alejan del horizonte
// y cruzan el primer plano más rápido que el césped junto a las tribunas.
export function crearCesped(escena) {
  const cesped = escena.add.graphics().setVisible(false);
  const azar = new Phaser.Math.RandomDataGenerator(['cancha']);
  const briznas = Array.from({ length: 100 }, () => ({
    x: azar.between(0, 900),
    fase: azar.frac(),
    largo: azar.between(7, 30),
    color: azar.pick([0x245724, 0x4a7628, 0xe2ef82]),
  }));

  cesped.avanzar = (cuadros, lado) => {
    cesped.clear();
    for (const brizna of briznas) {
      const fase = (brizna.fase + cuadros / 14) % 1;
      const profundidad = fase * fase;
      const y = 504 + profundidad * 105;
      const x = 400 + lado * ((brizna.x + 900 - profundidad * 565) % 900 - 450);
      const largo = brizna.largo * (0.18 + profundidad);
      cesped.fillStyle(brizna.color, 0.10 + 0.46 * fase);
      cesped.fillTriangle(x, y, x + lado * largo, y - largo * 0.23, x, y + 2.8 * fase);
    }
  };
  return cesped;
}

export function actualizarConduccion(escena, tiempo) {
  const { jugador, pelota, sombraPelota, sombraJugador, lado, cesped, periodoConduccion: periodo } = escena;
  let cuadros = tiempo * escena.actual.fps / 1000;
  if (escena.actual.ciclosCarrera) {
    const anim = jugador.anims;
    const indice = anim.currentFrame.index - 1;
    if (indice >= periodo) return actualizarPase(escena, indice - periodo, anim.accumulator);
    if (!cesped.visible) escena.encuadrarConduccion();
    cuadros = indice + anim.accumulator / anim.msPerFrame;
  }
  cesped.avanzar(cuadros, lado);
  const apoyo = Math.cos(2 * Math.PI * (cuadros - 1) / 3);
  sombraJugador.setPosition(jugador.x - 9 * lado, 548).setScale(1.06 + 0.12 * apoyo, 0.85);
  if (escena.actual.sinPelota) {
    pelota.setVisible(false);
    sombraPelota.setVisible(false);
    return;
  }

  // El botín adelantado toca la pelota en el cuarto cuadro de cada dos ciclos.
  const contacto = 3.3;
  const fase = ((cuadros + periodo - contacto) % periodo) / periodo;
  const alcance = fase < 0.34
    ? 1 - (1 - fase / 0.34) ** 2
    : 1 - ((fase - 0.34) / 0.66) ** 1.3;
  const radio = 46 + 19 * alcance;
  const x = jugador.x + lado * (118 + 245 * alcance);
  const suelo = 552 + 47 * alcance;
  const bote = fase < 0.3 ? 11 * Math.sin(Math.PI * fase / 0.3) : 0;

  // Dos vueltas por toque. El giro se acelera al salir del pie y sigue
  // hacia delante cuando la cámara vuelve a alcanzar la pelota.
  const vueltas = 2 * fase + 0.12 * Math.sin(2 * Math.PI * fase);
  const total = pelota.texture.frameTotal - 1;
  pelota.setFrame(Math.floor(vueltas * total) % total)
    .setPosition(x, suelo - radio - bote)
    .setScale(radio / 70);
  sombraPelota.setPosition(x, suelo - 3).setScale(radio / 45).setAlpha(1 - bote / 20);
}
