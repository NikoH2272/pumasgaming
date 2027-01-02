# Pumas Gaming · Arte vertical y horizontal simultáneo

## Qué cambia al pasar a vertical

El juego de la referencia tiene minimapa arriba a la izquierda, estado de la sala arriba a la derecha, equipos a la izquierda y estadísticas del jugador abajo. Un recorte central de un video 1920 × 1080 a 9:16 conservaría aproximadamente el 31,6 % de su ancho. Se perderían ambos extremos. Por eso las dos propuestas mantienen el juego completo en el panel superior.

El arte conserva negro #101111, dorado #DCCC9C y blanco. Los colores usados para señalar posiciones en la captura anterior no forman parte de esta paleta.

## Las dos opciones

| Escena | Parte superior | Parte inferior | Cuándo usarla |
|---|---|---|---|
| 02-PARTIDA-SIN-CAMARA | Juego completo, incluidos sus extremos | Ampliación central de la misma captura | Seguimiento de la competencia; permite ver mejor al jugador observado |
| 03-PARTIDA-CON-CAMARA | Juego completo, incluidos sus extremos | Cámara 16:9 del comentarista | Narración, análisis y pausas entre enfrentamientos |

Recomiendo la versión sin cámara para la mayor parte de la partida. La ampliación ayuda a leer la acción central, pero no recupera por sí sola los textos pequeños de los bordes. En la versión con cámara, la cámara ocupa ese espacio; el juego completo sigue visible arriba. No se han insertado caras, personajes ni logos de participantes en el arte.

Las dos escenas tienen los mismos huecos para cambiar entre ellas sin mover el juego. Cada hueco es realmente transparente; debe haber una fuente de video debajo del PNG. La segunda ventana de la versión sin cámara no es una segunda partida: muestra la misma fuente ampliada.

## Medidas del lienzo vertical

Todo este paquete usa **1080 × 1920 (9:16)**. El paquete de YouTube sigue en **1920 × 1080 (16:9)**.

| Elemento vertical | X | Y | Ancho | Alto |
|---|---:|---:|---:|---:|
| Juego completo | 24 | 404 | 936 | 526,5 |
| Cámara o detalle de juego | 24 | 1050 | 936 | 526,5 |
| Barra de sala y mapa | 24 | 326 | 936 | 58 |
| Nombre del comentarista o etiqueta | 44 | 1614 (línea base) | 890 máximo | fuente 29 |

Para una captura de **1920 × 1080**, el juego completo se escala a **48,75 %**, sin recortar. Para el detalle central: recorte izquierdo 480, superior 270, derecho 480 e inferior 270; la región resultante de 960 × 540 se escala al 97,5 %. La cámara se ajusta conservando su proporción a 936 × 526,5.

Si la resolución o proporción de tu captura real cambia, recalcula el ajuste al interior del hueco; no estires el video. La captura de referencia recibida mide 962 × 505 y no es exactamente 16:9; sirve para revisar dónde está el HUD, no para imponer una proporción distinta al juego.

## Composición simultánea

Usa una fuente o escena base llamada JUEGO_LIMPIO que contenga solo la captura del juego, con su HUD nativo. Referencia esa misma fuente desde ambas composiciones.

- Horizontal: JUEGO_LIMPIO + los overlays horizontales de Pumas.
- Vertical con cámara: JUEGO_LIMPIO ajustado al hueco superior + cámara en el hueco inferior + arte vertical.
- Vertical sin cámara: JUEGO_LIMPIO ajustado al hueco superior + otra referencia de JUEGO_LIMPIO con recorte central en el hueco inferior + arte vertical.

El orden de capas es video debajo y PNG por encima. No utilices una captura del resultado final de YouTube como fuente vertical: ya llevaría incrustados los rótulos horizontales y se duplicaría la marca.

Un sistema de dos lienzos permite que ambos formatos tengan sus propias posiciones. Aitum Vertical documenta un lienzo separado y la vinculación de escenas normales y verticales: [Aitum Vertical](https://obsproject.com/forum/resources/aitum-vertical.1715/). Su documentación también señala que los límites de las salidas simultáneas dependen del hardware y del ancho de banda: [documentación de salidas](https://aitum.notion.site/0c95a04823d2426b8c2e8d199d1dced1?pvs=25). Esto describe la producción de las dos composiciones; no se ha configurado ningún destino ni cuenta de emisión.

Prueba primero una grabación de las dos composiciones. Comprueba lectura de minimapa, nombres y estadísticas en un teléfono, cambios de escena y una sola mezcla de audio por salida para evitar duplicar el sonido de las referencias. El equipo y la conexión no se han medido, por lo que este arte no garantiza capacidad de codificar dos salidas a la vez.

## Espacio del interfaz móvil

Se reserva una franja derecha de 120 px y se concentra el contenido principal entre y 140 e y 1648; la parte baja queda despejada para el interfaz. Son márgenes de trabajo aproximados, no una zona segura oficial garantizada. Los botones, comentarios y elementos del directo pueden cambiar; revisa la composición real en un teléfono y ajusta si hay superposiciones.

## Otras pantallas incluidas

- Iniciamos sin reloj, pausa y Finalizamos.
- Equipos en juego: versiones fijas de 12 y 15, con recuadros para logos y nombres vacíos.
- Tabla de posiciones: versiones fijas de 12 y 15, dos columnas; el primero tiene cuatro recuadros de personajes y un logo, sin imágenes insertadas. Incluye campos para puntos, eliminaciones y booyah.
- Top 15 killers:15 puestos fijos con espacio para jugador, equipo, logo y eliminaciones.

Las tablas ocupan una escena completa; no están pensadas como una franja encima del juego. Abrevia nombres muy largos para mantenerlos legibles en un teléfono.

## Para la IA que integra la aplicación

SVG/ contiene el arte editable y PNG/ las exportaciones. integracion.json detalla cada campo, línea base, tamaño, ancho máximo, huecos de video y recortes. Los SVG llevan fuentes incrustadas para que puedan abrirse por separado.

Incrusta el SVG en la aplicación y escribe datos con textContent en sus ids. Para imágenes, configura href en los nodos image de logos y personajes. Los grupos con sufijo -marco son los recuadros de guía; pueden ocultarse al cargar la imagen. El marcador sala y el nombre de mapa de las escenas de partida son valores de ejemplo editables; la aplicación debe sincronizarlos con la sala real.

Este paquete incluye arte, medidas y análisis. No conecta resultados en vivo ni modifica tu OBS.
