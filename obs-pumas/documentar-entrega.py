"""Entrega portátil y documentada del arte aprobado a la carpeta gráfica ProyectN."""
from pathlib import Path
from datetime import datetime,timezone
import shutil,json,hashlib,xml.etree.ElementTree as ET
from PIL import Image

repo=Path(__file__).resolve().parent.parent
source=Path(r'C:\Users\nicolas\Desktop\Hud_Pic\Pumas_YouTube')
dest=Path(r'C:\Users\nicolas\Desktop\PROYECTN\arte-overline')
dest.mkdir(parents=True,exist_ok=True)
art=dest/'artes'
shutil.copytree(source,art,dirs_exist_ok=True,ignore=shutil.ignore_patterns('revisiones'))
docs=dest/'docs';docs.mkdir(exist_ok=True)
sources=dest/'fuentes';(sources/'lib').mkdir(parents=True,exist_ok=True)
shutil.copy2(repo/'.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs',sources/'lib/cdp.mjs')
shutil.copy2(repo/'obs-pumas/renderizar-portatil.mjs',sources/'renderizar.mjs')

files=[]
for path in sorted(art.rglob('*')):
 if not path.is_file():continue
 rel=path.relative_to(dest).as_posix();data=path.read_bytes();digest=hashlib.sha256(data).hexdigest()
 original=source/path.relative_to(art)
 assert digest==hashlib.sha256(original.read_bytes()).hexdigest(),rel
 item={'path':rel,'bytes':len(data),'sha256':digest,'extension':path.suffix.lower()}
 if path.suffix.lower() in ['.png','.jpg','.jpeg','.webp']:
  with Image.open(path) as im:
   item.update(width=im.width,height=im.height,mode=im.mode)
   item['transparent']=bool('A' in im.getbands() and im.getchannel('A').getextrema()[0]<255)
 elif path.suffix.lower()=='.svg':
  svg=ET.fromstring(data);item.update(width=svg.get('width'),height=svg.get('height'),viewBox=svg.get('viewBox'))
 files.append(item)
(dest/'inventario.json').write_text(json.dumps({'version':1,'generatedUTC':datetime.now(timezone.utc).isoformat(),'files':files},ensure_ascii=False,indent=2),encoding='utf8')

base='artes/TikTok_Vertical/Propuestas_Caribe'
names=['01-MONUMENTO-CARIBE','02-ARENA-CARIBE','03-LEGADO-PUMAS']
manifest={
 'version':1,'name':'arte-overline','language':'es','sourceOfTruth':'SVG y manifiestos locales; PNG son exportaciones estáticas',
 'brand':{'primary':'Pumas Gaming','poweredBy':'ProyectN','palette':{'black':'#101111','gold':'#DCCC9C','champagne':'#E4D0A3','white':'#F5F0E1'},'proyectnLogo':base+'/assets/proyectn.png'},
 'fixedTeamCounts':[12,15],
 'canvases':{'horizontal':[1920,1080],'vertical':[1080,1920],'instagram':[1080,1350]},
 'defaults':{'preferredCaribe':'withoutSponsors','keepPoweredBy':True,'camera':False,'singleGameWindow':True,'clock':False},
 'caribe':{'withoutSponsors':[{'id':name,'svg':base+'/SIN-PATROCINADORES/SVG/'+name+'.svg','png':base+'/SIN-PATROCINADORES/PNG/'+name+'.png','html':base+'/SIN-PATROCINADORES/HTML/'+name+'.html'} for name in names],
  'withSponsors':[{'id':name,'svg':base+'/SVG/'+name+'.svg','png':base+'/PNG/'+name+'.png'} for name in names],
  'editor':base+'/editor.html','runtime':base+'/arte-runtime.js','templateBundle':base+'/plantillas.js','presets':base+'/variantes.json',
  'geometry':base+'/integracion.json','geometryWithoutSponsors':base+'/SIN-PATROCINADORES/integracion.json'},
 'horizontal':{'gallery':'artes/index.html','geometry':'artes/integracion/campos.json','configuration':'artes/config.js','teamArt':{str(n):{'teamsSVG':f'artes/integracion/equipos-{n}.svg','tableSVG':f'artes/integracion/tabla-posiciones-{n}.svg','teamsPNG':f'artes/02-EQUIPOS-{n}.png','tablePNG':f'artes/03-TABLA-POSICIONES-{n}.png'} for n in [12,15]},'gameOverlays':[f'artes/PNG/overlay-mapa-{n}.png' for n in range(1,7)]},
 'verticalBasic':{'gallery':'artes/TikTok_Vertical/index.html','geometry':'artes/TikTok_Vertical/integracion.json','analysis':'artes/TikTok_Vertical/ANALISIS-Y-MONTAJE.md'},
 'instagram':{str(n):{'png':f'artes/07-MATCH-DAY-{n}.png','svg':f'artes/integracion/matchday-{n}.svg'} for n in [12,15]},
 'notAutomatic':['Captura del juego','Cálculo de puntos','Desempates','Carga de datos en vivo','Configuración de OBS','Conexión de destinos de emisión']
}

def validate_refs(value):
 if isinstance(value,dict):
  for v in value.values():validate_refs(v)
 elif isinstance(value,list):
  for v in value:validate_refs(v)
 elif isinstance(value,str) and value.startswith('artes/'):
  assert (dest/value).is_file(),value
validate_refs(manifest)
(dest/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')

def write(name,text):
 for a,b in [('de12','de 12'),('de15','de 15'),('o15','o 15'),('o12','o 12'),('y15','y 15'),('para12','para 12'),('para15','para 15'),('admiten12','admiten 12'),('soncaribe','son caribe'),('yfinalizamos','y finalizamos'),('hasta5MB','hasta 5 MB'),('Node22','Node 22'),('lienzo1920','lienzo 1920'),('de962','de 962'),('canvas1080','canvas 1080'),('es1920','es 1920'),('fuente1920','fuente 1920'),('miden936','miden 936'),('con x24','con x 24'),('son660','son 660'),('660 (Monumento),350','660 (Monumento), 350'),('y764','y 764'),('escala48','escala 48'),('a escala97','a escala 97'),('de480px','de 480 px'),('recortada480px','recortada 480 px'),('y270px','y 270 px'),('resultado960','resultado 960'),('dejando120px','dejando 120 px')]:text=text.replace(a,b)
 (dest/name).write_text(text.strip()+'\n',encoding='utf8')

write('EMPEZAR_AQUI.md','''
# Arte overline · Pumas Gaming / ProyectN

Paquete completo de arte de transmisión, con archivos editables, exportaciones y un contrato para integrarlo en otra aplicación. Todo el material creado está en `artes/`; no depende de las carpetas originales de Hud_Pic ni del repositorio Pumas para abrirse.

## Qué debe leer primero otra IA

1. `docs/DECISIONES_APROBADAS.md`: preferencias y correcciones finales del usuario.
2. `manifest.json`: rutas y familias de arte; punto de entrada para una aplicación.
3. `docs/CONTRATO_INTEGRACION.md`: variables, imágenes y geometrías.
4. `docs/MONTAJE_Y_EXPORTACION.md`: transparencias, video, render y límites.
5. `docs/CATALOGO.md`: inventario visual y orientación de los archivos.

La petición más reciente usa las tres propuestas Caribe **sin patrocinadores**, conservando **Impulsado por ProyectN**. Se conservaron también las versiones con espacios para sponsors y el editor; no confundir esas dos familias.

## Abrir visualmente

- `index.html`: índice de todo el paquete.
- `artes/TikTok_Vertical/Propuestas_Caribe/SIN-PATROCINADORES/index.html`: las tres propuestas más recientes.
- `artes/TikTok_Vertical/Propuestas_Caribe/editor.html`: editor de títulos y sponsors de las plantillas con patrocinadores.
- `artes/index.html`: arte horizontal y datos.

## Qué se entrega

Horizontal 1920 × 1080; vertical 1080 × 1920; Match Day de Instagram 1080 × 1350. Equipos y tablas con capacidades fijas de 12 o 15. Caribe tiene Monumento, Arena y Legado; cinco variantes de título por diseño: Caribe, Iniciamos, En directo, Pausa y Finalizamos. Los tres diseños sin patrocinadores conservan sus títulos originales y SVG editables; las otras variantes de texto se pueden aplicar sobre ellos sin volver a añadir sponsors.

`inventario.json` incluye ruta, tamaño y SHA-256 de cada archivo de arte copiado. Se excluyeron las carpetas de revisiones para evitar que otra IA use estados anteriores equivocados. Las copias originales siguen intactas.

`fuentes/renderizar.mjs` permite reexportar los HTML o SVG existentes con Chrome/Edge y Node 22 o posterior. No requiere instalar paquetes de npm. No se incluyeron generadores antiguos con rutas absolutas que pudieran sobrescribir archivos ajenos al paquete.
''')

write('docs/DECISIONES_APROBADAS.md','''
# Decisiones y límites del diseño

## Marca y paleta

- Marca principal: Pumas Gaming. Paleta negra, dorada y blanca, inspirada en Hud_Pic y en el póster de los campeones del Caribe de la página.
- Negro #101111, dorado #DCCC9C; las propuestas Caribe usan también oro envejecido, humo, piedra y champagne #E4D0A3.
- El rojo y azul de la captura del juego eran guías de colocación, **no colores del arte**. Todos los overlays finales recuperaron negro y dorado. Algunos componentes recortados conservan nombres históricos con `rojo` o `azul`; su contenido final es negro y dorado.
- «Impulsado por ProyectN» debe usar el logo blanco exacto proporcionado. Está en `artes/TikTok_Vertical/Propuestas_Caribe/assets/proyectn.png`. No usar el logo verde 3D.

## Composición y datos

- Iniciamos no lleva reloj ni cuenta atrás.
- Las únicas cantidades de equipos son 12 o 15: no convertirlas en una cantidad libre.
- Tabla de posiciones en dos columnas. El líder tiene mayor presencia, cuatro espacios de personajes y un logo; los otros puestos también reservan espacio para sus logos.
- No insertar jugadores, personajes o logos de equipos inventados en esos recuadros. La aplicación del usuario añadirá sus imágenes.
- Equipos en juego y Match Day tienen espacios vacíos para logos y nombres.
- Match Day es 4:5, 1080 × 1350; los directos verticales son 9:16, 1080 × 1920.

## Juego horizontal

El contador y mapa van abajo a la derecha: x1562, y938, ancho350, alto134. Pumas va debajo del minimapa: x4, y346, ancho278, alto74. Estas medidas se refieren al lienzo1920 ×1080, no a la captura de referencia de962 ×505.

El sexto mapa no se confirmó. Hay una versión «POR CONFIRMAR» y alternativas separadas Bermuda/Purgatorio. No decidir el mapa del evento basándose en el nombre de una imagen antigua.

## Vertical y Caribe

Se conserva una familia vertical básica con cámara o con detalle ampliado, pero la preferencia posterior fue **sin cámara y con una sola ventana del juego**. Esta composición se usa en las tres propuestas Caribe.

1. Monumento Caribe: escultura felina y titular de campeonato; juego en el centro.
2. Arena Caribe: juego más arriba y estética de estadio/trofeo; titular debajo.
3. Legado Pumas: composición gráfica con diagonales, negro y oro mate.

Los tres gustaron al usuario. Después se añadieron variables de títulos, editor y ProyectN. La última variante solicitada elimina por completo «Nuestros aliados» y los tres recuadros de sponsors; **mantiene ProyectN**. No volver a añadir sponsors al editar los SVG de SIN-PATROCINADORES.

Los textos del logro Caribe corresponden al arte de referencia del proyecto. No interpretarlos como el resultado de una sala en vivo. La aplicación debe cargar datos confirmados.
''')

write('docs/CONTRATO_INTEGRACION.md','''
# Contrato de integración para otra IA

## Fuentes de verdad

Primero `manifest.json`. Después, el SVG y el manifiesto de la familia elegida. Los PNG son exportaciones; no intentar localizar campos por reconocimiento de píxeles cuando ya existe el SVG. Todos los paths del manifiesto global son relativos a la raíz de este paquete.

Mantener el viewBox original y la proporción. Las medidas de texto con `baseline` son líneas base, no la esquina superior del texto. Las coordenadas de una variante de 12 equipos no se deben reutilizar para la de 15.

## Familia horizontal y Match Day

`artes/integracion/campos.json` contiene dimensiones, ids y campos. El canvas general es1920 ×1080; cada Match Day declara su propio canvas1080 ×1350.

- Tabla: `equipo-i`, `booyah-i`, `elims-i`, `puntos-i`, `logo-i`.
- Índices:0–11 para12;0–14 para15.
- Líder: `personaje-0-0` hasta `personaje-0-3`; `logo-0` es su logo grande.
- Equipos en juego y Match Day: `equipo-i`, `logo-i`. En Match Day además `evento`, `fecha`, `hora`.
- HUD horizontal: `sala` contiene una línea como «SALA01 /06»; `mapa` contiene el nombre. `hudPartida` en campos.json detalla las posiciones finales.

`artes/config.js` es la configuración de los ejemplos HTML. En ella, `killsMapa`/`puntosMapa` alimentan resultados de ronda; `kills`/`puntos` alimentan la general. Los resultados y desempates deben seguir las reglas reales del evento, no las fórmulas semanales de la web por defecto.

## Caribe sin patrocinadores: integración preferida

Usar los SVG de `artes/TikTok_Vertical/Propuestas_Caribe/SIN-PATROCINADORES/SVG/`. Las medidas están en el integracion.json de esa misma carpeta. Contienen las máscaras de video, textos y ProyectN; no contienen grupos de sponsors.

- Monumento: `titular-0`, `titular-1`, `titular-2`.
- Arena y Legado: `titular-0`, `titular-1`.
- Compartidos: `logro`, `sala`, `mapa`, `web`.
- Monumento también tiene `evento`.
- Footer fijo: `impulsado-proyectn`, `powered-label`, `powered-name`, `proyectn-logo`.

Escribir valores usando textContent. No reconstruir los sponsors ausentes. Se puede reutilizar `arte-runtime.js` de la carpeta Caribe con estos SVG: su función apply omite automáticamente los nodos de sponsors que no existen.

```js
// svg es el elemento SVG inline de la variante elegida.
const datos = {
  design: '01-MONUMENTO-CARIBE',
  preset: 'en-directo',
  titles: ['PUMAS', 'EN DIRECTO', 'FREE FIRE'],
  badge: 'ENTRENAMIENTOS OFICIALES',
  sala: 'SALA 01 / 06',
  mapa: 'BERMUDA',
  web: 'pumasgaming.com',
  evento: 'ENTRENAMIENTOS PUMAS',
  showGame: true,
  sponsors: ['', '', '']
};
await window.ArteRuntime.apply(svg, datos);
const png = await window.ArteRuntime.png(svg);
```

El objeto es un ejemplo de estructura, no resultados reales. `showGame:true` deja el hueco del juego transparente. `false` lo cierra mostrando el fondo, útil para esperas. Las líneas del título se ajustan al ancho; la aplicación debe atender los avisos y abreviar textos demasiado largos.

## Caribe con patrocinadores: opción conservada

El editor existente carga las plantillas **con** sponsors. No confundirlo con la familia sin sponsors. `plantillas.js` contiene las tres plantillas, presets y manifiesto; `editor.js` controla el formulario y `arte-runtime.js` aplica datos y exporta.

Los nodos son `sponsor-0`, `sponsor-1`, `sponsor-2`; sus grupos de borde son `sponsor-i-marco`. Sus imágenes se ajustan con contain, sin deformarse. El editor admite PNG/JPG/WebP de hasta5MB cada uno y exporta imágenes incrustadas. No hay logos ficticios en los archivos base.

API del editor abierto:

```js
const datos = window.PumasArte.getConfig();
await window.PumasArte.loadConfig(datos);
const png = await window.PumasArte.exportPNG();
```

El editor guarda/carga un JSON por diseño activo. No guarda automáticamente los datos al cerrar. Las cinco variantes soncaribe, iniciamos, en-directo, pausa yfinalizamos. PNG/ contiene quince variantes preexportadas con el sufijo de cada estado. Los tres SVG base son las fuentes editables; no hay que usar los JPG de previa como overlay.

## Vertical básico

`artes/TikTok_Vertical/integracion.json` define todos los campos y videoSlots. Mantener aparte de Caribe: la variante básica sin cámara tiene dos vistas del mismo juego; Caribe usa una sola.

## Responsabilidades de la aplicación

Proporcionar captura limpia del juego, imágenes reales, nombres, puntuación, desempates, calendario de mapas y actualización de datos. No hay Supabase, base de datos ni API de juego conectada en este paquete. No deducir equipos activos de los textos «POR CONFIRMAR» de los ejemplos antiguos.

No ejecutar código recibido como texto. Insertar datos como texto, validar imágenes y conservar la transparencia. El logo ProyectN debe mantener sus proporciones; se encuadra con `viewBox="281 168 632 874"` sin alterar el PNG original.
''')

write('docs/MONTAJE_Y_EXPORTACION.md','''
# Montaje, exportación y verificación

## Capas de video

El PNG o SVG del overlay va encima de la fuente de video. Los huecos no son fondos negros: son transparentes. La cuadrícula y los rótulos «CAPTURA DEL JUEGO»/«SPONSOR» solo pertenecen a JPG de revisión. No usar PREVIAS/ ni las hojas de contacto como arte final.

Horizontal:1920 ×1080. TikTok:1080 ×1920. Match Day de Instagram:1080 ×1350. No estirar un formato para obtener otro.

## Caribe: una sola ventana

Los tres huecos miden936 ×526,5, relación16:9, con x24. Sus posiciones Y son660 (Monumento),350 (Arena) y764 (Legado). Para una fuente1920 ×1080, usar escala48,75 %. Si la captura tiene otra proporción, ajustar al interior conservándola.

## Vertical básico

Juego completo: x24, y404,936 ×526,5. Cámara o detalle: x24, y1050,936 ×526,5. Sin cámara, la segunda vista es otra referencia de la misma captura, recortada480px a izquierda/derecha y270px arriba/abajo si la fuente es1920 ×1080; resultado960 ×540 a escala97,5 %. No usar esa ampliación como sustituto de la vista completa del HUD.

## Horizontal y vertical a la vez

Compartir una captura base limpia del juego. Cada composición debe colocar su propio overlay y sus propias posiciones. No introducir en el vertical una grabación del resultado horizontal con sus rótulos ya incrustados. Eso duplicaría la marca y reduciría el tamaño de los textos.

La documentación original de la carpeta vertical explica los dos lienzos y la alternativa Aitum. No se instaló ningún plugin ni se configuró OBS, cuentas o destinos. La capacidad de producir dos salidas depende del hardware y de la conexión; no está medida por estos archivos.

Los márgenes móviles se estimaron dejando120px a la derecha y la zona inferior despejada. No son una zona segura oficial garantizada. Revisar los elementos reales del interfaz y la lectura de textos en un teléfono.

## Exportar sin la aplicación

Abrir el editor Caribe para editar texto y logos, guardar los datos JSON y descargar PNG/SVG. El editor original tiene sponsors. Para la familia sin sponsors, aplicar los datos al SVG correspondiente con arte-runtime.js o con la aplicación propia.

También se entrega un renderizador portátil de archivos existentes:

```powershell
node fuentes/renderizar.mjs "artes/TikTok_Vertical/Propuestas_Caribe/SIN-PATROCINADORES/HTML/01-MONUMENTO-CARIBE.html" "salida/monumento.png" 1080 1920
```

Requiere Node22 o posterior y Chrome/Edge instalado. Usa un perfil temporal de navegador, no el perfil personal, y no instala paquetes. Si una nueva página necesita recursos por fetch, servirla mediante un servidor local; los HTML entregados y sus imágenes incrustadas se abren como archivos locales.

Los SVG Caribe llevan los fondos y las fuentes incrustados. Sus fondos originales están en assets/. Los HTML horizontales necesitan permanecer junto a sus CSS, JS y assets locales.

## Validación disponible

Las exportaciones se renderizaron en Chrome. Se comprobó tamaño, alfa del juego y referencias locales. El editor se probó cambiando títulos, cargando un sponsor, exportando PNG y activando/cerrando el hueco. `verificacion-editor.json` conserva ese resultado.

Este traspaso comprobó por SHA-256 que todos los archivos de artes/ son copias exactas del paquete de trabajo. Inventario.json describe cada copia. No se hizo una emisión real ni se conectó la herramienta con datos de partidas en vivo.
''')

write('PROMPT_PARA_OTRA_IA.md','''
# Encargo listo para otra IA

Integra el arte local de esta carpeta en la aplicación del usuario. Antes de cambiar archivos lee EMPEZAR_AQUI.md, manifest.json y docs/DECISIONES_APROBADAS.md. Usa los SVG y las coordenadas de cada variante, no reconstruyas el arte a partir de los JPG.

La marca principal es Pumas Gaming; la paleta es negro y dorado. El blanco de ProyectN es el archivo exacto del usuario. Rojo y azul fueron guías de posición, no la paleta. Iniciamos no lleva reloj. Equipos y tablas solo admiten12 o15; usar sus plantillas específicas. No inventes participantes ni resultados.

Para las propuestas Caribe, la preferencia actual es sin cámara, una sola ventana del juego y sin patrocinadores, manteniendo Impulsado por ProyectN. La entrada preferida es artes/TikTok_Vertical/Propuestas_Caribe/SIN-PATROCINADORES/. Conserva Monumento, Arena y Legado como tres estilos seleccionables. Permite cambiar los títulos, subtítulo, sala, mapa y web con las cinco variantes de título existentes. Si cargas las plantillas sin sponsors, no vuelvas a insertar esos bloques.

Las versiones con sponsors y el editor están preservados como opciones separadas. Si el usuario las elige, debe poder cargar sus tres logos reales. No cambies de familia sin indicarlo.

La aplicación debe suministrar sus datos y captura de juego; los archivos no tienen una conexión activa a resultados ni OBS. Separa la captura limpia de las composiciones horizontal/vertical. Revisa en teléfono la legibilidad y las superposiciones del interfaz antes de emitir. Respeta los archivos existentes y exporta variantes en archivos nuevos.

Documenta los cambios y verifica textos, proporciones, transparencia y logos. Puedes usar fuentes/renderizar.mjs para rasterizar una plantilla existente. No hace falta regenerar los fondos con IA: ya están incluidos, con sus prompts en la carpeta Caribe.
''')

pngs=[f for f in files if f['extension']=='.png']
catalog='''# Catálogo de artes

Los paths de esta tabla son relativos a la raíz de arte-overline. `Alfa` indica si existe algún píxel no opaco; no significa que toda la imagen sea transparente. Los JPG de revisión no son overlays de emisión. Las capas de datos están en los SVG y manifiestos de cada familia.

| Archivo PNG | Tamaño | Alfa |
|---|---:|:---:|
'''
for f in pngs:catalog+=f'| [{f["path"]}](../{f["path"]}) | {f["width"]} × {f["height"]} | {"Sí" if f["transparent"] else "No"} |\n'
write('docs/CATALOGO.md',catalog)
write('index.html','''<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Arte overline · ProyectN</title><style>body{max-width:1100px;margin:40px auto;padding:0 25px;background:#101111;color:#eee8d5;font:17px/1.6 system-ui}h1,a{color:#DCCC9C}nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:15px}nav a{padding:20px;border:1px solid #DCCC9C66;text-decoration:none}img{width:100%;margin:25px 0}small{color:#aaa}</style><h1>Arte overline · Pumas / ProyectN</h1><p>Paquete para integrar en otra aplicación. Negro y dorado, capacidades fijas de12 o15 equipos y el logo blanco de ProyectN.</p><nav><a href="EMPEZAR_AQUI.md">Empezar aquí · guía para otra IA</a><a href="PROMPT_PARA_OTRA_IA.md">Encargo para copiar a otra IA</a><a href="docs/CONTRATO_INTEGRACION.md">Variables, logos y coordenadas</a><a href="docs/CATALOGO.md">Catálogo completo</a><a href="manifest.json">Manifiesto de integración</a><a href="artes/TikTok_Vertical/Propuestas_Caribe/SIN-PATROCINADORES/index.html">Caribe sin sponsors · versión preferida</a><a href="artes/TikTok_Vertical/Propuestas_Caribe/editor.html">Editor Caribe con sponsors</a><a href="artes/index.html">Horizontal / YouTube</a><a href="artes/TikTok_Vertical/index.html">Vertical básico</a></nav><img src="artes/TikTok_Vertical/Propuestas_Caribe/SIN-PATROCINADORES/TRES-SIN-PATROCINADORES.jpg" alt="Tres propuestas Caribe sin sponsors"><small>Las cuadrículas en la previa marcan los huecos transparentes del juego. No forman parte del PNG de emisión.</small></html>''')
print(json.dumps({'destino':str(dest),'artesCopiados':len(files),'PNGs':len(pngs),'integridadSHA256':'OK','referenciasManifiesto':'OK'},ensure_ascii=False))
