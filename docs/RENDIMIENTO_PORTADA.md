# Mediciones locales — portada

## Segunda revisión: LCP móvil persistente

Se comprobó que la primera revisión ya estaba publicada: el dominio devolvía el HTML nuevo, pero seguía alcanzando 69/100 y LCP 5,44 s en una medición móvil simulada. El arranque todavía solicitaba scripts y el CSS completo de iconos antes de confirmar el primer contenido visible.

Cambios de esta revisión:

- `inicio.js` espera la entrada `first-contentful-paint` antes de solicitar los servicios, las herramientas y Analytics. En navegadores sin Paint Timing se usa el evento de carga y dos cuadros. No se espera una interacción ni un temporizador de varios segundos para traer el calendario.
- Las descargas de scripts se hacen en paralelo, conservando su orden de ejecución. El calendario y los inicializadores de la herramienta funcionan también cuando DOMContentLoaded ya ocurrió.
- Se elimina la consulta de rankings históricos duplicada en la portada; el ranking semanal sigue a cargo de `entrenamientos.js`.
- La portada usa un sprite SVG de Font Awesome Free y deja su biblioteca completa para el contenido dinámico posterior. No se esconde contenido ni se detecta al auditor.
- Una hoja CSS minificada conserva el orden de las cinco originales. Generar con `npm run build:inicio`; comprobar con `node scripts/compilar-inicio.cjs --check`. Los archivos originales siguen siendo la fuente editable.
- Se evita la animación de entrada de la portada mediante `data-sin-animaciones`; los demás portales conservan su comportamiento.

Comparación antes/después en el mismo equipo, ambos servidos localmente con gzip, usando el estado de HEAD anterior a estos cambios como referencia:

| Perfil | Antes | Después |
| --- | ---: | ---: |
| Móvil, simulación estándar: rendimiento | 78/100 | 98/100 |
| Móvil, simulación estándar: LCP | 5,38 s | 2,33 s |
| Móvil, red/CPU limitadas realmente: rendimiento | 78/100 | 87/100 |
| Móvil, red/CPU limitadas realmente: LCP | 3,00 s | 2,11 s |
| Móvil, CLS, ambos métodos | 0 | 0 |
| Escritorio: rendimiento | — | 100/100 |
| Escritorio: LCP | — | 0,21 s |

Accesibilidad y SEO: 100/100 en las mediciones finales. La prueba real móvil aún registró TBT de 413 ms; queda trabajo de ejecución después del primer renderizado. Son mediciones individuales de laboratorio, no una garantía para todos los dispositivos ni una medición del nuevo código en producción.

La prueba funcional confirmó que los servicios empezaban a descargarse a los 385 ms, después del primer contenido visible a los 316 ms; calendario cargado con datos reales, portal `principal` correcto, menú y Escape funcionando, PNG descargado, sin errores JavaScript y sin desbordamientos en los tres tamaños. También se verificó el botón de caídas: seis PNG de 1080 × 1350, selección restaurada y estilo inicial Pumas.

Los resultados siguientes se conservan como historial de la primera revisión.

17 de noviembre de 2026. Chrome 157, Lighthouse local. Mismo equipo, sin publicar cambios. Las cifras son pruebas de laboratorio, no datos de usuarios reales.

## Escritorio: perfil estándar de Lighthouse

| Indicador | Antes | Después |
| --- | ---: | ---: |
| Rendimiento | 89/100 | 100/100 |
| Accesibilidad | 98/100 | 100/100 |
| SEO | 100/100 | 100/100 |
| LCP | 0,61 s | 0,52 s |
| CLS | 0,191 | 0,002 |
| Transferencia inicial | 37,6 MB | 1,46 MB |

## Móvil: limitación real con DevTools

Se realizó una segunda comparación con `--throttling-method=devtools`: limita realmente la red y CPU durante la carga en lugar de extrapolar los tiempos.

| Indicador | Antes | Después |
| --- | ---: | ---: |
| Rendimiento | 67/100 | 79/100 |
| LCP | 3,60 s | 2,88 s |
| CLS | 0,083 | 0 |
| Transferencia registrada | 8,19 MB* | 1,46 MB |

*La prueba anterior alcanzó el tiempo límite de carga, por lo que su transferencia es parcial y sus métricas pueden estar incompletas. No constituye una comparación definitiva. La prueba final terminó sin advertencias; accesibilidad y SEO: 100/100. El LCP móvil todavía supera el objetivo de 2,5 s.

## Límite de la simulación móvil

El perfil móvil simulado estándar pasó de 84/100 (LCP 2,85 s) a resultados de 74–78/100 (LCP 5,8–7,2 s) durante las iteraciones. El LCP observado en esas mismas trazas estuvo cerca de 0,2–0,3 s sin limitar la red. No se presentan esas puntuaciones como una mejora. La discrepancia motivó la medición adicional con DevTools; ambos métodos son distintos y sus puntuaciones no deben mezclarse.

La siguiente validación debe hacerse con PageSpeed Insights en el dominio publicado, con varias repeticiones y un teléfono real. La reducción de transferencia, el aplazamiento del video y la estabilidad del diseño están comprobados; no se garantiza una puntuación móvil de 90 ni un LCP menor a 2,5 s.

## Pruebas de funcionamiento

- Generar una tabla desde un archivo `.log` y descargar el PNG real con html2canvas cargado bajo demanda.
- Abrir el menú y cerrarlo con Escape, devolviendo el foco al botón.
- Sin desbordamiento horizontal a 360, 768 y 1440 px.
- Sin descarga automática de MP4 con movimiento reducido.
- Sin errores JavaScript al cargar la portada y con atributos alt en las imágenes renderizadas.
- Las cuatro pruebas existentes de métricas pasan.

Las capturas y los JSON completos de Lighthouse se generaron en la carpeta temporal local `C:/Users/nicolas/AppData/Local/Temp/`, con prefijo `pumas-`. Las dependencias de auditoría se instalaron fuera del repositorio, en `pumas-audit-tools`; no se añadieron dependencias de producción.

## Tercera revisión: consultas de las cifras (29 de diciembre de 2026)

Las cuatro cifras de la portada pedían dos consultas por cada entreno (48 entrenos: 96 lecturas y 96 preflights) y crecían con cada uno. Ahora `entrenamientos.js` lee las salas en bloques de 50 entrenos (4 lecturas hoy) con las mismas cifras resultantes: 48 entrenos, 33.096 kills, 263 salas, 453 equipos. Los pósters de los jerseys se piden al acercarse.

Lighthouse móvil, local con gzip, Analytics sin enviar datos, mediana de 3 pasadas:

| Indicador | Antes | Después |
| --- | ---: | ---: |
| Simulado: rendimiento / LCP / TBT | 87 / 3,53 s / 225 ms | 91 / 3,45 s / 99 ms |
| DevTools: rendimiento / LCP / TBT | 77 / 2,74 s / 626 ms | 92 / 2,52 s / 194 ms |
| Peticiones | 242 | 56 |
| Transferencia | 1.693 KB | 1.471 KB |

Accesibilidad y SEO 100, CLS 0. Pendiente: Font Awesome completo (unos 270 KB para dos iconos de `portal-kit`), Analytics (unos 180 KB) y la foto de portada (133 KB). No se midió el dominio publicado.
