import Phaser from 'phaser';

// Desde el corte al jugador (ms). La última pose sigue corriendo durante
// el contraplano de la pelota para compartir el reloj de Phaser.
const poses = [
  { ms: 0,   x: 338, y: 796 },
  { ms: 210, x: 351, y: 785 },
  { ms: 350, x: 369, y: 770 },
  { ms: 430, x: 364, y: 771 },
  { ms: 600, x: 352, y: 746 },
  { ms: 735, x: 344, y: 755 },
];
const contacto = poses[2].ms;
const corte = 1020;
const vuelo = 1030;
const radioTextura = 238; // Cuadro de 480 px con 2 px de margen.
export const duracionesPase = poses.map(({ ms }, i) => (poses[i + 1]?.ms ?? corte + vuelo) - ms);

// Coordenadas de pantalla para el encuadre de 800 x 600.
const horizontal = (x, lado) => 400 + lado * (x - 400);

// 38:50. El receptor mantiene la pose mientras el pase llega a media altura.
export function actualizarAreaPase(escena, tiempo) {
  const { jugador, pelota, fondo, cesped, sombraJugador, sombraPelota, lado } = escena;
  if (tiempo === 0) {
    fondo.setDisplaySize(800, 600).setPosition(400, 126);
    cesped.clear().fillGradientStyle(0x56871e, 0x56871e, 0x77af35, 0x77af35)
      .fillRect(0, 326, 800, 274);
    pelota.setTexture('pelotaAerea');
    sombraPelota.setVisible(false);
    // El botín queda plantado mientras la pelota cruza el plano.
    jugador.setScale(0.59).setPosition(horizontal(367, lado), 465);
    sombraJugador.setScale(0.48, 0.5).setPosition(horizontal(337, lado), 450);
  }
  const ms = jugador.anims.accumulator;
  const t = Math.min(ms / 740, 1);
  pelota.setPosition(horizontal(325 + 245 * t, lado), -42 + 55 * t + 50 * t * t)
    .setScale(31 / radioTextura)
    .setFrame(Math.floor(ms / 55) % (pelota.texture.frameTotal - 1));
}

function mostrarVuelo({ jugador, fondo, pelota, lado }, t) {
  jugador.setVisible(false);
  fondo.setAngle(0).setDisplaySize(2300, 1725)
    .setPosition(horizontal(645 - 270 * t, lado), 87 + 22 * Math.sin(Math.PI * t));

  // La pelota sube, cruza el cielo y vuelve a bajar hacia la cámara.
  const x = 145 + 420 * t + 275 * t * t;
  const y = 420 - 210 * Math.sin(Math.PI * t) + 44 * t;
  const radio = 30 * 10 ** t;
  const total = pelota.texture.frameTotal - 1;
  pelota.setVisible(true).setAngle(0).setFrame(Math.floor(t * 2 * total) % total)
    .setPosition(horizontal(x, lado), y).setScale(radio / radioTextura);
}

export function actualizarPase(escena, indice, transcurrido) {
  const { jugador, fondo, lado, pelota, cesped, sombraJugador, sombraPelota } = escena;
  const pose = poses[indice];
  const ms = pose.ms + transcurrido;
  if (cesped.visible) {
    cesped.setVisible(false);
    sombraJugador.setVisible(false);
    sombraPelota.setVisible(false);
    pelota.setTexture('pelotaAerea');
  }
  if (ms >= corte) return mostrarVuelo(escena, (ms - corte) / vuelo);

  // Contrapicado con la tribuna en diagonal. Al caer, el cuerpo sigue
  // hacia la izquierda del plano mientras la pelota ya salió del cuadro.
  fondo.setAngle(10 * lado).setDisplaySize(1120, 840)
    .setPosition(horizontal(400 - 28 * ms / corte, lado), 318);
  const desplazamiento = indice === poses.length - 1 ? transcurrido * 0.16 : 0;
  jugador.setPosition(horizontal(pose.x - desplazamiento, lado), pose.y).setScale(1.42);

  const salida = ms - contacto;
  pelota.setVisible(salida < 225);
  if (!pelota.visible) return;
  pelota.setFrame(Math.floor(ms / 42) % (pelota.texture.frameTotal - 1));
  if (salida < 0) {
    const paso = Phaser.Math.SmoothStep(ms, 0, contacto);
    pelota.setPosition(horizontal(433 - 38 * paso, lado), 514 + 95 * paso)
      .setScale((51 + 5 * paso) / radioTextura);
    return;
  }

  // El cambio de dibujo lleva el botín y la pelota juntos al punto de
  // contacto. A partir de ahí la pelota se adelanta a la pierna extendida.
  const t = salida / 225;
  const x = 597 + 435 * t;
  const y = 473 - 560 * t + 90 * t * t;
  const estiramiento = 0.16 * (1 - t);
  const escala = (56 + 16 * t) / radioTextura;
  pelota.setPosition(horizontal(x, lado), y)
    .setScale(escala * (1 + estiramiento), escala * (1 - estiramiento))
    .setAngle(-32 * (1 - t) * lado);
}
