# Guía del visor test-animations

Buscá la raíz que contiene `src/main.js`, `public/assets` y `package.json`. El conjunto de campo completo usa `archivosRiver` y `animacionesRiver`. Las carpetas de Gallardo y Astrada sirven como plantillas de dimensiones y apoyos. Francescoli tiene referencias de uniforme y movimiento, pero le faltan algunas hojas del catálogo completo. Verificá los archivos presentes antes de elegir.

## Plan de dibujo

Generá un PNG transparente por acción. El nombre base de cada fila sirve para el PNG y el WebP. Las grillas indican columnas × filas, en orden de lectura. Para las tiras largas, pedí dos filas de tres figuras como entrada. El empaquetador las convierte a una tira de seis.

| Nombre base | PNG de entrada | WebP final | Celda en píxeles | Qué revisar |
|---|---|---|---|---|
| area-pase | 1×1 | 1×1 | 464×608 | Expresión, dirección de la mirada y brazos |
| conduccion | 3×2 | 6×1 | 432×608 | Zancada alternada y continuidad al reiniciar |
| pase_estadio | 3×2 | 6×1 | 512×512 | Salida de carrera, contacto, salto y caída |
| esquina | 3×2 | 6×1 | 512×512 | Pie de apoyo y giro del tronco |
| intercepcion | 2×1 | 2×1 | 704×704 | Impulso y salto |
| cabezazo | 2×2 | 2×2 | 656×632 | Encuadre y dirección de la frente |
| barrida_estadio | 3+4+1 | 3+4+1 | Variable | Tres planos cortos, cuatro transiciones y una barrida extendida |
| disparo | 4×2 | 4×2 | 624×624 | Carga, impacto y terminación |
| festejo | 3×2 | 3×2 | 512×512 | Identidad en los cambios de expresión |
| regate | 4×3 | 4×3 | 608×672 | Cambio de peso y trayectoria de la pelota |
| recepcion | 3×2 | 3×2 | 420×672 | Seguir el pase, levantar la rodilla y amortiguar |
| penal | 2×2 | 2×2 | 624×624 | Carrera, apoyo y remate |
| barrida | 3×2 | 3×2 | 640×672 | Pierna extendida y apoyo de las manos |
| pase | 3×2 | 3×2 | 576×672 | Contacto con el pie y salida de la pelota |
| correr | 3×2 | 3×2 | 420×672 | Ciclo completo y pies sin recortes |
| tiro | 3×2 | 3×2 | 420×672 | Preparación, contacto y remate a cámara |

La hoja `barrida_estadio` mide 1728×1860. Según `cuadrosBarrida` en `src/barridaEstadio.js`, en y=0 van tres celdas de 576×576, en y=576 cuatro de 432×420 y en y=996 una de 1728×864. El visor programa las repeticiones.

En River, mirá `francescoli_conduccion_37m45.webp` y `francescoli_pase_38m48.webp`. En conducción la cara se ve en tres cuartos, ligeramente hacia el centro, sin quedar de perfil. En el pase normal seguí el destino hacia la derecha de pantalla. Mantené la escala en el quinto cuadro aunque los pies estén en el aire. La escena ya antepone dos ciclos de carrera. El cabezazo toma el primer cuadro de intercepción como impulso. No agregues esos cuadros al PNG. Verificá en el código cuándo la pelota es un elemento independiente para evitar duplicarla.

## Empaquetado y validación

Desde la raíz del visor, definí `SKILL_DIR` con la ruta absoluta de la carpeta que contiene este SKILL.md. Usá el mismo directorio temporal durante todo el proceso. El ejemplo usa Bash, C++17, pkg-config, Cairo y libwebp.

```bash
trabajo=$(mktemp -d)
mkdir "$trabajo/png" "$trabajo/webp"
g++ -std=c++17 -O2 "$SKILL_DIR/scripts/sprites.cpp" -o "$trabajo/sprites" $(pkg-config --cflags --libs cairo libwebp)
```

Guardá los PNG generados en `$trabajo/png` con los nombres de la tabla. Elegí una carpeta de referencia completa. El programa toma del WebP existente solo el encuadre y los apoyos de cada cuadro. No transfiere su dibujo al jugador nuevo.

```bash
referencia=public/assets/gallardo
for png in "$trabajo"/png/*.png; do
  accion=$(basename "$png" .png)
  "$trabajo/sprites" pack "$accion" "$png" "$referencia/$accion.webp" "$trabajo/webp/$accion.webp" || break
done
"$trabajo/sprites" check "$trabajo/webp"
```

El empaquetador identifica siluetas por el canal alfa y ordena sus centros por filas y columnas. Cada figura debe estar conectada y separada de las demás. Comprobá visualmente el orden, en especial cuando una pose se agacha o salta. Si falla una hoja, corregí su fuente y repetí solo ese `pack` hacia un destino nuevo. El programa no reemplaza archivos. Si no hay una plantilla local, usá las medidas de la tabla para componer las poses sobre celdas transparentes con una herramienta de maquetación disponible y ejecutá `check` sobre los WebP finales.

El resultado completo esperado es **16/16 hojas válidas, 93 cuadros**. El control verifica formato WebP estático, dimensiones, alfa y ocupación mínima por celda. Una advertencia de altura indica que el ancho de la pose limitó su escala. Revisá esa figura al lado de las anteriores y posteriores.

## Optimización del peso

Antes de instalar, usá Bash y las utilidades `cwebp` y `dwebp` de libwebp. Partí siempre de los originales sin pérdida de `pack`. Para una corrección procesá solo las hojas nuevas y validá después el conjunto completo. Evitá recomprimir hojas ya optimizadas.

```bash
bash "$SKILL_DIR/scripts/optimizar.sh" "$trabajo/webp" "$trabajo/optimizado" 50 &&
  "$trabajo/sprites" check "$trabajo/optimizado"
```

El script comprime el color con pérdida, compara las dimensiones y el alfa píxel por píxel mediante mapas PGM y conserva el archivo original si pesa menos o igual. Requiere una carpeta de salida nueva. Si falla algún control, descartá esa salida. Si se pidió compresión sin pérdida, conservá las hojas de `pack`.

Compará el resultado con el original sobre fondos claro y oscuro a escala de juego. Revisá ojos, pelo, dorsal, banda y contornos. Probá bajar la calidad a 35 si hay margen o subirla a 65–80 si aparecen bloques, halos o pérdida de detalle. Usá un destino nuevo para cada prueba. Elegí por hoja la versión más liviana que pase la revisión. Ejecutá `check` sobre la selección final, instalá esa carpeta y reportá el ahorro real respecto de los originales.

## Integración y prueba

- Elegí un identificador libre en minúsculas sin tildes ni espacios. Si el jugador ya existe y el pedido es corregirlo, conservá su identificador. Antes de copiar comprobá que no haya trabajo ajeno que se vaya a perder.
- En River, instalá las hojas en `public/assets/<id>/` y registrá `JUGADORES.<id>` en `src/main.js` junto a Gallardo, con `nombre` en el formato `Apellido (dorsal)` y `animaciones: animacionesRiver('<id>')`. Hacelo antes del filtro de `import.meta.glob`, que oculta acciones si falta la hoja o una dependencia.
- Para otros equipos usá su indumentaria, orientación y colores de festejo. En Boca 2000, `animacionesBoca` usa `assets/boca/<id>/*-2000.webp`, `lado: -1` y comparte la carrera entre dos acciones. Para un jugador nuevo con las 16 acciones, conservá los 16 archivos de la tabla y adaptá el mapeo solo para él, con las opciones de su equipo y la carrera independiente. No reduzcas el conjunto al catálogo parcial ni alteres las animaciones de otros jugadores. Comprobá la orientación original antes de aplicar el espejo del visor.
- Ejecutá `npm run build`. En el servidor de desarrollo usá el puerto real de Vite y abrí `/#<id>/conduccion` y `/#<id>/paseEstadio`. Revisá el resto en «Ver todas». Confirmá que las 16 acciones figuran en el selector, que el balón coincide con el pie o la frente y que los bucles no saltan. Una compilación exitosa por sí sola no detecta hojas ocultas.
