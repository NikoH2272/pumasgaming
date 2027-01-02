# Análisis del arte de transmisión · Pumas Gaming

## Alcance
Revisión visual de los 23 PNG de `D:\7. desarrollos\backup\escri\OBS STUDIO`, sus dimensiones y transparencia; comparación con la portada local (`index.html`, `inicio.css`) y la herramienta de mapas (`entrenamientos/caidas.js`). La carpeta también contiene dos WebM y un archivo de audio. No se reprodujeron los videos ni el audio; su duración, sonido y transparencia quedan sin verificar. No se inspeccionó la configuración de escenas de OBS ni una transmisión real.

## Diagnóstico
Hay piezas suficientes como referencia para inicio, equipos, partida, cámaras, pausa, cierre y transición. No constituyen todavía un paquete Pumas: mezclan Bullet, LorosGG/Stellar y Kahos, con jugadores, narradores, patrocinadores y nombres de eventos de esas identidades. No asumir que esos equipos o personas participan en el siguiente evento.

La portada de Pumas define negro #141414, dorado #DCCC9C, blanco #F2F2F2, Barlow Condensed para titulares y Barlow para información. Esa es la dirección recomendada para mantener relación con la página. La variante Crazy Pumas de las presentaciones locales usa rojo y negro; conviene usarla solo cuando el evento corresponda a esa marca.

## Inventario y uso

| Piezas | Formato | Evaluación |
|---|---|---|
| Bullet: mapas 1–6 | 981 × 348, RGBA | Indicadores parciales para superponer al juego. Identidad azul, amarillo y bala; texto fijo «Gran final». No usar esa etiqueta en entrenamientos regulares. |
| Raíz: EQUIPOS.png | 1280 × 720, RGB | Lámina de 15 logotipos, sin nombres ni slots visibles. El espectador nuevo no puede identificar fácilmente cada equipo. |
| Raíz: INICIO.png | 1280 × 720, RGB | Pantalla de Stellar/Loro Squad; no presenta el evento Pumas, horario ni cuenta regresiva. |
| Kahos: dos imágenes | 1920 × 1080, RGBA | Inicio y cierre con ilustración dorada. Formato adecuado como base horizontal, pero identidad y texto corresponden a otro evento. |
| LorosGG: EQUIPOS EN JUEGO | 1672 × 941, RGB | Rejilla con logos y patrocinio integrado; necesita nombres, slots y participantes confirmados. |
| LorosGG: dos FACE CAM | 1920 × 1080, RGBA | Marcos con nombres Bayson y Xavy Becker. Son lienzos completos con marco localizado: colocarlos conservando sus coordenadas o recortarlos cuidadosamente. |
| LorosGG: Fondo face came | 1672 × 941, RGB | Fondo para escena de comentaristas; no incluye por sí solo cámaras ni nombres editables. |
| LorosGG: INICIAMOS 1, INICIAMOS y VOLVEMOS | 1681 × 929, RGBA | Inicio, cierre y pausa con fotos de jugadores y marcas incrustadas. Atención: INICIAMOS.png dice «FINALIZAMOS»; INICIAMOS 1.png dice «INICIAMOS». |
| LorosGG: mapas 1–6 | 981 × 348, RGBA | Indicadores parciales; mantener proporción y probar lectura sobre el juego. |
| ORIGINAL TRANSI y STINGER | WebM | Posibles transiciones; comprobar reproducción, canal alfa y momento de cobertura antes de configurar el corte en OBS. |
| Dismantled Toys… | .mp3.mpeg | Audio presente. El nombre y la extensión no verifican códec, licencia ni condiciones de uso. |

RGBA significa que existe un canal alfa; no garantiza que toda la pieza tenga zonas transparentes útiles.

## Mapas: diferencia concreta

| Ronda | Bullet | LorosGG |
|---|---|---|
| 1 | Bermuda | Bermuda |
| 2 | Purgatorio | Purgatorio |
| 3 | Nexterra | Nexterra |
| 4 | Kalahari | Kalahari |
| 5 | Solara | Solara |
| 6 | Purgatorio | Bermuda |

El sexto mapa depende del calendario del evento y debe confirmarse antes de emitir. La página local contempla esos cinco nombres de mapas, pero esa lista no establece el orden de una jornada. Los archivos son rótulos de ronda, no mapas tácticos ni pantallas de caídas.

## Paquete propuesto según la página

Trabajar en un lienzo maestro de 1920 × 1080. Usar PNG con transparencia para elementos sobre el juego y fondos completos para las escenas de espera. No estirar las piezas de 981 × 348 a pantalla completa. Las imágenes de 1280 × 720 pierden definición al ampliarse; para el paquete final conviene recomponer títulos y logos desde sus fuentes.

1. **Inicio:** logo Pumas, nombre del evento, fecha, hora y cuenta regresiva; dirección pumasgaming.com.
2. **Equipos:** slot, nombre y logo de cada participante. Si son 12, rejilla 4 × 3; si son 15, 5 × 3. No deducir el cupo real del arte antiguo.
3. **Partida:** rótulo compacto «MAPA 01 / 06 · BERMUDA», marca discreta y evento. Definir su ubicación viendo el HUD real del observador para no cubrir minimapa, bajas, equipos vivos ni avisos.
4. **Comentaristas:** dos cámaras, nombres editables y nombre del evento.
5. **Pausa:** «YA VOLVEMOS», siguiente ronda y tiempo estimado cuando esté disponible.
6. **Resultados del mapa:** posición, equipo, eliminaciones y puntos con reglas del evento. No reutilizar automáticamente el PR semanal de la web como puntaje de una ronda.
7. **Tabla general:** acumulado, partidas jugadas y desempates del evento.
8. **Booyah / ganador:** equipo ganador y ronda, alimentados con resultado confirmado.
9. **Cierre:** campeón o clasificación final, agradecimiento y próxima fecha confirmada.
10. **Transición:** versión de marca Pumas, probada en OBS antes del directo.

Los puntos 6–9 no aparecen como piezas dedicadas completas de Pumas en la carpeta revisada. Tampoco se encontró una miniatura específica de YouTube ni archivos editables de diseño; los PNG tienen su texto incrustado.

## Prioridades

- Resolver marca del evento, equipos participantes y sexto mapa.
- Unificar tipografía, paleta y logo con la portada Pumas.
- Añadir nombres y slots a la lámina de equipos.
- Preparar resultados y tabla general con datos confirmados.
- Normalizar nombres: 01-inicio, 02-equipos, 03-partida, 04-casters, 05-pausa, 06-resultados, 07-general, 08-cierre. Guardar rótulos de mapa aparte.
- Verificar en una grabación local la lectura a tamaño pequeño, transparencias, recortes, HUD y transiciones. La carpeta de arte por sí sola no permite validar la emisión.

## Material de revisión

`obs-contacto.jpg` contiene una hoja de contacto de los 23 PNG. Se conserva el material original sin cambios. Este documento es un análisis y una especificación de adaptación; no es un paquete nuevo listo para importar a OBS.
