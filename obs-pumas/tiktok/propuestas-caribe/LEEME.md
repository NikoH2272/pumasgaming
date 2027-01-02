# Tres referencias · Pumas Caribe

Tres composiciones verticales 1080 × 1920, sin cámara, con una sola ventana de juego y tres espacios para patrocinadores. Basadas en el póster del roster campeón de la portada de Pumas: negro, oro envejecido, humo, piedra y estética de campeonato. Se conservaron los diseños anteriores.

1. Monumento Caribe: escultura felina, humo y titular del campeonato. Prioriza presencia de marca; juego en el centro.
2. Arena Caribe: arquitectura de estadio y trofeo. Juego más arriba y marca debajo; la propuesta más directa para seguir la partida.
3. Legado Pumas: textura gráfica, diagonales y oro mate. Menos ceremonial, más adaptable a transmisiones habituales.

PNG/ contiene los overlays reales con el hueco del juego transparente. PREVIAS/ y TRES-REFERENCIAS.jpg son maquetas de revisión: la cuadrícula y las palabras CAPTURA DEL JUEGO y SPONSOR solo aparecen en esas maquetas, no en los PNG finales.

Los sponsors no se inventaron: son tres recuadros vacíos para integrar los logos reales. Los SVG incluyen ids sponsor-0, sponsor-1, sponsor-2, sala, mapa y web. integracion.json contiene las coordenadas. Los titulares, la sala y el mapa de las maquetas son textos editables, no se sincronizan con el juego automáticamente.

El hueco del juego mide936 ×526,5, proporción16:9. Coloca debajo una captura limpia y ajusta sin deformar: escala48,75 % para1920 ×1080. No reutilices una captura de la emisión horizontal con el overlay ya pegado. La posición Y cambia según la propuesta:660,350 y764. Se mantuvo margen de trabajo para el interfaz móvil, pero hay que comprobarlo en el dispositivo real.

Fondos creados con la herramienta integrada imagegen tomando el póster de Pumas como referencia de estilo. Los tres fondos se guardaron en assets/. Tipografía, logo Pumas, sponsors y huecos de video se compusieron como interfaz SVG editable, exportada en Chrome. No se añadieron música, jugadores ficticios ni logos de patrocinadores.


## Editor y títulos

Abre editor.html. Cada uno de los tres diseños tiene cinco variantes de título: Caribe, Iniciamos, En directo, Pausa y Finalizamos. Las quince exportaciones listas están en PNG/ con el sufijo del estado. Los titulares se ajustan al ancho disponible conservando su estilo.

Se pueden cambiar títulos, subtítulo, sala, mapa y web; agregar tres logos de sponsors; activar o cerrar la transparencia del juego; y descargar PNG o SVG con los datos insertados. Guarda datos en JSON para retomarlos después. Las imágenes se procesan localmente en el navegador y quedan incrustadas en la exportación.

Los tres artes incluyen «Impulsado por ProyectN» y exactamente el logo blanco proporcionado por el usuario, conservado en assets/proyectn.png. Su composición se ajustó mediante un viewBox SVG para no cambiar la imagen original. La marca ProyectN queda separada de los tres espacios para sponsors.

Consulta INTEGRACION-EDITABLE.md para los ids, campos y API del editor. No hay conexión automática con resultados ni modificación de OBS.
