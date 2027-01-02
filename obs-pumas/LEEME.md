# Pumas Gaming · Paquete para OBS y YouTube

Paleta basada en Hud_Pic: carbón #101111, oro #DCCC9C, crema #F6E9C3 y acento amarillo #EDB92F. Tipografía Barlow / Barlow Condensed y logo del proyecto. Los archivos originales de Hud_Pic y OBS STUDIO permanecen intactos.

## Empezar

Abre index.html. Incluye las escenas y un editor de datos que descarga config.js. Reemplaza config.js en esta carpeta al cambiar los datos. Los equipos son espacios pendientes de completar; no representan participantes confirmados. El sexto mapa también está pendiente.

## Usar en OBS

Configura el lienzo en 1920 × 1080.

- PNG: añade una fuente Imagen y elige el archivo en PNG/. Conserva su proporción. Los overlays de partida, cámara y lowerthird incluyen transparencia real.
- HTML: añade una fuente Navegador, activa Archivo local, selecciona la escena HTML y establece ancho 1920, alto 1080. Actualiza la fuente después de reemplazar config.js. Los archivos HTML, CSS, JS y assets deben permanecer juntos.
- Inicio: inicio.html y 01-INICIAMOS.png muestran «INICIAMOS EN BREVE», sin reloj ni cuenta atrás.
- Tabla de posiciones: dos columnas, líder destacado con cuatro recuadros para personajes y un logo grande; las demás filas tienen recuadros para logos. Se entrega solo el arte vacío para que la aplicación coloque las imágenes. Consulta integracion/INTEGRAR-EN-APLICACION.md y campos.json.
- Cámaras: coloca las capturas debajo de casters.html o PNG/casters.png. Cámara izquierda: x80, y300, ancho860, alto484. Derecha: x980, y300, ancho860, alto484. camara.html ofrece un solo marco con alfa.
- Partida: coloca PNG/overlay-mapa-N.png encima de la captura, a tamaño completo 1920 × 1080. Contador y mapa abajo a la derecha: x1562, y938, 350 × 134, acento dorado. Marca Pumas debajo del minimapa: x4, y346, 278 × 74, acento dorado. Estas posiciones se ajustaron a la captura de juego suministrada. El resto del lienzo es transparente.
- Mapas HTML: mapa.html?ronda=2 y partida.html?ronda=2 seleccionan una ronda si se sirven por URL. En modo Archivo local, los PNG numerados son la opción directa para seis fuentes separadas.
- Transición: usa transicion.webm como Stinger, punto de transición 750 ms, duración aproximada 1533 ms. Es silenciosa y contiene alfa. El barrido cubre completamente la imagen entre 600 y 900 ms. transicion.html es la versión editable de referencia; una fuente de navegador no equivale por sí sola a una transición Stinger.
- Para resultados por ronda, usa killsMapa y puntosMapa. Para la general, kills y puntos. Los valores null muestran «—». Las tablas ordenan por puntos; los empates deben resolverse según el reglamento antes de emitir. No se conecta automáticamente a Supabase ni al juego.
- Booyah: cambia ganador por el nombre del equipo ganador confirmado.

## Archivos

PNG/ contiene las escenas estáticas y las variantes de mapa. miniatura.png tiene 1920 × 1080; miniatura-youtube.jpg es la versión 1280 × 720. vista-general.jpg permite revisar todas las piezas. Las zonas transparentes pueden verse negras en algunos visores.

Para logos propios crea logos/ y configura rutas como logos/equipo.png. Usa exactamente 12 o 15 equipos y selecciona los archivos con el sufijo correspondiente. Se entregan PNG y SVG de Equipos en juego, Tabla de posiciones y Match Day para ambas capacidades. El Match Day es 1080 × 1350, para Instagram 4:5. Los recuadros de logos y personajes se entregan vacíos. Los nombres muy largos deben abreviarse para asegurar lectura en transmisión.

## Reexportar

En el repositorio de Pumas: node obs-pumas/exportar.mjs. Requiere Node 22 o superior y Chrome/Edge instalado; el renderizador usa el cliente CDP del repositorio. Reexporta después de editar datos para actualizar los PNG. Las escenas HTML funcionan sin Node ni conexión a internet.

## Validación

Escenas renderizadas en Chrome a 1920 × 1080, recursos locales y fuentes verificadas. Se revisaron las capturas, el alfa y el barrido. No se cambió tu configuración de OBS, no se inició una emisión y todavía hace falta probar la composición con tu captura de juego y cámaras.
