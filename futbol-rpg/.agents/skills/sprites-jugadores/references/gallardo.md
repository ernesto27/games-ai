# Referencia de Gallardo

Las rutas de esta guía son relativas a `futbol-rpg/`. La referencia visual vigente está en `public/players/river/gallardo/`. Corroborá los nombres, ciclos y tamaños con los archivos locales y con `src/roster.js` si el proyecto cambió.

Usá el estilo de anime deportivo de Gallardo, con contornos definidos, sombras por bloques y proporciones humanas estilizadas. Conservá la escala corporal, el encuadre y la línea de apoyo entre poses. Usá un lienzo transparente, sin marcas de agua ni texto auxiliar. La pelota del juego se dibuja por separado, así que mantené libre su espacio en los sprites de animación.

## Pack de referencia

Los nombres con sufijo de versión son los de Gallardo. Para un jugador nuevo, usá los nombres base `run-front.webp`, `run-side.webp` y `shoot.webp`. Las extensiones de la tabla reflejan los archivos actuales de Gallardo.

| Referencia | Lienzo de Gallardo | Uso |
| --- | --- | --- |
| `portrait.png` | 1024 × 1536 | Concepto de cuerpo entero, de frente o en tres cuartos. |
| `head.png` | 1024 × 1024 | Cabeza frontal aislada. |
| `turn.png` | 1024 × 1024 | Cabeza girada hacia la derecha, con escala y altura compatibles con la frontal. |
| `menu.png` | 1024 × 1024 | Busto con la camiseta visible para el menú. |
| `avatar.png` | 384 × 384 | Cara legible en una miniatura cuadrada. |
| `run-front-v3.webp` | 2048 × 1536 | Carrera de frente. |
| `run-side-v3.webp` | 2048 × 1536 | Carrera de perfil mirando a la derecha. |
| `pass-ground.webp` | 3840 × 512 | Pase rasante con apoyo, contacto y recuperación. |
| `dribble.webp` | 3840 × 512 | Regate de perfil. |
| `receive.webp` | 4608 × 512 | Recepción y amortiguación. |
| `shoot-v2.webp` | 4608 × 512 | Ajuste, apoyo, armado, contacto, continuación y recuperación. |
| `tackle.webp` | 4608 × 512 | Entrada deslizante de perfil. |
| `block.webp` | 4608 × 512 | Bloqueo de perfil. |
| `celebrate.webp` | 3840 × 512 | Festejo. |

- **Carrera.** Cada hoja ocupa una grilla de 4 × 3 con celdas de 512 × 512. Numerá de izquierda a derecha y de arriba abajo, con el reposo en la celda 0. Gallardo usa las celdas 1 a 8 para la carrera y deja transparentes las celdas 9 a 11. Si se conserva su orden de poses, ambos ciclos son `[1, 1, 2, 2, 3, 4, 5, 5, 6, 6, 7, 8]`. Alineá el centro horizontal, la suela de apoyo y la coronilla cerca de x=256, y=496 e y=16, respectivamente. `src/appearances.js` valida las dimensiones con los índices registrados y `src/runnerSprites.js` recorta la grilla y aplica esos anclajes.
- **Acciones.** Armá una sola fila de seis celdas iguales de 640 × 512 o 768 × 512, según la tabla, en orden temporal. Alineá pies y cuerpo dentro de cada celda y dejá margen para brazos y piernas. Revisá cada pose a tamaño real. Si el generador devuelve una grilla irregular, rearmala en celdas exactas con los recortes aprobados. El motor recorta cada acción por ancho total dividido por cantidad de cuadros.
- **Consistencia.** Revisá las hojas cuadro por cuadro y en secuencia. Contrastá identidad, camiseta, dorsal visible, orientación de perfil y pies. Cada pose usada debe quedar dentro de su celda. La línea de apoyo debe mantenerse estable en poses apoyadas.

## Optimización y control

- Exportá en WebP estático con alfa. Usá calidad aproximada de 80–85 como punto de partida y ajustá tras revisar bordes, sombras y dorsal al tamaño de juego. Para una sustitución que debe conservar la ruta PNG, usá PNG optimizado. Cualquier cambio de extensión de una pieza vinculada requiere actualizar su ruta al integrarla.
- Conservá las dimensiones de las hojas de carrera y de las tiras del modelo. Para nuevos retratos, empezá con 640 × 960 para el cuerpo entero, 512 × 512 para cabezas y menú, y 256 × 256 para el avatar. Conservá la relación de aspecto y el encuadre de las referencias. Si un uso necesita más detalle, ajustá solo esa pieza.
- Tomá como objetivos orientativos 100 KiB por retrato, 320 KiB por hoja y 2,5 MiB por pack completo. Si un archivo excede su objetivo, compará una codificación más compacta y elegí la menor que conserve los detalles visibles. Medí los bytes del archivo final.
- Volvé a abrir los archivos exportados y comprobá formato, dimensiones, transparencia real, celdas útiles y ausencia de recortes o artefactos. Conservá solo los finales en la carpeta pública.

## Integración, cuando se solicita

En `src/roster.js` el perfil se ubica por código de equipo y dorsal del plantel en juego. En algunos equipos ese índice representa una posición y puede diferir del dorsal histórico dibujado. Confirmá la correspondencia con la formación y el perfil que el usuario quiere actualizar antes de escribir la entrada.

Vinculá las rutas reales en `runner`, `animations`, `portrait`, `concept` y `menu` según las piezas entregadas. Las acciones de la tabla tienen `frames: 6`; declarales `view: 'side'` a regate, entrada y bloqueo si la tira es de perfil. Si el remate usa `frameStarts`, registrá un inicio por cuadro, empezando en 0, en orden creciente y por debajo de 1. Revisá la vista del jugador en `/sheet.html?kit=river&player=RIV-10&motion=1`, adaptando los parámetros al equipo y al jugador, y probá el menú y las animaciones modificadas según las pautas del proyecto.
