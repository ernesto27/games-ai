function fondoVuelo(g, ms, x) {
  g.fillGradientStyle(0x388fc5, 0x97cee1, 0x91dbb2, 0x36b599).fillRect(0, 0, 800, 600);
  for (let i = 0; i < 140; i++) {
    const y = i * 83 % 600;
    const inicio = (i * 137 + ms * (1 + i % 4 * 0.4)) % 1350 - 550;
    g.lineStyle(1 + i % 9, i % 3 ? 0xffffff : 0x123963, 0.15)
      .lineBetween(x(inicio), y, x(inicio + 300 + i % 7 * 40), y - 12);
  }
}

export function impacto(g, x, golpeX, golpeY) {
  for (let i = 0; i < 28; i++) {
    const angulo = i * Math.PI / 14;
    const radio = 145 + i * 71 % 230;
    const dx = Math.cos(angulo);
    const dy = Math.sin(angulo);
    g.lineStyle(1 + i % 3, 0x102039, 0.7)
      .lineBetween(x(golpeX + dx * radio), golpeY + dy * radio,
        x(golpeX + dx * 760), golpeY + dy * 760);
  }
}

export function primerPlano(jugador, cesped, ms, x) {
  fondoVuelo(cesped, ms, x);
  const barrido = Math.max(0, 1 - ms / 820) ** 1.4;
  jugador.setScale(1.95).setPosition(x(315 + 1130 * barrido), 1080 + 35 * barrido);
}
