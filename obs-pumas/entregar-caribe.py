from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from datetime import datetime
import shutil,json,zipfile
root=Path(__file__).resolve().parent;out=root/'tiktok/propuestas-caribe';manifest=json.loads((out/'integracion.json').read_text(encoding='utf8'))
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',27)
large=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',34)
sheet=Image.new('RGB',(1140,730),'#111310');d=ImageDraw.Draw(sheet)
for i,v in enumerate(manifest['variants']):
 name=v['name'];im=Image.open(out/'PNG'/f'{name}.png').convert('RGBA');assert im.size==(1080,1920)
 game=v['game'];cx=int(game['x']+game['width']/2);cy=int(game['y']+game['height']/2);assert im.getpixel((cx,cy))[3]==0,name
 assert im.getpixel((50,50))[3]==255,name
 preview=Image.new('RGBA',im.size,'#151713');draw=ImageDraw.Draw(preview)
 for y in range(0,1920,32):
  for x in range(0,1080,32):
   if (x//32+y//32)%2:draw.rectangle((x,y,x+31,y+31),fill='#1c1f19')
 draw.text((cx,cy),'CAPTURA DEL JUEGO',font=large,fill='#808675',anchor='mm')
 preview.alpha_composite(im)
 for s in v['sponsors']:
  draw=ImageDraw.Draw(preview);draw.text((int(s['x']+s['width']/2),int(s['y']+s['height']/2)),'SPONSOR',font=font,fill='#77796C',anchor='mm')
 preview.convert('RGB').save(out/'PREVIAS'/f'{name}.jpg',quality=94)
 sheet.paste(preview.convert('RGB').resize((360,640),Image.Resampling.LANCZOS),(i*380,45));d.text((i*380+12,12),['1 · MONUMENTO','2 · ARENA','3 · LEGADO'][i],fill='#DCCC9C')
 d.text((i*380+12,698),'Un solo juego · sin camara',fill='#DCCC9C')
sheet.save(out/'TRES-REFERENCIAS.jpg',quality=95)
for f in (root/'assets').glob('LICENSE-barlow*'):shutil.copy2(f,out/f.name)
(out/'LEEME.md').write_text('''# Tres referencias · Pumas Caribe

Tres composiciones verticales 1080 × 1920, sin cámara, con una sola ventana de juego y tres espacios para patrocinadores. Basadas en el póster del roster campeón de la portada de Pumas: negro, oro envejecido, humo, piedra y estética de campeonato. Se conservaron los diseños anteriores.

1. Monumento Caribe: escultura felina, humo y titular del campeonato. Prioriza presencia de marca; juego en el centro.
2. Arena Caribe: arquitectura de estadio y trofeo. Juego más arriba y marca debajo; la propuesta más directa para seguir la partida.
3. Legado Pumas: textura gráfica, diagonales y oro mate. Menos ceremonial, más adaptable a transmisiones habituales.

PNG/ contiene los overlays reales con el hueco del juego transparente. PREVIAS/ y TRES-REFERENCIAS.jpg son maquetas de revisión: la cuadrícula y las palabras CAPTURA DEL JUEGO y SPONSOR solo aparecen en esas maquetas, no en los PNG finales.

Los sponsors no se inventaron: son tres recuadros vacíos para integrar los logos reales. Los SVG incluyen ids sponsor-0, sponsor-1, sponsor-2, sala, mapa y web. integracion.json contiene las coordenadas. Los titulares, la sala y el mapa de las maquetas son textos editables, no se sincronizan con el juego automáticamente.

El hueco del juego mide936 ×526,5, proporción16:9. Coloca debajo una captura limpia y ajusta sin deformar: escala48,75 % para1920 ×1080. No reutilices una captura de la emisión horizontal con el overlay ya pegado. La posición Y cambia según la propuesta:660,350 y764. Se mantuvo margen de trabajo para el interfaz móvil, pero hay que comprobarlo en el dispositivo real.

Fondos creados con la herramienta integrada imagegen tomando el póster de Pumas como referencia de estilo. Los tres fondos se guardaron en assets/. Tipografía, logo Pumas, sponsors y huecos de video se compusieron como interfaz SVG editable, exportada en Chrome. No se añadieron música, jugadores ficticios ni logos de patrocinadores.
''',encoding='utf8')
p=out/'LEEME.md';s=p.read_text(encoding='utf8');s+='''

## Editor y títulos

Abre editor.html. Cada uno de los tres diseños tiene cinco variantes de título: Caribe, Iniciamos, En directo, Pausa y Finalizamos. Las quince exportaciones listas están en PNG/ con el sufijo del estado. Los titulares se ajustan al ancho disponible conservando su estilo.

Se pueden cambiar títulos, subtítulo, sala, mapa y web; agregar tres logos de sponsors; activar o cerrar la transparencia del juego; y descargar PNG o SVG con los datos insertados. Guarda datos en JSON para retomarlos después. Las imágenes se procesan localmente en el navegador y quedan incrustadas en la exportación.

Los tres artes incluyen «Impulsado por ProyectN» y exactamente el logo blanco proporcionado por el usuario, conservado en assets/proyectn.png. Su composición se ajustó mediante un viewBox SVG para no cambiar la imagen original. La marca ProyectN queda separada de los tres espacios para sponsors.

Consulta INTEGRACION-EDITABLE.md para los ids, campos y API del editor. No hay conexión automática con resultados ni modificación de OBS.
''';p.write_text(s,encoding='utf8')
dest=Path(r'C:\Users\nicolas\Desktop\Hud_Pic\Pumas_YouTube\TikTok_Vertical\Propuestas_Caribe')
if dest.exists():
 backup=dest.parents[1]/'revisiones'/('caribe-'+datetime.now().strftime('%Y%m%d-%H%M%S'));backup.parent.mkdir(parents=True,exist_ok=True);shutil.copytree(dest,backup)
shutil.copytree(out,dest,dirs_exist_ok=True)
archives=[(dest,dest.parents[2]/'Pumas_3_Referencias_Caribe.zip'),(dest.parent,dest.parents[2]/'Pumas_TikTok_Vertical.zip'),(dest.parents[1],dest.parents[1].with_suffix('.zip'))]
for folder,archive in archives:
 with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
  for f in folder.rglob('*'):
   if f.is_file() and 'revisiones' not in f.relative_to(folder).parts:z.write(f,Path(folder.name)/f.relative_to(folder))
 print('ZIP:',archive)
print('Entregado:',dest)
