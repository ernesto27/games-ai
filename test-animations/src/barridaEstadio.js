// Desde 37:54,30. El plano previo del atacante queda fuera de la barrida.
const carrera = [0, 2, 1, 2, 0, 2, 1, 2];
const salto = [
  // duración, centro horizontal, altura del borde inferior
  { ms: 155, x: 181, y: 543 },
  { ms: 165, x: 223, y: 543 },
  { ms: 120, x: 290, y: 522 },
  { ms: 110, x: 348, y: 493 },
  { x: 413, y: 523 },
];
const deslizamiento = 1150;

// Cada fila tiene su propia resolución para conservar el detalle del botín.
export function cuadrosBarrida(textura) {
  for (let i = 0; i < 3; i++) textura.add(i, 0, i * 576, 0, 576, 576);
  for (let i = 0; i < 4; i++) textura.add(i + 3, 0, i * 432, 576, 432, 420);
  textura.add(7, 0, 0, 996, 1728, 864);
  const cuadro = (frame, duration) => ({ key: textura.key, frame, duration });
  return [
    ...carrera.map(i => cuadro(i, 125)),
    ...salto.slice(0, -1).map(({ ms }, i) => cuadro(3 + i, ms)),
    cuadro(7, deslizamiento),
  ];
}

// Ráfagas diagonales en la carrera y horizontales al deslizar sobre el pasto.
function fondoVelocidad(g, ms, lado, pasto) {
  const arriba = pasto ? 0x256726 : 0x398aca;
  const abajo = pasto ? 0x75ae22 : 0xc8eac6;
  g.fillGradientStyle(arriba, arriba, abajo, abajo).fillRect(0, 0, 800, 600);
  const pendiente = pasto ? 0 : 0.56;
  for (let i = 0; i < 96; i++) {
    const x = (i * 137 + ms * (0.8 + (i % 7) * 0.21)) % 1350 - 500;
    const largo = 70 + (i * 113) % 420;
    const y = (i * 79) % (pasto ? 600 : 1080) + (x - 800) * pendiente;
    const inicio = lado > 0 ? 800 - x : x;
    g.lineStyle(1 + i % 9, i % 2 ? 0xffffff : 0x082b43, 0.06 + (i % 5) * 0.022)
      .lineBetween(inicio, y, inicio - lado * largo, y + largo * pendiente);
  }
}

export function actualizarBarrida(escena) {
  const { jugador, pelota, fondo, cesped, sombraJugador, sombraPelota, lado } = escena;
  const { currentFrame, accumulator } = jugador.anims;
  const indice = currentFrame.index - 1;
  const horizontal = x => lado > 0 ? x : 800 - x;
  const planoGeneral = currentFrame.textureFrame >= 3 && currentFrame.textureFrame < 7;
  pelota.setVisible(false);
  sombraPelota.setVisible(false);
  fondo.setVisible(planoGeneral);
  sombraJugador.setVisible(planoGeneral);
  cesped.clear().setVisible(!planoGeneral);

  if (indice < carrera.length) {
    const ms = indice * currentFrame.duration + accumulator;
    fondoVelocidad(cesped, ms, lado, false);
    const fase = ms * Math.PI / 250;
    jugador.setScale(1.20).setPosition(horizontal(325 + 10 * Math.sin(fase)), 724 - 10 * Math.cos(2 * fase));
  } else if (planoGeneral) {
    const i = indice - carrera.length;
    const desde = salto[i];
    const hasta = salto[i + 1];
    const t = accumulator / desde.ms;
    const x = desde.x + (hasta.x - desde.x) * t;
    const y = desde.y + (hasta.y - desde.y) * t;
    jugador.setScale(0.94).setPosition(horizontal(x), y);
    sombraJugador.setPosition(horizontal(x), 534).setScale(1 + i * 0.14, 0.7).setAlpha(i < 2 ? 0.85 : 0.45);
  } else {
    // El recorrido empieza en los tapones y frena al llegar a la mirada.
    const t = Math.min(1, accumulator / deslizamiento);
    const avance = t < 0.8 ? t : 0.9 - 2.5 * (1 - t) ** 2;
    fondoVelocidad(cesped, accumulator, lado, true);
    jugador.setScale(0.82).setPosition(horizontal(-103 + 864 * avance), 584 + 66 * avance);
  }
}
