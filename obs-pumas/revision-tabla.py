from pathlib import Path
import json,shutil,zipfile
from datetime import datetime
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parent
if __name__=='__main__':
 import sys
 if '--preparar' in sys.argv:
  p=root/'escenas.js';s=p.read_text(encoding='utf8')
  s=s.replace('`<span id="reloj">${e(c.hora)}</span>`',"''")
  s='\n'.join(line for line in s.split('\n') if not line.startswith("if(s==='inicio'){let n="))
  p.write_text(s,encoding='utf8')
  p=root/'config.js';c=json.loads(p.read_text(encoding='utf8').removeprefix('window.PUMAS = ').rstrip(';\n'));c.pop('hora',None);c.pop('cuentaSegundos',None)
  c['equipos']=c['equipos'][:15]
  while len(c['equipos'])<15:c['equipos'].append({'nombre':'POR CONFIRMAR','logo':'','booyah':None,'kills':None,'puntos':None,'killsMapa':None,'puntosMapa':None,'personajes':[]})
  for t in c['equipos']:t.setdefault('personajes',[])
  p.write_text('window.PUMAS = '+json.dumps(c,ensure_ascii=False,indent=2)+';\n',encoding='utf8')
 else:
  dest=Path(r'C:\Users\nicolas\Desktop\Hud_Pic\Pumas_YouTube')
  changed=['escenas.js','index.html','tabla-posiciones.html','integracion/tabla-posiciones.svg','integracion/campos.json','integracion/INTEGRAR-EN-APLICACION.md','LEEME.md','PNG/inicio.png','PNG/equipos.png','PNG/general.png','PNG/resultados.png','PNG/tabla-posiciones.png','PNG/tabla-posiciones-ARTE-SIN-DATOS.png']
  changed.extend(['equipos.html','integracion/equipos.svg'])
  for n in [12,15]:
   for kind in ['tabla-posiciones','equipos','matchday']:
    name=kind+'-'+str(n)
    changed.extend([name+'.html','integracion/'+name+'.svg','PNG/'+name+'-ARTE-SIN-DATOS.png'])
  backup=dest/'revisiones'/('antes-ajuste-tabla-'+datetime.now().strftime('%Y%m%d-%H%M%S'))
  aliases={'inicio':'01-INICIAMOS','equipos-15-ARTE-SIN-DATOS':'02-EQUIPOS','tabla-posiciones-ARTE-SIN-DATOS':'03-TABLA-POSICIONES-ARTE'}
  for n in [12,15]:
   for src,prefix in [('equipos','02-EQUIPOS'),('tabla-posiciones','03-TABLA-POSICIONES'),('matchday','07-MATCH-DAY')]:aliases[src+'-'+str(n)+'-ARTE-SIN-DATOS']=prefix+'-'+str(n)
  for src,name in aliases.items():shutil.copy2(root/'PNG'/f'{src}.png',root/f'{name}.png');changed.append(name+'.png')
  names=['01-INICIAMOS','02-EQUIPOS','03-TABLA-POSICIONES-ARTE','04-CONTADOR-SALAS','05-TOP-15-KILLERS-ARTE','06-FINALIZAMOS']
  canvas=Image.new('RGB',(1120,1020),'#303035');d=ImageDraw.Draw(canvas)
  for i,n in enumerate(names):
   im=Image.open(root/(n+'.png')).convert('RGBA');bg=Image.new('RGBA',im.size,'#242626');bg.alpha_composite(im)
   canvas.paste(bg.convert('RGB').resize((540,304),Image.Resampling.LANCZOS),((i%2)*560,(i//2)*340));d.text(((i%2)*560+10,(i//2)*340+312),n,fill='#DCCC9C')
  canvas.save(root/'vista-general.jpg',quality=93);changed.append('vista-general.jpg')
  for name in changed:
   target=dest/name
   if target.exists():
    b=backup/name;b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(target,b)
   target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/name,target)
  # Conservar los datos del usuario y completar los espacios hasta 15.
  cfg=dest/'config.js';b=backup/'config.js';b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(cfg,b)
  c=json.loads(cfg.read_text(encoding='utf8').removeprefix('window.PUMAS = ').rstrip(';\n'));cantidad=12 if len(c['equipos'])==12 else 15;c['equipos']=c['equipos'][:cantidad]
  while len(c['equipos'])<cantidad:c['equipos'].append({'nombre':'POR CONFIRMAR','logo':'','booyah':None,'kills':None,'puntos':None,'killsMapa':None,'puntosMapa':None,'personajes':[]})
  c.pop('hora',None);c.pop('cuentaSegundos',None)
  for t in c['equipos']:t.setdefault('personajes',[])
  cfg.write_text('window.PUMAS = '+json.dumps(c,ensure_ascii=False,indent=2)+';\n',encoding='utf8')
  archive=dest.with_suffix('.zip')
  with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
   for f in dest.rglob('*'):
    if f.is_file() and 'revisiones' not in f.relative_to(dest).parts:z.write(f,Path(dest.name)/f.relative_to(dest))
  print('Actualizados:',dest,'\nZIP:',archive,'\nRespaldo:',backup)
