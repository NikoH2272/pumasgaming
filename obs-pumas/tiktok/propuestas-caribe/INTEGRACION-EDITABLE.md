# Caribe · Variables, logos y ProyectN

## Archivos

- editor.html: editor local de las tres composiciones. No requiere instalación ni servidor.
- plantillas.js: las tres plantillas SVG completas, fuentes, manifiesto y títulos predefinidos.
- arte-runtime.js: aplica datos y ajusta títulos al ancho; genera el PNG o SVG.
- variantes.json: lista de las cinco variantes por diseño y las quince exportaciones PNG.
- integracion.json: posición del juego, recuadros de sponsors, ids y titulares originales.
- assets/proyectn.png: archivo exacto adjuntado por el usuario; no se sustituyó por una versión generada ni por el logo 3D verde.

El footer incluye `impulsado-proyectn`, `powered-label`, `powered-name` y `proyectn-logo`. El logo blanco conserva su archivo original y se encuadra mediante viewBox281168632874, que muestra la zona visible sin editar sus píxeles. No ocupa ninguno de los tres espacios para patrocinadores.

## Campos

Titulares: `titular-0`, `titular-1` y, en Monumento, `titular-2`. El número de líneas se conserva por composición. Subtítulo: `logro`. Sala: `sala`. Mapa: `mapa`. Web: `web`. Monumento incluye además `evento`.

Sponsors: imágenes SVG `sponsor-0`, `sponsor-1`, `sponsor-2`. Los grupos `sponsor-i-marco` contienen los recuadros de arte. Cargar logos con proporción conservada; el editor admite PNG, JPG y WebP de hasta5MB por archivo. Las imágenes se incrustan como dataURL. Los campos se escriben como texto y nunca se interpretan como HTML.

## Datos del editor

```json
{
  "version": 1,
  "design": "01-MONUMENTO-CARIBE",
  "preset": "en-directo",
  "titles": ["PUMAS", "EN DIRECTO", "FREE FIRE"],
  "badge": "ENTRENAMIENTOS OFICIALES",
  "sala": "SALA 01 / 06",
  "mapa": "BERMUDA",
  "web": "pumasgaming.com",
  "evento": "ENTRENAMIENTOS PUMAS",
  "showGame": true,
  "sponsors": ["", "", ""]
}
```

Las rutas de designs son exactamente01-MONUMENTO-CARIBE,02-ARENA-CARIBE y03-LEGADO-PUMAS. Los presets soncaribe, iniciamos, en-directo, pausa yfinalizamos. Los arrays titles deben tener tres líneas en Monumento y dos en los otros diseños. El editor reduce automáticamente el tamaño de títulos largos y avisa si aún exceden el espacio. Los tres diseños conservan sus fondos y proporciones originales.

`showGame: true` deja el hueco transparente. `false` muestra el fondo completo en esa zona, para pantallas de espera. Los PNG preexportados mantienen el hueco transparente; se pueden personalizar desde el editor sin tocar el archivo fuente.

## API disponible al abrir editor.html

```js
const datos = window.PumasArte.getConfig();
await window.PumasArte.loadConfig(datos);
const blobPNG = await window.PumasArte.exportPNG();
```

Para una aplicación con SVG inline también se puede usar `ArteRuntime.apply(svg, datos)`, `ArteRuntime.serialized(svg)` y `ArteRuntime.png(svg)`. La aplicación debe manejar la fuente de video y sus propios datos en vivo. Los márgenes móviles son aproximados y requieren comprobarse en el dispositivo de emisión.
