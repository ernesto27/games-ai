import Phaser from 'phaser';
import { actualizarConduccion, crearCesped } from './conduccion.js';
import { actualizarAreaPase, duracionesPase } from './paseEstadio.js';
import { actualizarEsquina, duracionesEsquina } from './esquina.js';
import { actualizarDisparo, duracionesDisparo } from './disparoEstadio.js';
import { actualizarDrive, cuadrosDrive } from './driveShot.js';
import { actualizarPenal, duracionesPenal } from './penal.js';
import { actualizarBarrida, cuadrosBarrida } from './barridaEstadio.js';
import { actualizarIntercepcion, duracionesIntercepcion } from './intercepcion.js';
import { actualizarFestejo, duracionesFestejo } from './festejo.js';
import { actualizarCabezazo, duracionesCabezazo } from './cabezazo.js';
import { actualizarPrevia, esperaPenal, penalArquero } from './previaArquero.js';
import { actualizarPuno, duracionesPuno } from './puno.js';
import { actualizarCatch, duracionesCatch } from './catch.js';
import { actualizarSaque, duracionesSaque } from './saque.js';
import { actualizarGol } from './gol.js';

const ESTADIO = { fondo: 'assets/estadio_monumental.webp', alto: 600, escala: 1 };
const ESQUINA = {
  nombre: 'Tiro de esquina',
  frameWidth: 512,
  frameHeight: 512,
  fps: 10,
  loop: true,
  escenario: ESTADIO,
  duracionCuadro: duracionesEsquina,
  actualizarEscenario: actualizarEsquina,
};
const CONDUCCION = {
  nombre: 'Conducción en estadio',
  frameWidth: 432,
  frameHeight: 608,
  fps: 10,
  loop: true,
  escenario: ESTADIO,
};
const PASE_ESTADIO = {
  nombre: 'Pase en estadio',
  frameWidth: 512,
  frameHeight: 512,
  fps: 10,
  loop: true,
  escenario: ESTADIO,
  ciclosCarrera: 2,
  duracionCuadro: duracionesPase,
};

const AREA_PASE = {
  nombre: 'Área – Pase',
  frameWidth: 464,
  frameHeight: 608,
  fps: 0.5,
  loop: true,
  escenario: ESTADIO,
  actualizarEscenario: actualizarAreaPase,
};

const REGATE = {
  nombre: 'Regate',
  frameWidth: 608,
  frameHeight: 672,
  fps: 12,
  loop: true,
  pausaEntreRepeticiones: 480,
  interpolarPelota: true,
  pelota: [
    { dx: 0, dy: -62, escala: 0.63, angulo: 0 },
    { dx: 12, dy: -63, escala: 0.64, angulo: 12 },
    { dx: 55, dy: -143, escala: 0.66, angulo: 32 },
    { dx: 87, dy: -130, escala: 0.67, angulo: 56 },
    { dx: 118, dy: -92, escala: 0.68, angulo: 83 },
    { dx: 165, dy: -65, escala: 0.70, angulo: 122 },
    { dx: 119, dy: -66, escala: 0.72, angulo: 101 },
    { dx: -47, dy: -68, escala: 0.73, angulo: 30 },
    { dx: -149, dy: -68, escala: 0.75, angulo: -42 },
    { dx: -152, dy: -70, escala: 0.78, angulo: -59 },
    { dx: -87, dy: -76, escala: 0.82, angulo: -83 },
    { dx: -37, dy: -72, escala: 0.85, angulo: -104 },
  ],
};
const DISPARO = {
  nombre: 'Disparo en estadio',
  frameWidth: 624,
  frameHeight: 624,
  fps: 12,
  loop: true,
  escenario: ESTADIO,
  duracionCuadro: duracionesDisparo,
  actualizarEscenario: actualizarDisparo,
};
const INTERCEPCION = {
  nombre: 'Interceptar pase',
  frameWidth: 704,
  frameHeight: 704,
  fps: 2,
  loop: true,
  escenario: ESTADIO,
  duracionCuadro: duracionesIntercepcion,
  actualizarEscenario: actualizarIntercepcion,
};
const CABEZAZO = {
  nombre: 'Cabezazo',
  frameWidth: 656,
  frameHeight: 632,
  fps: 10,
  loop: true,
  escenario: ESTADIO,
  impulso: 'interceptarPase',
  duracionCuadro: duracionesCabezazo,
  actualizarEscenario: actualizarCabezazo,
};
const BARRIDA = {
  nombre: 'Barrida en estadio',
  crearCuadros: cuadrosBarrida,
  fps: 10,
  loop: true,
  escenario: ESTADIO,
  actualizarEscenario: actualizarBarrida,
};
const FESTEJO = {
  nombre: 'Festejo de gol',
  frameWidth: 512,
  frameHeight: 512,
  fps: 10,
  loop: true,
  escenario: ESTADIO,
  duracionCuadro: duracionesFestejo,
  actualizarEscenario: actualizarFestejo,
};

const RECEPCION = {
  nombre: 'Recepción de pase',
  frameWidth: 420,
  frameHeight: 672,
  fps: 8,
  loop: true,
  pausaEntreRepeticiones: 650,
  interpolarPelota: true,
  pelota: [
    { dx: -266, dy: -473, escala: 0.81, angulo: 0 },   // llega el pase
    { dx: -151, dy: -380, escala: 0.81, angulo: 32 },  // sube la rodilla
    { dx: -63, dy: -366, escala: 0.81, angulo: 70 },  // contacto con el empeine
    { dx: -76, dy: -250, escala: 0.81, angulo: 96 },  // acompaña la caída
    { dx: -107, dy: -135, escala: 0.81, angulo: 124 },   // la pelota baja al césped
    { dx: -61, dy: -53, escala: 0.81, angulo: 138 },   // queda a distancia de control
  ],
};

function animacionesBoca(carpeta) {
  const carrera = { ...CONDUCCION, archivo: `assets/boca/${carpeta}/correr-2000.webp` };
  return {
    regate: {
      ...REGATE,
      archivo: `assets/boca/${carpeta}/regate-2000.webp`,
    },
    esquina: {
      ...ESQUINA,
      archivo: `assets/boca/${carpeta}/esquina-2000.webp`,
      apoyoX: [257, 256, 253, 254, 275, 271],
      alturaSprite: 448,
    },
    disparoEstadio: {
      ...DISPARO,
      archivo: `assets/boca/${carpeta}/disparo-2000.webp`,
    },
    interceptarPase: {
      ...INTERCEPCION,
      archivo: `assets/boca/${carpeta}/intercepcion-2000.webp`,
    },
    cabezazo: {
      ...CABEZAZO,
      archivo: `assets/boca/${carpeta}/cabezazo-2000.webp`,
    },
    barridaEstadio: {
      ...BARRIDA,
      archivo: `assets/boca/${carpeta}/barrida-2000.webp`,
    },
    festejo: {
      ...FESTEJO,
      archivo: `assets/boca/${carpeta}/festejo-2000.webp`,
      colores: [0x0849bd, 0xffcf14],
    },
    paseEstadio: {
      ...PASE_ESTADIO,
      archivo: `assets/boca/${carpeta}/pase-2000.webp`,
    },
    'area-pase': {
      ...AREA_PASE,
      archivo: `assets/boca/${carpeta}/area-pase-2000.webp`,
    },
    correr: {
      ...carrera,
      nombre: 'Correr',
      reutiliza: 'conduccion',
      sinPelota: true,
    },
    conduccion: carrera,
    recepcion: {
      ...RECEPCION,
      archivo: `assets/boca/${carpeta}/recepcion-2000.webp`,
    },
  };
}

function animacionesArquero(carpeta, id) {
  const posturaPenal = {
    archivo: `assets/${carpeta}/${id}_penal_1h09m20.webp`,
    frameWidth: 768,
    frameHeight: 832,
    fps: 1,
    loop: true,
    escenario: ESTADIO,
  };
  const atajadaPenal = (direccion, destino) => ({
    nombre: `Penal · ${direccion}`,
    archivo: `assets/${carpeta}/${id}_penal_${direccion}_1h09m47.webp`,
    frameWidth: 832,
    frameHeight: 832,
    fps: 1,
    loop: true,
    escenario: ESTADIO,
    actualizarEscenario: (escena, tiempo) => penalArquero(escena, tiempo, destino),
  });
  return {
    previa: {
      nombre: 'Previa de la atajada',
      archivo: `assets/${carpeta}/${id}_previa_1h20m37.webp`,
      frameWidth: 1120,
      frameHeight: 896,
      fps: 2,
      duracionCuadro: [500, 1000],
      loop: true,
      escenario: ESTADIO,
      actualizarEscenario: actualizarPrevia,
    },
    penal: {
      ...posturaPenal,
      nombre: 'Espera de penal',
      actualizarEscenario: esperaPenal,
    },
    penalDerecha: atajadaPenal('derecha', 1),
    penalCentro: {
      ...posturaPenal,
      nombre: 'Penal · centro',
      reutiliza: 'penal',
      actualizarEscenario: (escena, tiempo) => penalArquero(escena, tiempo, 0),
    },
    penalIzquierda: atajadaPenal('izquierda', -1),
    puno: {
      nombre: 'Volada y despeje de puño',
      archivo: `assets/${carpeta}/${id}_puno_1h20m42.webp`,
      frameWidth: 724,
      frameHeight: 724,
      fps: 2,
      duracionCuadro: duracionesPuno,
      loop: true,
      escenario: ESTADIO,
      actualizarEscenario: actualizarPuno,
    },
    catch: {
      nombre: 'Volada y atajada a dos manos',
      archivo: `assets/${carpeta}/${id}_catch_1h25m07.webp`,
      frameWidth: 887,
      frameHeight: 887,
      impulso: 'puno',
      fps: 2,
      duracionCuadro: duracionesCatch,
      loop: true,
      escenario: ESTADIO,
      actualizarEscenario: actualizarCatch,
    },
    saque: {
      nombre: 'Saque de arquero',
      archivo: `assets/${carpeta}/${id}_saque_1h25m11.webp`,
      frameWidth: 418,
      frameHeight: 634,
      fps: 10,
      duracionCuadro: duracionesSaque,
      loop: true,
      escenario: ESTADIO,
      actualizarEscenario: actualizarSaque,
    },
    gol: {
      nombre: 'Gol recibido',
      archivo: `assets/${carpeta}/${id}_gol_38m59.webp`,
      frameWidth: 1774,
      frameHeight: 887,
      impulso: 'puno',
      fps: 2,
      duracionCuadro: [420, 2350],
      loop: true,
      escenario: ESTADIO,
      actualizarEscenario: actualizarGol,
    },
  };
}

// ─── Jugadores y sus animaciones ──────────────────────────────────────────
// Los selectores de la página se llenan solos a partir de este objeto.
// Para agregar un jugador o una animación, solo sumá una entrada acá.
//
// Cada animación:
//   archivo, frameWidth, frameHeight → spritesheet de cuadros consecutivos
//   fps, loop, pausaEntreRepeticiones (ms), duracionCuadro { índice: duración en ms }
//   pelota: lista con la posición de la pelota en cada cuadro, relativa a los pies
//           { dx, dy, escala, angulo } o null si no está. Sin "pelota" = viene dibujada en el sprite.
//   interpolarPelota: mueve la pelota entre las posiciones de cuadros consecutivos.
//   pelotaFija: { dx, dy, escala, giraPorSegundo } = pelota aparte quieta girando.
//   planoDetalle: { entrada, salida, zoom } usa índices de cuadro desde cero.
//   escenario: { fondo, alto, escala } para un encuadre con fondo y sombras.
//   actualizarEscenario: controla jugador, fondo y pelota en lugar de la conducción.
//   ciclosCarrera: repeticiones de la carrera antes de la acción.
//   impulso: animación de la que se reutiliza el primer cuadro para saltar.
//   reutiliza: usa la misma animación de Phaser para otra opción del visor.
const JUGADORES = {
  riquelme: {
    nombre: 'Riquelme (10)',
    lado: -1,
    animaciones: animacionesBoca('riquelme'),
  },
  palermo: {
    nombre: 'Palermo (9)',
    lado: -1,
    animaciones: animacionesBoca('palermo'),
  },
  francescoli: {
    nombre: 'Francescoli (9)',
    animaciones: {
      esquina: {
        ...ESQUINA,
        archivo: 'assets/francescoli/francescoli_tiro_esquina_42m49.webp',
        apoyoX: [252, 255, 258, 258, 235, 239],
        alturaSprite: 457,
      },
      cabezazo: {
        ...CABEZAZO,
        archivo: 'assets/francescoli/francescoli_cabezazo_1h12m04.webp',
      },
      festejo: {
        ...FESTEJO,
        archivo: 'assets/francescoli/francescoli_festejo.webp',
      },
      interceptarPase: {
        ...INTERCEPCION,
        archivo: 'assets/francescoli/francescoli_intercepcion_38m26.webp',
      },
      barridaEstadio: {
        ...BARRIDA,
        archivo: 'assets/francescoli/francescoli_barrida_estadio.webp',
      },
      disparoEstadio: {
        ...DISPARO,
        archivo: 'assets/francescoli/francescoli_disparo_1h10m32.webp',
      },
      driveShot: {
        nombre: 'Drive Shot',
        archivo: 'assets/francescoli/francescoli_drive_detalles.webp',
        crearCuadros: cuadrosDrive,
        requiere: 'disparoEstadio',
        fps: 12,
        loop: true,
        escenario: ESTADIO,
        actualizarEscenario: actualizarDrive,
      },
      paseEstadio: {
        ...PASE_ESTADIO,
        archivo: 'assets/francescoli/francescoli_pase_38m48.webp',
      },
      'area-pase': {
        ...AREA_PASE,
        archivo: 'assets/francescoli/francescoli_area-pase_38m50.webp',
      },
      conduccion: {
        ...CONDUCCION,
        archivo: 'assets/francescoli/francescoli_conduccion_37m45.webp',
      },
      regate: {
        ...REGATE,
        archivo: 'assets/francescoli/francescoli_regate_37m57_delgado.webp',
      },
      barrida: {
        nombre: 'Barrida',
        archivo: 'assets/francescoli/francescoli_barrida_37m55_extendida.webp',
        frameWidth: 640,
        frameHeight: 672,
        fps: 10,
        loop: true,
        pausaEntreRepeticiones: 550,
      },
      pase: {
        nombre: 'Pase',
        archivo: 'assets/francescoli/francescoli_pase_37m41_v2.webp',
        frameWidth: 576,
        frameHeight: 672,
        fps: 8,
        loop: true,
        pausaEntreRepeticiones: 550,
        interpolarPelota: true,
        pelota: [
          { dx: 43, dy: -63, escala: 0.64, angulo: 0 },
          { dx: 51, dy: -64, escala: 0.64, angulo: 12 },
          { dx: 168, dy: -144, escala: 0.73, angulo: 78 },
          { dx: 260, dy: -323, escala: 0.82, angulo: 139 },
          { dx: 380, dy: -425, escala: 0.84, angulo: 205 },
          { dx: 480, dy: -475, escala: 0.85, angulo: 273 },
        ],
      },
      correr: {
        nombre: 'Correr',
        // por ahora: la pelota viene dibujada dentro de cada cuadro del sprite
        archivo: 'assets/francescoli/francescoli_correr_v2.png',
        frameWidth: 420,
        frameHeight: 672,
        fps: 8,
        loop: true,
      },
      tiro: {
        nombre: 'Tiro',
        archivo: 'assets/francescoli/francescoli_tiro.png',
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
      recepcion: {
        ...RECEPCION,
        archivo: 'assets/francescoli/francescoli_recepcion_44m06.webp',
      },
      penal: {
        nombre: 'Tiro penal',
        archivo: 'assets/francescoli/francescoli_penal_1h09m45.webp',
        frameWidth: 624,
        frameHeight: 624,
        fps: 12,
        loop: true,
        escenario: ESTADIO,
        duracionCuadro: duracionesPenal,
        actualizarEscenario: actualizarPenal,
      },
    },
  },
  salas: {
    nombre: 'Salas (7)',
    animaciones: {
      esquina: {
        ...ESQUINA,
        archivo: 'assets/salas/esquina.webp',
        apoyoX: [252, 256, 259, 262, 238, 244],
        alturaSprite: 457,
      },
      cabezazo: { ...CABEZAZO, archivo: 'assets/salas/cabezazo.webp' },
      festejo: { ...FESTEJO, archivo: 'assets/salas/festejo.webp' },
      interceptarPase: { ...INTERCEPCION, archivo: 'assets/salas/intercepcion.webp' },
      barridaEstadio: { ...BARRIDA, archivo: 'assets/salas/barrida.webp' },
      disparoEstadio: { ...DISPARO, archivo: 'assets/salas/disparo.webp' },
      paseEstadio: { ...PASE_ESTADIO, archivo: 'assets/salas/pase.webp' },
      conduccion: { ...CONDUCCION, archivo: 'assets/salas/conduccion.webp' },
      regate: { ...REGATE, archivo: 'assets/salas/regate.webp' },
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
  burgos: {
    nombre: 'Burgos',
    animaciones: animacionesArquero('burgos', 'burgos'),
  },
  cordoba: {
    nombre: 'Óscar Córdoba',
    animaciones: animacionesArquero('boca/cordoba', 'cordoba'),
  },
  castrilli: {
    nombre: 'Javier Castrilli (árbitro)',
    animaciones: {
      video: {
        nombre: 'Reloj y silbato (34:46–34:48)',
        archivo: 'assets/castrilli/castrilli_silbato_34m46.webp',
        primerPlano: true,
        frameWidth: 624,
        frameHeight: 504,
        fps: 0.5,
        loop: true,
      },
      reloj: {
        nombre: 'Mirar el reloj (ocre)',
        archivo: 'assets/castrilli/castrilli_reloj_34m46_v2.webp',
        frameWidth: 512,
        frameHeight: 512,
        fps: 1,
        loop: true,
      },
    },
  },
};

// Estas hojas comparten el formato y los tiempos de las secuencias de Francescoli.
const archivosRiver = {
  esquina: 'esquina',
  cabezazo: 'cabezazo',
  festejo: 'festejo',
  interceptarPase: 'intercepcion',
  barridaEstadio: 'barrida_estadio',
  disparoEstadio: 'disparo',
  paseEstadio: 'pase_estadio',
  'area-pase': 'area-pase',
  conduccion: 'conduccion',
  regate: 'regate',
  barrida: 'barrida',
  pase: 'pase',
  correr: 'correr',
  tiro: 'tiro',
  recepcion: 'recepcion',
  penal: 'penal',
};
function animacionesRiver(carpeta, base = JUGADORES.francescoli.animaciones) {
  return Object.fromEntries(Object.entries(archivosRiver).map(([tipo, archivo]) => [
    tipo,
    { ...base[tipo], archivo: `assets/${carpeta}/${archivo}.webp` },
  ]));
}

// Conserva los apoyos y colores de Boca, con una hoja propia para correr.
function animacionesBocaCompletas(carpeta) {
  return animacionesRiver(`boca/${carpeta}`, {
    ...JUGADORES.francescoli.animaciones,
    ...animacionesBoca(carpeta),
    correr: JUGADORES.francescoli.animaciones.correr,
  });
}

JUGADORES.schelotto = {
  nombre: 'Barros Schelotto (7)',
  lado: -1,
  animaciones: animacionesBocaCompletas('schelotto'),
};
JUGADORES.ibarra = {
  nombre: 'Ibarra (4)',
  lado: -1,
  animaciones: animacionesBocaCompletas('ibarra'),
};
JUGADORES.bermudez = {
  nombre: 'Bermúdez (2)',
  lado: -1,
  animaciones: animacionesBocaCompletas('bermudez'),
};
JUGADORES.arruabarrena = {
  nombre: 'Arruabarrena (3)',
  lado: -1,
  animaciones: animacionesBocaCompletas('arruabarrena'),
};
JUGADORES.samuel = {
  nombre: 'Samuel (6)',
  lado: -1,
  animaciones: animacionesBocaCompletas('samuel'),
};
JUGADORES.battaglia = {
  nombre: 'Battaglia (8)',
  lado: -1,
  animaciones: animacionesBocaCompletas('battaglia'),
};
JUGADORES.serna = {
  nombre: 'Serna (5)',
  lado: -1,
  animaciones: animacionesBocaCompletas('serna'),
};
JUGADORES.basualdo = {
  nombre: 'Basualdo (11)',
  lado: -1,
  animaciones: animacionesBocaCompletas('basualdo'),
};

JUGADORES.gallardo = {
  nombre: 'Gallardo (10)',
  animaciones: animacionesRiver('gallardo'),
};
JUGADORES.diaz = {
  nombre: 'Díaz (4)',
  animaciones: animacionesRiver('diaz'),
};
JUGADORES.sorin = {
  nombre: 'Sorín (3)',
  animaciones: animacionesRiver('sorin'),
};
JUGADORES.ayala = {
  nombre: 'Ayala (2)',
  animaciones: animacionesRiver('ayala'),
};
JUGADORES.berizzo = {
  nombre: 'Berizzo (6)',
  animaciones: animacionesRiver('berizzo'),
};
JUGADORES.monserrat = {
  nombre: 'Monserrat (8)',
  animaciones: animacionesRiver('monserrat'),
};
JUGADORES.berti = {
  nombre: 'Berti (11)',
  animaciones: animacionesRiver('berti'),
};
JUGADORES.astrada = {
  nombre: 'Astrada (5)',
  animaciones: animacionesRiver('astrada'),
};

// Vite enumera los archivos sin descargarlos. La precarga y los selectores
// usan el mismo catálogo, incluso si se quita o se repone un sprite.
const archivos = new Set(Object.keys(import.meta.glob('/public/assets/**/*.{png,webp}')));
const existe = archivo => archivos.has(`/public/${archivo}`);
for (const [id, { animaciones }] of Object.entries(JUGADORES)) {
  const tieneConduccion = existe(animaciones.conduccion?.archivo);
  for (const [tipo, a] of Object.entries(animaciones)) {
    if (!existe(a.archivo) || (a.ciclosCarrera && !tieneConduccion)
        || (a.requiere && !existe(animaciones[a.requiere]?.archivo))
        || (a.impulso && !existe(animaciones[a.impulso]?.archivo))) {
      delete animaciones[tipo];
    }
  }
  if (!Object.keys(animaciones).length) delete JUGADORES[id];
}

const clave = (jugador, tipo) => `${jugador}_${tipo}`;

// Tamaño de los jugadores en pantalla (1 = tamaño original del dibujo)
const ESCALA = 1.25;
const ANCHO_PROBADOR = 800;
const ALTO_PROBADOR = 820;

class AnimScene extends Phaser.Scene {
  constructor() {
    super('anim');
  }

  preload() {
    for (const [j, jug] of Object.entries(JUGADORES)) {
      for (const [t, a] of Object.entries(jug.animaciones)) {
        if (a.reutiliza) continue;
        const key = clave(j, t);
        if (a.crearCuadros) this.load.image(key, a.archivo);
        else this.load.spritesheet(key, a.archivo, { frameWidth: a.frameWidth, frameHeight: a.frameHeight });
      }
    }
    this.load.image(ESTADIO.fondo, ESTADIO.fondo);
    this.load.image('pelota', 'assets/pelota.png');
    this.load.spritesheet('pelotaRodando', 'assets/pelota_rodando.webp', { frameWidth: 144, frameHeight: 144 });
    this.load.spritesheet('pelotaAerea', 'assets/pelota_aerea.webp', { frameWidth: 480, frameHeight: 480 });
  }

  create() {
    for (const [j, jug] of Object.entries(JUGADORES)) {
      for (const [t, a] of Object.entries(jug.animaciones)) {
        if (a.reutiliza) continue;
        const key = clave(j, t);
        const frames = a.crearCuadros
          ? a.crearCuadros(this.textures.get(key), clave(j, a.requiere))
          : this.anims.generateFrameNumbers(key);
        if (a.impulso) frames.unshift({ key: clave(j, a.impulso), frame: 0 });
        if (a.duracionCuadro) {
          frames.forEach((f, i) => { f.duration = a.duracionCuadro[i] ?? 0; });
        }
        if (a.ciclosCarrera) {
          const carrera = this.anims.generateFrameNumbers(clave(j, 'conduccion'));
          for (let i = 0; i < a.ciclosCarrera; i++) frames.unshift(...carrera);
        }
        this.anims.create({
          key,
          frames,
          frameRate: a.fps,
          repeat: a.loop ? -1 : 0,
          repeatDelay: a.pausaEntreRepeticiones ?? 0,
        });
      }
    }

    this.fondo = this.add.image(0, 0, '__WHITE').setVisible(false);
    this.cesped = crearCesped(this);
    this.sombraJugador = this.add.ellipse(0, 0, 148, 22, 0x172917, 0.29).setVisible(false);
    this.sombraPelota = this.add.ellipse(0, 0, 70, 18, 0x172917, 0.25).setVisible(false);

    // Jugador anclado en los pies (0.5, 1)
    this.jugador = this.add.sprite(0, 0, '__WHITE').setOrigin(0.5, 1).setDepth(1);
    this.pelota = this.add.image(0, 0, 'pelota').setVisible(false).setDepth(2);

    // El plano sigue la pelota una vez colocada en el cuadro del contacto.
    const sync = (anim, frame) => {
      const cuadro = frame.index - 1;
      this.colocarPelota(cuadro, frame.duration || anim.msPerFrame);
      this.actualizarCamara(cuadro);
    };
    this.jugador.on('animationstart', sync);
    this.jugador.on('animationupdate', sync);
    // Cambiar en el próximo update evita interrumpir la repetición dentro de Phaser.
    this.jugador.on('animationrepeat', () => {
      if (recorrido && this.time.now - this.inicioAnimacion >= 1900) this.avanzar = true;
    });

    actualizar(); // muestra lo que está elegido en los selectores de la página
  }

  encuadrarConduccion() {
    const { alto, escala, fondo } = this.actual.escenario;
    const centro = ANCHO_PROBADOR / 2;
    // El escudo y los carteles del Monumental mantienen su orientación en modo espejo.
    this.fondo.setTexture(fondo).setPosition(centro, alto / 2)
      .setDisplaySize(ANCHO_PROBADOR, alto).setAngle(0);
    this.jugador.setVisible(true).setPosition(centro - 60 * this.lado, alto - 12).setScale(escala);
    this.pelota.setTexture('pelotaRodando').setVisible(true);
    this.cesped.setVisible(true);
    this.sombraJugador.setAlpha(1).setVisible(true);
    this.sombraPelota.setAlpha(1).setVisible(true);
  }

  mostrar(jugador, tipo, espejo = false) {
    if (!this.jugador) return; // todavía cargando: create() lo llama al terminar
    const a = JUGADORES[jugador].animaciones[tipo];
    this.actual = a;
    this.avanzar = false;
    this.inicioAnimacion = this.time.now;
    // El sprite de Boca ya mira a la izquierda. La pelota y el césped
    // siguen el sentido de la carrera sin invertir el dibujo original.
    this.lado = (JUGADORES[jugador].lado ?? 1) * (espejo ? -1 : 1);
    const key = clave(jugador, a.reutiliza ?? tipo);
    const escenario = a.escenario;
    const escala = escenario?.escala ?? ESCALA;
    // En los primeros planos el brazo y el torso llegan al borde del cuadro.
    const alto = a.primerPlano ? a.frameHeight * escala : (escenario?.alto ?? ALTO_PROBADOR);
    if (this.scale.height !== alto) this.scale.setGameSize(ANCHO_PROBADOR, alto);

    this.fondo.setVisible(Boolean(escenario));
    this.cesped.setDepth(0);
    this.jugador.setFlipX(espejo);
    if (escenario) {
      this.encuadrarConduccion();
    } else {
      this.cesped.setVisible(false);
      this.sombraJugador.setVisible(false);
      this.sombraPelota.setVisible(false);
      this.jugador.setVisible(true).setPosition(ANCHO_PROBADOR / 2, a.primerPlano ? alto : alto - 12).setScale(escala);
      this.pelota.setTexture('pelota');
    }
    this.pelota.setFlipX(this.lado < 0);
    const camara = this.cameras.main;
    this.tweens.killTweensOf(camara);
    camara.stopFollow().setZoom(1).setScroll(0, 0);
    this.tweens.killTweensOf(this.pelota);
    this.pelota.setAngle(0).setAlpha(1).setVisible(Boolean(escenario));

    if (a.pelotaFija) {
      const p = a.pelotaFija;
      this.pelota.setPosition(this.jugador.x + p.dx * escala * this.lado, this.jugador.y + p.dy * escala)
        .setScale(p.escala * escala).setVisible(true);
      this.tweens.add({ targets: this.pelota, angle: 360 * this.lado, duration: 1000 / p.giraPorSegundo, repeat: -1 });
    }
    this.jugador.play(key);
    if (escenario) {
      if (a.ciclosCarrera || !a.actualizarEscenario) {
        this.periodoConduccion = (a.ciclosCarrera ?? 2) * (this.textures.get(clave(jugador, 'conduccion')).frameTotal - 1);
      }
      this.tiempoConduccion = 0;
      this.actualizarEscenario = a.actualizarEscenario ?? actualizarConduccion;
      this.actualizarEscenario(this, 0);
    }
  }

  update(time, delta) {
    if (this.avanzar && recorrido) {
      selTipo.selectedIndex = (selTipo.selectedIndex + 1) % selTipo.length;
      actualizar();
      return;
    }
    if (!this.actual?.escenario) return;
    this.tiempoConduccion += delta;
    this.actualizarEscenario(this, this.tiempoConduccion);
  }

  actualizarCamara(cuadro) {
    const plano = this.actual.planoDetalle;
    if (!plano) return;

    const camara = this.cameras.main;
    if (cuadro === plano.entrada) {
      this.tweens.killTweensOf(camara);
      // Sigue el recorte a ras del suelo con espacio por encima de la pelota.
      camara.setZoom(plano.zoom).startFollow(this.pelota, false, 0.45, 0.3, 0, 92 * this.jugador.scaleX);
    } else if (cuadro === plano.salida) {
      camara.stopFollow();
      this.tweens.add({
        targets: camara,
        zoom: 1,
        scrollX: 0,
        scrollY: 0,
        duration: 180,
        ease: 'Sine.easeInOut',
      });
    }
  }

  colocarPelota(i, duracion) {
    const a = this.actual;
    if (!a?.pelota) return; // pelota dibujada en el sprite, o pelota fija
    const escala = this.jugador.scaleX;
    const p = a.pelota[i];
    this.tweens.killTweensOf(this.pelota);
    if (p) {
      this.pelota
        .setVisible(true).setAlpha(1)
        .setPosition(this.jugador.x + p.dx * escala * this.lado, this.jugador.y + p.dy * escala)
        .setScale(p.escala * escala)
        .setAngle((p.angulo ?? (i >= 3 ? i * 70 : 0)) * this.lado);

      const siguiente = a.interpolarPelota && a.pelota[i + 1];
      if (siguiente) {
        this.tweens.add({
          targets: this.pelota,
          x: this.jugador.x + siguiente.dx * escala * this.lado,
          y: this.jugador.y + siguiente.dy * escala,
          scale: siguiente.escala * escala,
          angle: siguiente.angulo * this.lado,
          duration: duracion,
        });
      }
    } else {
      // Sin posición en este cuadro: sigue su trayectoria hacia arriba y desaparece
      this.tweens.add({
        targets: this.pelota,
        y: this.pelota.y - 250 * escala, scale: this.pelota.scale * 1.6, angle: `+=${140 * this.lado}`, alpha: 0,
        duration: 250, ease: 'Quad.Out',
      });
    }
  }
}

// ─── Selectores de la página ──────────────────────────────────────────────
const selJugador = document.getElementById('jugador');
const selTipo = document.getElementById('tipo');
const selDireccion = document.getElementById('direccion');
const btnTodas = document.getElementById('todas');
let recorrido = false;

function activarRecorrido(activo) {
  recorrido = activo;
  btnTodas.setAttribute('aria-pressed', String(activo));
  btnTodas.textContent = activo ? 'Detener' : 'Ver todas';
}

for (const [j, jug] of Object.entries(JUGADORES)) {
  selJugador.add(new Option(jug.nombre, j));
}

const [jugadorInicial, tipoInicial] = location.hash.slice(1).split('/');
if (Object.hasOwn(JUGADORES, jugadorInicial)) selJugador.value = jugadorInicial;

const game = selJugador.length ? new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: ANCHO_PROBADOR,
  height: ALTO_PROBADOR,
  backgroundColor: '#2f86d6', // fondo azul (cambiá el color acá)
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [AnimScene],
}) : null;

// Llena el selector de animación con las que tiene el jugador elegido
function llenarTipos() {
  const anterior = selTipo.value;
  selTipo.innerHTML = '';
  for (const [t, a] of Object.entries(JUGADORES[selJugador.value].animaciones)) {
    selTipo.add(new Option(a.nombre, t));
  }
  btnTodas.disabled = selTipo.length < 2;
  if ([...selTipo.options].some((o) => o.value === anterior)) selTipo.value = anterior;
}

const escena = () => game.scene.getScene('anim');
const actualizar = () =>
  escena().mostrar(selJugador.value, selTipo.value, selDireccion.value === 'espejo');

if (game) {
  llenarTipos();
  if (Object.hasOwn(JUGADORES[selJugador.value].animaciones, tipoInicial)) selTipo.value = tipoInicial;
  btnTodas.addEventListener('click', () => {
    activarRecorrido(!recorrido);
    if (recorrido) actualizar();
  });
  selJugador.addEventListener('change', () => { activarRecorrido(false); llenarTipos(); actualizar(); });
  selTipo.addEventListener('change', () => { activarRecorrido(false); actualizar(); });
  selDireccion.addEventListener('change', actualizar);
} else {
  btnTodas.disabled = selJugador.disabled = selTipo.disabled = selDireccion.disabled = true;
  selTipo.add(new Option('Sin animaciones disponibles', ''));
}

