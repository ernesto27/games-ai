---
name: generar-sprites-jugador
description: Generá o corregí el juego completo de sprites de un futbolista de campo a partir de su foto, nombre, dorsal y equipo, con estética anime de Supercampeones. Usá esta skill al crear hojas de poses, sumar un jugador al visor test-animations o ajustar su parecido y la continuidad entre acciones.
---

# Sprites de futbolistas

## Reuní los cuatro datos

Antes de generar, verificá qué aportó el usuario para **este jugador**. Pedí juntos solo los datos que falten. Si falta todo, usá esta pregunta.

> ¿Cómo se llama el jugador, qué número usa y en qué equipo juega? Adjuntá también una foto donde se le vea bien la cara.

Aceptá una imagen adjunta o un archivo de referencia que el usuario haya proporcionado y puedas abrir. Si la foto incluye varios jugadores y el objetivo es ambiguo, pedí que lo identifique. No deduzcas el dorsal por el apellido ni uses la foto del jugador anterior. Conservá el número tal como lo escribió, incluido el 0. Si falta algún dato, esperá la respuesta antes de dibujar.

Con los cuatro datos, avanzá hasta terminar sin pedir aprobación por cada hoja, salvo que el usuario solicite una revisión previa. Usá la temporada indicada o la del uniforme disponible en el proyecto. Si hay varias variantes igualmente probables, aclaralo con el usuario. En una corrección puntual, aprovechá los datos de la conversación y conservá las acciones que ya funcionan.

## Definí el parecido y la indumentaria

1. Mirá la foto. Describí para las siguientes generaciones de tres a cinco rasgos que distingan a esa persona, como la línea del pelo, su textura, las cejas, la distancia entre ojos, el perfil de la nariz, los pómulos, la mandíbula y la barba. Conservá el tono de piel y la edad aparente de la foto.
2. Abrí una hoja del mismo equipo y temporada. Tomá de ahí camiseta, cuello, banda o franjas, pantalón, medias y colores. Para River 1997 la referencia es Francescoli. Mantené el dorsal solicitado donde sea visible, sin duplicarlo ni invertirlo. Omití la cinta de capitán salvo pedido expreso, aunque aparezca en la foto.
3. Dibujá con estética de anime futbolístico de los 90 inspirada en Supercampeones. Usá tinta limpia, ojos expresivos, sombras de cel en dos o tres tonos y poses dinámicas. Respetá la fisonomía del jugador, con cabeza proporcionada y musculatura natural. Evitá uniformar las caras, agrandar los ojos en exceso o agregar pelo en punta por defecto.
4. Empezá con la pose de `area-pase` o un plano cercano que permita comprobar el rostro. Contrastalo con la foto a tamaño de juego. Corregí el parecido antes de reutilizar esa imagen como modelo de identidad.

## Generá el conjunto

Leé [la guía de poses y empaquetado](references/visor.md) para obtener los 16 nombres, las grillas de entrada y el orden de los 93 cuadros. Revisá las referencias de movimiento de cada acción. Si el proyecto tiene otra versión del catálogo, respetá los archivos y recortes que usa su código.

Usá la herramienta de generación de imágenes para dibujar o corregir cada hoja con transparencia real. Mirá primero las referencias locales y adjuntalas a la generación. Mantené separadas las funciones de la foto, el modelo del jugador, la indumentaria y la referencia de poses. Adaptá esta indicación a cada acción.

> Dibujá a [nombre] de [equipo], dorsal [número]. Conservá [rasgos observados en la foto] y el diseño facial del modelo. Usá [detalles del uniforme] con el mismo estilo de línea y sombreado. Dibujá [cantidad] poses de [acción] en [disposición], siguiendo en orden la postura, los apoyos, el encuadre y la mirada de cada figura de la hoja de movimiento. Cada pose debe quedar separada de las demás por espacio transparente. Fondo alfa, sin cuadrícula, rótulos, sombras de piso, efectos de velocidad ni pelota añadida.

No copies la cara ni el número del jugador que muestra el movimiento. Mantené constante el tamaño relativo de la cabeza y alterná correctamente piernas y brazos. En planos recortados conservá el encuadre intencional. Si falta una pose o dos figuras se tocan, corregí la hoja antes de empaquetarla.

## Comprobá y entregá

Trabajá en una carpeta temporal. Empaquetá con la utilidad de la guía y validá cada conjunto. Mirá las hojas sobre fondos claro y oscuro y después en movimiento cuando esté disponible el visor. Corregí halos, saltos de escala, contaminación azul, dorsales incorrectos y cambios de identidad. Conservá los azules propios del uniforme. El control automático comprueba estructura y alfa, el parecido y la dirección de la mirada requieren revisión visual.

En el proyecto del visor, integrá al jugador siguiendo la guía, salvo que el usuario pida solo los archivos. Fuera del proyecto, entregá las hojas en una carpeta independiente. No sobrescribas otro jugador. Entregá el total real de hojas y cuadros, el enlace a la carpeta y una vista previa representativa. Informá qué controles se hicieron y si quedó alguna pose pendiente.
