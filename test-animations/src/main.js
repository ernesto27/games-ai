import Phaser from 'phaser';

// ─── Jugadores y sus animaciones ──────────────────────────────────────────
// Los selectores de la página se llenan solos a partir de este objeto.
// Para agregar un jugador o una animación, solo sumá una entrada acá.
//
// Cada animación:
//   archivo, frameWidth, frameHeight → spritesheet (6 cuadros en una fila)
//   fps, loop, pausaEntreRepeticiones (ms), duracionCuadro { índice: ms extra }
//   pelota: lista con la posición de la pelota en cada cuadro, relativa a los pies
//           { dx, dy, escala } o null si no está. Sin "pelota" = viene dibujada en el sprite.
//   pelotaFija: { dx, dy, escala, giraPorSegundo } = pelota aparte quieta girando.
const JUGADORES = {
  francescoli: {
    nombre: 'Francescoli (9)',
    animaciones: {
      correr: {
        nombre: 'Correr',
        // por ahora: la pelota viene dibujada dentro de cada cuadro del sprite
        archivo: 'assets/francescoli_correr_v2.png',
        frameWidth: 420,
        frameHeight: 672,
        fps: 8,
        loop: true,
      },
      tiro: {
        nombre: 'Tiro',
        archivo: 'assets/francescoli_tiro.png',
        frameWidth: 420,
        frameHeight: 672,
        fps: 8,
        loop: true,
        pausaEntreRepeticiones: 800,
        // duración extra (ms) de algunos cuadros: preparación lenta, impacto rápido
        duracionCuadro: { 0: 200, 1: 160, 2: 80, 5: 300 },
        pelota: [
          { dx: -76, dy: -74, escala: 0.92 },   // 1 preparación
          { dx: -82, dy: -74, escala: 0.92 },   // 2 carga
          { dx: -96, dy: -73, escala: 0.92 },   // 3 contacto
          { dx: -86, dy: -432, escala: 0.93 },  // 4 sale
          { dx: -89, dy: -570, escala: 1.46 },  // 5 se acerca a cámara
          null,                                  // 6 ya salió de cuadro
        ],
      },
    },
  },
  salas: {
    nombre: 'Salas (7)',
    animaciones: {
      correr: {
        nombre: 'Correr',
        archivo: 'assets/salas_correr.png', // pelota dibujada en el sprite
        frameWidth: 420,
        frameHeight: 672,
        fps: 8,
        loop: true,
      },
    },
  },
};

const clave = (jugador, tipo) => `${jugador}_${tipo}`;

// Tamaño de los jugadores en pantalla (1 = tamaño original del dibujo)
const ESCALA = 1.25;

class AnimScene extends Phaser.Scene {
  constructor() {
    super('anim');
  }

  preload() {
    for (const [j, jug] of Object.entries(JUGADORES)) {
      for (const [t, a] of Object.entries(jug.animaciones)) {
        this.load.spritesheet(clave(j, t), a.archivo, { frameWidth: a.frameWidth, frameHeight: a.frameHeight });
      }
    }
    this.load.image('pelota', 'assets/pelota.png');
  }

  create() {
    for (const [j, jug] of Object.entries(JUGADORES)) {
      for (const [t, a] of Object.entries(jug.animaciones)) {
        const key = clave(j, t);
        const cuadros = this.textures.get(key).frameTotal - 1; // sin el frame "__BASE"
        const frames = this.anims.generateFrameNumbers(key, { start: 0, end: cuadros - 1 })
          .map((f, i) => ({ ...f, duration: a.duracionCuadro?.[i] ?? 0 }));
        this.anims.create({
          key,
          frames,
          frameRate: a.fps,
          repeat: a.loop ? -1 : 0,
          repeatDelay: a.pausaEntreRepeticiones ?? 0,
        });
      }
    }

    const { width, height } = this.scale;
    // Jugador anclado en los pies (0.5, 1)
    this.jugador = this.add.sprite(width / 2, height - 12, clave('francescoli', 'correr'))
      .setOrigin(0.5, 1)
      .setScale(ESCALA);
    this.pelota = this.add.image(0, 0, 'pelota').setVisible(false);

    // Sincroniza la pelota con el cuadro actual de la animación
    const sync = (anim, frame) => this.colocarPelota(frame.index - 1);
    this.jugador.on('animationstart', sync);
    this.jugador.on('animationupdate', sync);
    this.jugador.on('animationrepeat', sync);

    actualizar(); // muestra lo que está elegido en los selectores de la página
  }

  mostrar(jugador, tipo, espejo = false) {
    if (!this.jugador) return; // todavía cargando: create() lo llama al terminar
    this.actual = JUGADORES[jugador].animaciones[tipo];
    // Espejo: da vuelta el dibujo y la posición horizontal de la pelota
    this.lado = espejo ? -1 : 1;
    this.jugador.setFlipX(espejo);
    this.pelota.setFlipX(espejo);
    const a = this.actual;
    this.tweens.killTweensOf(this.pelota);
    this.pelota.setAngle(0).setAlpha(1).setVisible(false); // se muestra solo si la animación la usa

    if (a.pelotaFija) {
      const p = a.pelotaFija;
      this.pelota.setPosition(this.jugador.x + p.dx * ESCALA * this.lado, this.jugador.y + p.dy * ESCALA)
        .setScale(p.escala * ESCALA).setVisible(true);
      this.tweens.add({ targets: this.pelota, angle: 360 * this.lado, duration: 1000 / p.giraPorSegundo, repeat: -1 });
    }
    this.jugador.play(clave(jugador, tipo));
  }

  colocarPelota(i) {
    const a = this.actual;
    if (!a?.pelota) return; // pelota dibujada en el sprite, o pelota fija
    const p = a.pelota[i];
    this.tweens.killTweensOf(this.pelota);
    if (p) {
      this.pelota
        .setVisible(true).setAlpha(1)
        .setPosition(this.jugador.x + p.dx * ESCALA * this.lado, this.jugador.y + p.dy * ESCALA)
        .setScale(p.escala * ESCALA)
        .setAngle(i >= 3 ? i * 70 * this.lado : 0); // gira recién después del contacto
    } else {
      // Sin posición en este cuadro: sigue su trayectoria hacia arriba y desaparece
      this.tweens.add({
        targets: this.pelota,
        y: this.pelota.y - 250 * ESCALA, scale: this.pelota.scale * 1.6, angle: `+=${140 * this.lado}`, alpha: 0,
        duration: 250, ease: 'Quad.Out',
      });
    }
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 800,
  height: 820,
  backgroundColor: '#2f86d6', // fondo azul (cambiá el color acá)
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [AnimScene],
});

// ─── Selectores de la página ──────────────────────────────────────────────
const selJugador = document.getElementById('jugador');
const selTipo = document.getElementById('tipo');
const selDireccion = document.getElementById('direccion');

for (const [j, jug] of Object.entries(JUGADORES)) {
  selJugador.add(new Option(jug.nombre, j));
}

// Llena el selector de animación con las que tiene el jugador elegido
function llenarTipos() {
  const anterior = selTipo.value;
  selTipo.innerHTML = '';
  for (const [t, a] of Object.entries(JUGADORES[selJugador.value].animaciones)) {
    selTipo.add(new Option(a.nombre, t));
  }
  if ([...selTipo.options].some((o) => o.value === anterior)) selTipo.value = anterior;
}

const escena = () => game.scene.getScene('anim');
const actualizar = () =>
  escena().mostrar(selJugador.value, selTipo.value, selDireccion.value === 'espejo');

llenarTipos();
selJugador.addEventListener('change', () => { llenarTipos(); actualizar(); });
selTipo.addEventListener('change', actualizar);
selDireccion.addEventListener('change', actualizar);

