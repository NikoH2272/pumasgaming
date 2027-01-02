from pathlib import Path
from PIL import Image,ImageDraw
import shutil,json,zipfile,xml.etree.ElementTree as ET
from datetime import datetime

root=Path(__file__).resolve().parent;out=root/'tiktok'
m=json.loads((out/'integracion.json').read_text(encoding='utf8'))
for name,asset in m['assets'].items():
 im=Image.open(out/asset['png']);assert im.size==(1080,1920),name
 for v in asset['videoSlots']:
  x,y,w,h=[v[k] for k in ['x','y','width','height']]
  assert im.getpixel((int(x+w/2),int(y+h/2)))[3]==0,(name,v['id'])
 tree=ET.parse(out/asset['svg']);ids=[n.get('id') for n in tree.iter() if n.get('id')];assert len(ids)==len(set(ids)),name
 for f in asset['fields']:assert f['id'] in ids,(name,f)
 if name.startswith(('04-EQUIPOS','05-TABLA')):
  n=int(name.rsplit('-',1)[1]);assert sum(i.startswith('logo-') and not i.endswith('-marco') for i in ids)==n,name
 print('OK alfa, tamaño y campos:',name)
for f in (root/'assets').glob('LICENSE-barlow*'):shutil.copy2(f,out/f.name)

names=['02-PARTIDA-SIN-CAMARA','03-PARTIDA-CON-CAMARA']
preview=Image.new('RGB',(760,750),'#22251f');d=ImageDraw.Draw(preview)
for i,name in enumerate(names):
 im=Image.open(out/'PNG'/f'{name}.png').convert('RGBA')
 # Cuadrícula de revisión solamente; no forma parte del overlay.
 bg=Image.new('RGBA',im.size,'#31362d');draw=ImageDraw.Draw(bg)
 for yy in range(0,1920,40):
  for xx in range(0,1080,40):
   if (xx//40+yy//40)%2:draw.rectangle((xx,yy,xx+39,yy+39),fill='#3b4036')
 bg.alpha_composite(im);preview.paste(bg.convert('RGB').resize((360,640),Image.Resampling.LANCZOS),(i*380,55))
 d.text((i*380+20,20),'SIN CAMARA / JUEGO + DETALLE' if i==0 else 'CON CAMARA / JUEGO + CABINA',fill='#DCCC9C')
 d.text((i*380+20,710),'Cuadricula = video transparente',fill='#DCCC9C')
preview.save(out/'VISTA-COMPARATIVA.jpg',quality=94)

dest=root.parent # Solo se usa el destino explícito de entrega a continuación.
dest=Path(r'C:\Users\nicolas\Desktop\Hud_Pic\Pumas_YouTube\TikTok_Vertical')
if dest.exists():
 backup=dest.parent/'revisiones'/('tiktok-'+datetime.now().strftime('%Y%m%d-%H%M%S'));backup.parent.mkdir(parents=True,exist_ok=True);shutil.copytree(dest,backup)
shutil.copytree(out,dest,dirs_exist_ok=True)
archive=dest.parent.parent/'Pumas_TikTok_Vertical.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for f in dest.rglob('*'):
  if f.is_file():z.write(f,Path(dest.name)/f.relative_to(dest))
full=dest.parent.with_suffix('.zip')
with zipfile.ZipFile(full,'w',zipfile.ZIP_DEFLATED) as z:
 for f in dest.parent.rglob('*'):
  if f.is_file() and 'revisiones' not in f.relative_to(dest.parent).parts:z.write(f,Path(dest.parent.name)/f.relative_to(dest.parent))
print('Carpeta:',dest,'\nZIP vertical:',archive,'\nZIP completo actualizado:',full)
