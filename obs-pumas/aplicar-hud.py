from pathlib import Path
from datetime import datetime
import shutil,json,zipfile,hashlib
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parent
dest=Path(r'C:\Users\nicolas\Desktop\Hud_Pic\Pumas_YouTube')
backup=dest/'revisiones'/('antes-hud-'+datetime.now().strftime('%Y%m%d-%H%M%S'))
names=['partida','contador-salas','contador-salas-ARTE-SIN-DATOS','marca-pumas','contador-mapa-rojo','marca-pumas-azul']+[f'overlay-mapa-{n}' for n in range(1,7)]+['overlay-mapa-6-bermuda','overlay-mapa-6-purgatorio']
paths=['integracion/campos.json','LEEME.md','integracion/INTEGRAR-EN-APLICACION.md']
for name in names:
 paths.extend(['PNG/'+name+'.png','integracion/'+name+'.svg',name+'.html'])
for name in names:
 im=Image.open(root/'PNG'/f'{name}.png')
 if im.size==(1920,1080):
  assert im.mode=='RGBA',name
  assert im.getpixel((960,540))[3]==0,name
  assert im.getpixel((100,100))[3]==0,name
 if name.startswith('overlay-mapa-'):
  assert im.getpixel((10,350))[3]==255,name
  assert im.getpixel((1570,950))[3]==255,name
shutil.copy2(root/'PNG/contador-salas.png',root/'04-CONTADOR-SALAS.png');paths.append('04-CONTADOR-SALAS.png')
names_preview=['01-INICIAMOS','02-EQUIPOS','03-TABLA-POSICIONES-ARTE','04-CONTADOR-SALAS','05-TOP-15-KILLERS-ARTE','06-FINALIZAMOS']
canvas=Image.new('RGB',(1120,1020),'#303035');draw=ImageDraw.Draw(canvas)
for i,n in enumerate(names_preview):
 im=Image.open(root/(n+'.png')).convert('RGBA');bg=Image.new('RGBA',im.size,'#242626');bg.alpha_composite(im)
 canvas.paste(bg.convert('RGB').resize((540,304),Image.Resampling.LANCZOS),((i%2)*560,(i//2)*340));draw.text(((i%2)*560+10,(i//2)*340+312),n,fill='#DCCC9C')
canvas.save(root/'vista-general.jpg',quality=93);paths.append('vista-general.jpg')
for rel in paths:
 target=dest/rel
 if target.exists():
  b=backup/rel;b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(target,b)
 target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/rel,target)
 assert hashlib.sha256(target.read_bytes()).digest()==hashlib.sha256((root/rel).read_bytes()).digest(),rel
for name in ['contador-mapa-rojo','marca-pumas-azul']:
 shutil.copy2(root/'PNG'/f'{name}.png',dest/'HUD-JUEGO'/f'{name}.png');shutil.copy2(root/'integracion'/f'{name}.svg',dest/'HUD-JUEGO'/f'{name}.svg')
(dest/'HUD-JUEGO/LEEME.md').write_text('''# HUD corregido

Los archivos PNG/overlay-mapa-1.png a overlay-mapa-6.png ya están reemplazados en su ruta original. Son lienzos transparentes de 1920 × 1080. Contador y mapa: esquina inferior derecha (x1562, y938, 350 × 134). Marca Pumas: debajo del minimapa (x4, y346, 278 × 74). Esta carpeta incluye además las piezas recortadas para moverlas por separado en OBS. No superponer las piezas recortadas si ya se está usando el overlay completo.
''',encoding='utf8')
archive=dest.with_suffix('.zip')
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for f in dest.rglob('*'):
  if f.is_file() and 'revisiones' not in f.relative_to(dest).parts:z.write(f,Path(dest.name)/f.relative_to(dest))
print('REEMPLAZADOS Y VERIFICADOS:',*[str(dest/'PNG'/f'overlay-mapa-{n}.png') for n in range(1,7)],sep='\n')
print('ZIP actualizado:',archive)
