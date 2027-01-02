# Arte para integrar en una aplicación

Estos archivos son interfaces vectoriales reales. No son capturas con cifras inventadas. La tabla y el Top 15 tienen espacios de datos vacíos; los encabezados y números de puesto forman parte del arte.

## Entregables principales

- tabla-posiciones-12.svg: capacidad fija de 12 equipos, dos columnas de seis. El primer equipo tiene una tarjeta destacada, cuatro recuadros vacíos para personajes y un recuadro grande para su logo. Las otras once filas incluyen recuadro para logo.
- tabla-posiciones-15.svg: capacidad fija de 15 equipos; puestos 01–08 a la izquierda y 09–15 a la derecha. Mismo tratamiento del líder y logos en todas las filas. tabla-posiciones.svg es un alias de esta variante.
- equipos-12.svg y equipos-15.svg: pantalla de equipos en juego; exactamente 12 o 15 tarjetas, cada una con recuadro vacío para logo y campo de nombre. equipos.svg equivale a la versión de 15.
- matchday-12.svg y matchday-15.svg: arte vertical para Instagram, 1080 × 1350 (4:5), con 12 o 15 espacios fijos para logos y nombres, más evento, fecha y hora. No lleva imágenes de personajes.
- top-15-killers.svg: 15 jugadores, tres bloques de cinco; puesto, jugador, equipo y eliminaciones.
- contador-salas.svg: overlay transparente de 1920 × 1080, contador y mapa en x1562, y938, ancho350, alto134 (abajo a la derecha), acento dorado. marca-pumas.svg coloca Pumas debajo del minimapa en x4, y346, ancho278, alto74, acento dorado. partida.html y los ocho overlay-mapa-* combinan ambas piezas. Los PNG se reemplazaron en sus rutas originales.
- campos.json: coordenadas, tamaños, alineación y ancho máximo recomendado de los campos de texto.
- ../PNG/*-ARTE-SIN-DATOS.png: exportaciones del arte listas para usar como fondo detrás de texto dinámico en Canvas, HTML, React, Qt o similares. La numeración de puestos está incluida.
- ../tabla-posiciones.html, ../top-15-killers.html, ../contador-salas.html: ejemplos funcionales que aplican ../config.js. Funcionan sin servicios externos.

## Estrategia recomendada

Incrustar el SVG como elemento inline en la aplicación. Mantener viewBox="0 0 1920 1080" y escalar proporcionalmente. Los textos tienen id estable; reemplazar textContent sin reconstruir el arte. Usar siempre texto, nunca innerHTML para datos recibidos del juego. Las fuentes se incluyen dentro de los SVG y se distribuyen además en assets/.

Tabla, índice i de 0 a 11 en la variante de 12, o de 0 a 14 en la de 15:

```js
svg.querySelector('#equipo-'+i).textContent = equipo.nombre;
svg.querySelector('#booyah-'+i).textContent = equipo.booyah;
svg.querySelector('#elims-'+i).textContent = equipo.kills;
svg.querySelector('#puntos-'+i).textContent = equipo.puntos;
svg.querySelector('#logo-'+i).setAttribute('href', equipo.logo);
// Solo para el equipo líder, cuatro imágenes elegidas por la aplicación:
equipoLider.personajes.slice(0,4).forEach((ruta,k) => {
  svg.querySelector('#personaje-0-'+k).setAttribute('href', ruta);
});
```

Top 15, índice i de 0 a 14:

```js
svg.querySelector('#jugador-'+i).textContent = jugador.nombre;
svg.querySelector('#equipo-'+i).textContent = jugador.equipo;
svg.querySelector('#kills-'+i).textContent = jugador.kills;
```

Contador:

```js
svg.querySelector('#sala').textContent = 'SALA '+String(sala).padStart(2,'0')+' / '+String(total).padStart(2,'0');
svg.querySelector('#mapa').textContent = mapa;
```

Cabecera y pie: ids evento, etiqueta, titulo, web, pie-derecho. En la tabla, `logo-0` es el logo del líder; `logo-1` hasta `logo-11` o `logo-14` corresponden a los otros puestos. `personaje-0-0` a `personaje-0-3` son los cuatro espacios del líder. Los SVG y PNG se entregan sin imágenes de personajes ni logos de participantes. Los recuadros son parte del arte; para ocultar su borde al cargar una imagen, oculta el grupo `${id}-marco`. El logo Pumas de la cabecera identifica la transmisión.

Las regiones de imagen están en campos.json con `type: "image"`, x, y, width y height. Al dibujar sobre PNG, colocar imágenes dentro de esos rectángulos usando ajuste contain y conservar la proporción. Para personajes, alinear abajo. El líder ocupa más altura y las filas restantes de la columna izquierda son compactas. Usa las coordenadas de la variante correspondiente: no son iguales entre 12 y 15. Cada Match Day declara su propio canvas de 1080 × 1350 en el manifiesto; los demás usan el canvas general de 1920 × 1080.

En Equipos en juego y Match Day: los ids son `logo-i` y `equipo-i`. En Match Day los campos adicionales son `evento`, `fecha` y `hora`. En config.js, usa `fecha` y `horario`; el HTML asigna `horario` al campo visual `hora`. Los PNG base no incluyen datos de ejemplo ni logos de participantes.

## Datos de entrada

```json
{
  "equipos": [
    {"nombre": "NOMBRE DEL EQUIPO", "logo": "logos/equipo.png", "personajes": ["personajes/uno.png", "personajes/dos.png", "personajes/tres.png", "personajes/cuatro.png"], "booyah": 0, "kills": 0, "puntos": 0, "killsMapa": 0, "puntosMapa": 0}
  ],
  "topKillers": [
    {"nombre": "NOMBRE DEL JUGADOR", "equipo": "NOMBRE DEL EQUIPO", "kills": 0}
  ],
  "salaActual": 1,
  "mapas": ["BERMUDA", "PURGATORIO", "NEXTERRA", "KALAHARI", "SOLARA", "POR CONFIRMAR"]
}
```

Ejemplo de un registro, no una lista completa ni datos reales. La aplicación debe cargar exactamente 12 o 15 equipos y seleccionar el arte correspondiente; esas son las únicas capacidades. Los ejemplos HTML ordenan por puntos o eliminaciones de mayor a menor; las reglas de desempate deben añadirse según el evento. El Top 15 mantiene 15 jugadores, independientemente de la cantidad de equipos. Reducir fuente, abreviar o truncar nombres que excedan maxWidth; evitar superponer texto en las columnas numéricas.

Si la aplicación dibuja sobre el PNG, usar las coordenadas de campos.json (baseline es la línea base de texto) y las mismas fuentes de assets/. En ese caso no volver a dibujar los puestos, títulos ni encabezados ya incluidos.

Las imágenes no incluyen una conexión con el juego, una base de datos ni un cálculo de puntuaciones. Tampoco contienen música. Todo el arte se entrega para emisión horizontal en YouTube.
