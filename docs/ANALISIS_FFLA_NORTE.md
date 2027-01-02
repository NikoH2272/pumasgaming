# Tabla de resultados FFLA Región Norte: análisis

## Qué hay hoy
| Pieza | Sirve | Límite para este caso |
|---|---|---|
| `portal-kit/imagenes-resultados.js` | Imagen 4:5 con sala por sala, booyahs, kills y total | Muestra 16 equipos; parte de replays, .log o .csv |
| `resultados-base/index.html` | Lee .log, renombra equipos y exporta imagen | Columnas de máximo 6 salas; solo .log |
| `torneos/ver.html` + `sql/35` y `36` | Tablas de torneos en Supabase | Desempata por kills (sin booyah) y no encontré pantalla de admin que cargue resultados |
| FFLA Caribe en `index.html` | Cifras del campeón y del roster | Escritas a mano, no hay tabla |

## Recomendación
- **Página propia y estática:** `torneos/ffla-norte/` con `index.html` y `datos.js`. Sin SQL ni panel: los datos se pegan una vez y la página calcula la tabla.
- **Origen:** texto pegado, sala por sala. Si existen los .log, se usa el mismo formato que ya lee el sitio y se evita transcribir.
- **Imagen descargable 4:5 (1080×1350):** sí, con un botón (html2canvas, como el resto del sitio). Con más de 16 equipos, dos imágenes.
- **Portada:** un enlace a la página, después; no hace falta para publicarla.

## Columnas
- **Web:** `# · Equipo · S1…Sn · Booyah · Kills · Pts posición · Total`
- **Imagen:** `# · Equipo · Booyah · Kills · Total` (con hasta 6 salas caben también S1…Sn)

## Fórmula (la del sitio)
- Posición: 1.º 12 · 2.º 9 · 3.º 8 · 4.º 7 · 5.º 6 · 6.º 5 · 7.º 4 · 8.º 3 · 9.º 2 · 10.º 1 · 11.º en adelante 0.
- Cada kill: 1 punto. **Total** = suma de todas las salas (el PG del `README.md`).
- Desempate: Total → Booyah → Kills (como las imágenes del sitio).
- PR (PG ÷ sesiones) no aplica a un torneo.

Falta confirmar que la FFLA Norte use esta misma escala y desempate.

## Qué debe entregar Nicolás
1. Nombre oficial, fase (grupos, final…), fecha y cantidad de salas.
2. Por sala: posición, equipo y kills de cada equipo. El nombre del equipo, escrito igual en todas.
3. Opcional: logo de la FFLA Norte, equipos a destacar (p. ej. los clasificados) y top de killers.

Formato para pegar (`posición; equipo; kills`), reemplazando lo que está entre `< >`:

```
TORNEO: FFLA Región Norte
FASE: <fase>
FECHA: <dd/mm/aaaa>

SALA 1 - <mapa>
1; <equipo>; <kills>
2; <equipo>; <kills>

SALA 2 - <mapa>
1; <equipo>; <kills>
2; <equipo>; <kills>

KILLERS (opcional)
<jugador>; <equipo>; <kills totales>
```

Si solo hay totales oficiales: `puesto; equipo; booyah; kills; puntos totales` (la tabla sale sin columnas por sala).
