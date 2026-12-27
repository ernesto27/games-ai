// Cámara frontal, desde el arco. El pie de apoyo está centrado en la plancha.
export const duracionesPenal = [670, 240, 230, 500];

export function actualizarPenal({ jugador, pelota, lado, cesped, sombraJugador, sombraPelota }) {
  const anim = jugador.anims;
  const cuadro = anim.currentFrame.index - 1;
  const salto = cuadro === 3;
  const apoyo = 400 + 113 * lado;
  const escala = 0.89;
  const suelo = 558;
  cesped.setVisible(false);
  jugador.setScale(escala).setPosition(apoyo, suelo + (cuadro === 2 ? 6 : 15) * escala);
  sombraJugador.setPosition(apoyo, suelo).setScale(salto ? 0.72 : 0.94, 0.8)
    .setAlpha(salto ? 0.46 : 1);

  // La pelota queda en el punto penal hasta que termina la pose de contacto.
  const ms = cuadro < 2 ? 0 : anim.accumulator + (salto ? duracionesPenal[2] : 0);
  const vuelo = Math.min(ms / 620, 1);
  const radio = 39 + 54 * vuelo + 163 * vuelo ** 3;
  const x = apoyo + lado * (-144 + 225 * vuelo);
  const y = suelo - 39 - 810 * vuelo;
  if (pelota.texture.key !== 'pelotaAerea') pelota.setTexture('pelotaAerea');
  pelota.setFrame(Math.floor(ms / 35) % (pelota.texture.frameTotal - 1))
    .setPosition(x, y).setScale(radio / 238);
  sombraPelota.setPosition(x, suelo).setScale(1.08, 0.84)
    .setAlpha(Math.max(0, 1 - ms / 120));
}
