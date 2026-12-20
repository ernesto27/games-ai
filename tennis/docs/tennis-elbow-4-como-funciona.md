# Cómo funciona Tennis Elbow 4 — referencia de diseño

> Documento de investigación para el proyecto `games/tennis`. Fecha: 19 de diciembre de 2026.
> Objetivo: entender a fondo los sistemas de Tennis Elbow 4 (TE4) para usarlos como referencia al diseñar nuestro juego.
> Fuente principal: el manual oficial de ManuTOO (el desarrollador), la guía de modding, su dev blog y los changelogs del foro de Mana Games. Las fuentes están al final.

---

## 0. Ficha rápida

| Dato | Valor |
|---|---|
| Estudio | Mana Games (Francia), prácticamente un solo desarrollador: Emmanuel "ManuTOO" |
| Serie | Tennis Elbow, desde 1996. Antecesor directo: Tennis Elbow 2013 |
| Early Access | 4 de junio de 2021 (PC/Mac) |
| Consolas | Xbox One (mayo 2024), PS4 (noviembre 2024) |
| Versión 1.0 | Etiquetada en 2025. Sale de Early Access en Steam el 23 de enero de 2026. Versión 1.0b desde septiembre 2026 |
| Motor | **Unity**: su carpeta de instalación tiene `Tennis Elbow 4_Data`, `MonoBleedingEdge` y `AssetBundles`, guarda datos en `LocalLow` y figura como Unity en bases de datos de juegos. Mana Games no lo anuncia, pero la evidencia es clara |
| Gráficos | DirectX 11, requisitos modestos (GTX 1060 recomendada) |
| Precio | USD 29,99 |
| Recepción | "Extremadamente positivas" en Steam (~96%) |

**Dato importante para nosotros:** un desarrollador solo, con un motor comercial (Unity), hizo el simulador de tenis mejor valorado del mercado. Lo que lo distingue no es el motor ni los gráficos (que la crítica considera anticuados), sino la física de la pelota, el sistema de golpes y la profundidad del modo carrera.

---

## 1. Filosofía de diseño

- **Simulación táctica:** el juego se presenta como tenis basado en **anticipación, posicionamiento y gestión del riesgo**.
- **Juego emergente:** los cruzados, cambios de ritmo, defensa y winners arriesgados **salen de la física y de la situación táctica**, no de animaciones o jugadas guionadas.
- **Fácil de empezar, difícil de dominar:** las asistencias (auto-posicionamiento, Footwork Boost, previsualización de la zona de apuntado) se pueden ir apagando a medida que el jugador mejora.
- **Dificultad muy granular:** 6 niveles × 10 subniveles = 60 escalones.
- **Pensado para mods:** casi todo son datos en texto plano.

---

## 2. Controles y sistema de golpes (el corazón del juego)

### 2.1 Movimiento
- El joystick o las flechas mueven al jugador libremente.
- **Mantener apretado un botón de golpe hace que el jugador se mueva solo a la posición ideal** (auto-posicionamiento). Tiene tres velocidades: Rápido (para principiantes), Medio (por defecto online) y Lento.
- **Footwork Boost** (opcional) acelera el arranque y los cambios de dirección.
- **Deslizamiento automático** (desde la v0.48, 2022): ocurre si el jugador va rápido, está a la distancia correcta y la pelota no está muy alta. Es más frecuente en polvo de ladrillo y césped. Da un poco más de alcance, pero pone **menos efecto** en los golpes normal y slice.

### 2.2 Apuntado
- **Durante el golpe**, mantener izquierda o derecha manda la pelota más hacia ese lado. **Cuanto más tiempo se mantiene, más angulado** sale el tiro.
- Sin dirección, la pelota va **al centro** de la cancha rival.
- Cerca de la red el apuntado es más rápido.

### 2.3 Timing: la regla clave
- Hay que **mantener el botón apretado en el momento del impacto**.
- **Cuanto antes se aprieta (preparación temprana), más preciso es el tiro.** Apretar en el último momento lo manda a una zona mucho más amplia, es decir, con más error.
- La preparación también afecta la **profundidad**: con preparación temprana, los golpes cortos caen más cortos y el resto cae más profundo.

> **Modelo implícito:** cada golpe genera una **zona objetivo** (un cono de error) que se achica con el tiempo de preparación. La pelota cae en un punto aleatorio dentro de esa zona. Por eso la preparación es el recurso central del jugador.

### 2.4 Tipos de golpe (10)
| Golpe | Notas |
|---|---|
| Normal | Base |
| Corto (Short) | Con ángulo o para cambiar el ritmo |
| Top Spin | Más efecto, rebote alto y profundo |
| Slice | Efecto cortado, rebote bajo |
| Drop Shot | Dejada |
| Lob defensivo | Globo alto |
| Aceleración | Golpe de potencia; **gasta energía** (ver 4) |
| Aceleración corta | Potencia con ángulo |
| Lob agresivo | Globo con topspin |
| Safe Strike | El que sale si no se aprieta ningún botón |

**Saque:** fuerte, normal o seguro. Empujar **arriba agrega slice** y **abajo agrega topspin**, sin importar los botones. Soltar justo antes del impacto ayuda a hacer saque y red. En dobles, botón + izquierda/derecha dirige el saque del compañero CPU.

### 2.5 Calidad del impacto
- **Danger Zone:** zonas alrededor del jugador donde golpear es malo.
  - **Roja:** la pelota puede ir a la red o afuera.
  - **Naranja:** menos precisión y zona objetivo más grande.
  - Las dos quitan potencia, sobre todo a las aceleraciones.
- **Centrado en la raqueta:** después de un error, un ícono muestra si fue rojo (golpe con el cuerpo), naranja (algo descentrado) o verde (bien centrado). Los golpes descentrados salen más cortos o más largos.
- **Altura del impacto:**
  - Las aceleraciones son **más rápidas en el punto más alto del pique**.
  - Golpear **a la altura del hombro** da un bonus de velocidad, que depende del estilo, la preparación y el tipo de golpe. De más rápido a más lento: drive a una mano, drive a dos manos, revés a dos manos, revés a una mano.
  - Golpear **por encima de la cabeza** pierde velocidad.
- **Golpe con el marco:** los golpes normal y largo se van largos en vez de ir a la red.

### 2.6 Modos de control
| Modo | Efecto | Se aplica a |
|---|---|---|
| Arcade | Reduce a la mitad las penalizaciones por mala posición y por golpe descentrado, y la zona objetivo se achica el doble de rápido | Solo al humano |
| Simulation | Por defecto | — |
| Elite | Danger Zone más dura y menos precisión al apuntar | También a la CPU |

### 2.7 Ayudas visuales
- Previsualización configurable: solo saque; saque + peloteo; todo + Danger Zone; o todo + Danger Zone + zona de apuntado.
- Marcas del recorrido de la pelota.
- Indicador de posicionamiento que pasa de rojo a verde para mostrar dónde pararse. Desaparece en las dificultades altas.

---

## 3. Física de la pelota

### 3.1 Lo difícil es el pique, no el vuelo
Del dev blog de ManuTOO (2020):
- Hacer bien la pelota **en el aire** es relativamente fácil, aunque muchos juegos de tenis fallan incluso en eso.
- **El pique es el verdadero desafío.** Descubrió que su fórmula para el **efecto después del pique** fallaba en muchos casos, y ese efecto decide la altura y la distancia que recorre la pelota después de picar **tanto como la velocidad, o más**.
- Según él, otros juegos **ajustan el pique para que la pelota quede a la altura de la cadera**, porque así encaja con sus animaciones. TE4 hace lo contrario: la física manda y la animación se adapta (ver 7).

### 3.2 Superficies
- **9 superficies**, cada una con su propio rebote: polvo de ladrillo, polvo verde (Har-Tru), césped, cemento, cemento azul-verde, sintético clásico, sintético NewLine, cemento indoor y sintético indoor.
- **21 estadios.**
- Ritmo de la cancha, deslizamiento y rasgos de los jugadores interactúan. Por ejemplo, el rasgo "Slow Ball Big Speed" rinde más en superficies lentas.

### 3.3 Detalles del modelo (según los changelogs)
- **Efecto lateral** al golpear corriendo. En 2022 se redujo, salvo en golpes muy fuertes a máxima velocidad.
- Los **saques con slice y twist** curvan un poco más después del pique (1.0b, 2026).
- Se **rehicieron las trayectorias con topspin alto** (1.0b, 2026).
- El slice se ajustó para tener **más backspin**, como el tenis moderno posterior al cambio de cuerdas de los 2000.
- Hay una "imprecisión física" sobre el efecto, que se fue bajando para que menos tiros caigan fuera de la zona de apuntado.

**Resumen:** el modelo combina gravedad, arrastre, efecto Magnus (topspin, slice y lateral) y un **modelo de pique con fricción y conversión de efecto** que depende de la superficie. La mayor parte del ajuste fino de diez años está en el pique.

---

## 4. Cansancio y energía

- **Tiredness apagado:** solo las aceleraciones cansan.
- **Tiredness encendido:** también cansan correr y golpear.
- **Cuatro barras de cansancio, cada una con su escala de tiempo:**
  | Barra | Se recupera en |
  |---|---|
  | Breath (aliento) | Minutos |
  | Energy | Decenas de minutos |
  | Short Term Form | Horas |
  | Long Term Form (solo en World Tour) | Días |
- La energía se recupera entre puntos, en los cambios de lado (cada dos games, salvo después del primero) y entre sets.
- **Aceleraciones "buenas" por punto según Stamina:**
  | Stamina | Aceleraciones |
  |---|---|
  | 0–24% | 1 |
  | 25–49% | 2 |
  | 50–74% | 3 |
  | 75–99% | 4 |
  | 100% | 5 |
- Stamina ≈ (Speed + Muscle Tone) / 2.

> **Idea de diseño clave:** la aceleración es un **recurso limitado por punto**. Eso obliga a construir el punto en vez de pegar fuerte siempre.

---

## 5. Atributos del jugador

Hay cuatro tipos:

1. **Estilo de juego (9):** Defender, Power Baseliner, Puncher, All-court Attacker, Volleyer, Counter, Counter Puncher, All-rounder y Bulldog. Cada uno cambia la cantidad de aceleraciones extra, el salto en la red y los bonus a la altura del hombro. Algunos tienen lobs de ataque ilimitados o más velocidad de drive. El Defender tiene una aceleración menos.
2. **Atributos naturales:** altura, edad, mano dominante y tipo de revés (una o dos manos).
3. **Talentos (24, fijos):** por ejemplo Early ball hit, Ball feeling, Fast learner, Injury resistance, saques slice/topspin/kick, Slice mastery, Champion, Chameleon, Globetrotter, Forever Young, Prodigy, Upsetter, Surface Switcher, Slider, Clay Mover, Boom Boom Server y Clutch Server.
4. **Skills (entrenables)**, en cuatro grupos:
   - **Técnicos:** peloteo, saque, volea, especiales.
   - **Superficie:** rendimiento según el tipo de cancha.
   - **Físicos:** velocidad, stamina, tono muscular, reflejos.
   - **Mentales:** concentración, constancia, foco, sangre fría, táctica, posicionamiento, confianza, espíritu de dobles, motivación.

**Velocidad máxima media del saque según el skill:**
| Skill | Hombres | Mujeres |
|---|---|---|
| 0% | 102 km/h | 92 km/h |
| 25% | 128 | 112 |
| 50% | 153 | 133 |
| 75% | 179 | 153 |
| 100% | 204 | 173 |

**Evolución de los skills:**
- Los skills que no se entrenan bajan cada semana, y más rápido cuanto más altos están.
- Subir es más caro arriba: de 60 a 89% cuesta el doble de horas y XP, y de 90 a 99% el triple.
- Los juniors tienen tope de skills, que llega a 100% a los 19 años.

**Online:** el anfitrión elige cómo se tratan los skills.
- Free: 0 a 100%.
- Fair: saque, drive y revés reescalados a 20–70%, el resto a 25–75%.
- Realistic: todo entre 30 y 90%.

---

## 6. IA y dificultad

- **6 niveles:** Beginner, Club, Junior, Pro, Master e Incredible, cada uno con 10 subniveles.
  - Beginner, Club y Junior: la CPU tiene sus skills reducidos.
  - Pro y Master: misma base que el humano.
  - Incredible: la CPU tiene bonus.
  - **Pro-10 es el nivel considerado más realista.**
- En partidos 3D, la CPU juega con un nivel de control **entre Simulation y Elite**. Es decir, la IA usa el **mismo sistema de golpes con error** que el humano, no hace trampa con tiros perfectos.
- **Estrategias:** cada jugador puede tener una estrategia de coaching (por ejemplo, a qué lado tirar, qué tan cerca de las líneas, inside-out). Se guarda como código en `Players.ini` y viene del coaching en tiempo real de Tennis Elbow Manager 2.
- Los partidos CPU contra CPU que no se ven en 3D en el World Tour se resuelven **estadísticamente**, sobre todo según skills y talentos.

---

## 7. Animación

Es la parte más difícil para un desarrollador solo, y la que más críticas recibió.

- **Sistema de animación dinámica** (desde 2020):
  - Con IK (cinemática inversa), el jugador **centra la raqueta sobre la pelota y se estira si hace falta**, de modo que golpea con el centro de la raqueta mientras la pelota no esté demasiado lejos.
  - Tuvo que mejorar la **predicción del punto de impacto**, porque sin eso el IK fallaba.
  - Corrige la postura en golpes bajos (rodilla casi en el piso), voleas altas, golpes corriendo y golpes retrocediendo.
  - Agrega mirada natural hacia la pelota.
- **Motion capture:**
  - Probó un plugin de Motion Matching comprado. Daba buen resultado, pero las animaciones no tenían pasos laterales y tomaban mal la raqueta.
  - Terminó comprando un **sistema de mocap inercial** para grabar sus propias animaciones en casa.
  - En la v1.0a (septiembre 2025) agregó animaciones de desplazamiento con mocap, con opción de usar las antiguas. En octubre 2025 agregó el salto en la volea.
- **Crítica:** en 2022 Operation Sports describía modelos rígidos y animaciones torpes, con el jugador arrastrando los pies o girando la raqueta a último momento. El juego incluso avisaba antes del partido que las animaciones raras se debían a un mal posicionamiento.

> **Lección:** la física manda y la animación se adapta con IK. Las animaciones se pulen después.

---

## 8. World Tour (modo carrera)

- **Contenido:** más de 400 torneos por año y más de 3500 jugadores. Hombres desde 1973 y mujeres desde 1983, con años ficticios hasta 2042. Incluye juniors, pro, singles y dobles. **Sin licencias**: los nombres están alterados y los mods ponen los reales.
- **Tipos de carrera:**
  - Seasons: elegís un jugador de la base, sin XP, y los skills se reinician cada temporada.
  - Full Career.
  - Unique Tournament.
- **Entrenamiento:** 6 horas por día libre. La efectividad depende de la dificultad.
- **XP:**
  - Unos 10 a 20 por victoria en cuadro principal y unos 25 por derrota. En la qualy, la mitad.
  - Las dificultades bajas dan más XP.
  - Bonus de fin de año según el descanso (hasta 50 días), de unos 35 a 45 XP.
- **Sets por categoría:**
  - Qualy: al mejor de 3.
  - Challengers, 250, 500 y Masters: al mejor de 3.
  - Grand Slams: al mejor de 5 en todas las rondas.
  - Mujeres: nunca más de 3 sets.
- **Ranking:**
  - Hombres: los 18 mejores resultados de las últimas 52 semanas.
  - Mujeres: 16 de singles y 11 de dobles.
- **Masters de fin de año:** top 8 o campeón de Grand Slam. Dos grupos de cuatro, luego semis y final.
- **Copa por países** (estilo Davis): series de cuatro singles y un doble, gana quien llega a 3. Liga principal de 16 países y qualy de 32.
- También: Juegos Olímpicos, compañero de dobles favorito y autoguardado de las últimas 3 semanas.

---

## 9. Modos, presentación y extras

- Singles, dobles, partidos de 3 jugadores y pantalla dividida.
- Hasta 4 humanos en una PC.
- **Training Club** con lanzador de pelotas programable. Es lo más parecido a un tutorial.
- Formato configurable: de 1 a 6 games por set, al mejor de 1, 3 o 5 sets.
- **7 modos de cámara**, sol que se mueve y sesión nocturna.
- **Repeticiones y grabaciones de partidos**, con control de velocidad: ×2, ×1, ×½, ×¼, pausa y reversa.
- Estadísticas del partido y velocidad en km/h o mph.
- Comentarios de Darren Kilfara (comentarista de Tennis TV).
- Vibración del control, incluida durante el saque.
- Demo gratuita: 1 estadio, 1 set y sin World Tour.

---

## 10. Online

- **P2P puro, sin servidor de retransmisión.** Usa el puerto UDP 4321 y requiere reenviar el puerto o UPnP. Quien está detrás de CGNAT puede unirse pero no ser anfitrión.
- **Modelo de red: lockstep determinista con retardo de input.** El manual explica que hay un "delay" interno que permite que el juego **corra en paralelo en las dos PCs**, con un tiempo muerto de la mitad del delay justo antes de golpear. Se recomienda un delay de al menos la mitad del ping. Si las simulaciones se separan aparece un mensaje de "desync", y los changelogs mencionan desyncs corregidos en las repeticiones. Ambas cosas confirman que **la simulación es determinista** y que la red solo transmite inputs.
- El anfitrión configura: público o privado, ping máximo, permisos (solo versión completa o todos) y modo de skills.
- ELO, reputación, tasa de abandono y penalización de 3% de ELO por abandonar.
- Dobles online: como máximo 2 PCs con 2 jugadores cada una, no 4 PCs.
- En consolas: Xbox y PlayStation, con juego cruzado en Xbox.
- **Crítica:** el online es difícil de encontrar en los menús y no tiene emparejamiento real; hay que esperar a que alguien se una.

> Por qué el lockstep funciona bien en tenis: el input importante es poco y se puede predecir (preparar el golpe ocurre cientos de milisegundos antes del impacto). Por eso un retardo de input de 50 a 100 ms se nota poco.

---

## 11. Modding

- **Todo en texto plano (`.ini`):**
  - `Ini/Players.ATP.ini` y `Players.WTA.ini`: jugadores, con ranking por año, skills, forma mental, semanas de descanso, año de debut, afinidad singles/dobles, físico, código de vestimenta y estrategia.
  - `Ini/Tour.ATP.ini` y `Tour.WTA.ini`: torneos, con superficie, estadio, tamaño del cuadro, categoría, país, semana, premios y recurrencia por año.
  - `Ini/TourCategory.*.ini`: categorías, con puntos, qualy, cabezas de serie, sets y tie-break.
  - `Tennis.ini`, `GameSys.ini` y `Model.ini`: configuración del juego y del motor.
  - `Courts/Surfaces` y `Courts/Stadiums`: canchas y estadios.
  - `Menu/Script` y `Menu/ScriptTe`: menús scripteados, con un modo de desarrollo que recarga en vivo.
  - `Text/`: idiomas.
- Los **skills de la base se normalizan en tiempo real según el ranking** del jugador.
- **Sistema de capas:**
  - Cada mod es una carpeta en `Mods/<Nombre>/` que replica las rutas del juego.
  - Lo recomendado son los archivos `Nombre_Mod.ini`, que **contienen solo las entradas que cambian**. Escribir el nombre de una entrada sola la borra.
  - Varios mods se cargan en un orden definido: `Mods.ini`, dependencias o fecha.
  - Reemplazar archivos completos rompe con las actualizaciones.
- **Modding SDK oficial**, con las bases, las canchas y la documentación de los menús.
- **mod.io integrado:** los mods se descargan desde el juego.
- Hay un log del motor accesible desde los ajustes para depurar mods.

---

## 12. Puntos débiles (según la crítica y la comunidad)

- Gráficos anticuados y canchas sin vida.
- Animaciones torpes, en parte resueltas con el mocap de 2025.
- Saque poco profundo: dirección más un componente aleatorio.
- Sin tutorial real.
- Online difícil de encontrar y sin emparejamiento.
- Música de menú irritante.
- Algunos jugadores veteranos sienten que, llegado cierto nivel, el juego deja de ser divertido.

---

## 13. Lecciones para nuestro juego

1. **Primero la simulación determinista.** Física de pelota, reglas y golpes con paso fijo, separados del render. Eso nos da repeticiones, online con lockstep o rollback, y partidos CPU contra CPU.
2. **Invertir en el modelo de pique.** Efecto después del pique, fricción por superficie y conversión de topspin y slice. Es donde TE4 pasó años ajustando.
3. **Golpe = función de calidad.** Las entradas son tiempo de preparación, posición respecto a la pelota (Danger Zone), altura de impacto, centrado, estilo, skills y cansancio. La salida es velocidad, efecto y una **zona objetivo** que se achica con la preparación, más el ruido.
4. **Aceleraciones como recurso por punto**, limitadas por stamina.
5. **Animación dinámica con IK sobre animaciones base.** La física manda; el mocap se agrega después.
6. **La IA usa el mismo sistema de golpes con error** que el humano, más una capa de estrategia configurable por jugador.
7. **Todo en datos con capas de mods** desde el día 1: JSON o INI con archivos `_mod` que solo contienen diferencias.
8. **Asistencias como opciones independientes** (auto-posicionamiento, previsualización, Footwork Boost) más modos Arcade, Simulation y Elite.
9. **Primer hito: un "Training Club"**, es decir, una cancha, un lanzador de pelotas y el sistema de golpes. Si eso se siente bien, el resto es contenido.
10. **Mejorar donde TE4 es débil:** tutorial, emparejamiento online y saque con más profundidad.

---

## Fuentes

- Manual oficial de Tennis Elbow 4 (ManuTOO): https://www.managames.com/tennis/doc/Tennis_Elbow-Tennis_Game.html
- Guía de modding de TE4: https://www.managames.com/tennis/doc/HowToMod_TE4.html
- Página de Steam: https://store.steampowered.com/app/760640
- Foro de Mana Games, mini dev blog de TE4: https://www.managames.com/Forum/topic15-31541.php
- Foro, changelogs de Early Version, 1.0, 1.0a y 1.0b: https://www.managames.com/Forum/topic15-33239.php · https://www.managames.com/Forum/topic15-37147.php · https://www.managames.com/Forum/topic15-38727.php
- Hoja de ruta de Early Access: https://www.managames.com/Forum/topic15-33253.php
- Respuesta de ManuTOO sobre partidos CPU: https://www.managames.com/Forum/topic15-36976.php
- Reseña de Operation Sports (Early Access): https://www.operationsports.com/tennis-elbow-4-early-access-review-showing-promise
- Discusión en Steam con la estructura de carpetas de Unity: https://steamcommunity.com/app/760640/discussions/0/3048356660222148678/
- Ficha con el motor (Unity): https://likethisgame.com/game/tennis-elbow-4
- PC Games Hardware (desarrollador solo y recepción): https://www.pcgameshardware.de/Spiele-Thema-239104/News/Tennis-Elbow-4-bgegeistert-die-Steam-Spieler-1492100/
- ModDB (soporte de mod.io): https://www.moddb.com/games/tennis-elbow-4
- Wikipedia, serie Tennis Elbow: https://en.wikipedia.org/wiki/Tennis_Elbow_(video_game)
