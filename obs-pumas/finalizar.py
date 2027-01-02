from pathlib import Path
import json,sys,subprocess,shutil,zipfile
from PIL import Image,ImageOps,ImageDraw
root=Path(__file__).resolve().parent
if '--preparar' in sys.argv:
 p=root/'escenas.js';s=p.read_text(encoding='utf8');s=s.replace("'ESTAMOS<br><em>POR COMENZAR</em>'","'<em>INICIAMOS</em><br>EN BREVE'").replace("'NOS VEMOS<br><em>EN LA PRÓXIMA</em>'","'<em>FINALIZAMOS</em><br>EL DIRECTO'");p.write_text(s,encoding='utf8')
 p=root/'config.js';c=json.loads(p.read_text(encoding='utf8').removeprefix('window.PUMAS = ').rstrip(';\n'));c['salaActual']=1;c['topKillers']=[]
 for t in c['equipos']:t.setdefault('booyah',None)
 p.write_text('window.PUMAS = '+json.dumps(c,ensure_ascii=False,indent=2)+';\n',encoding='utf8')
 for f in (root.parent/'fonts').glob('LICENSE-barlow*'):shutil.copy2(f,root/'assets'/f.name)
 sys.exit(0)
sys.path.insert(0,r'C:\Users\nicolas\.codex\tmp\pumas-ffmpeg')
import imageio_ffmpeg
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ffmpeg,'-y','-framerate','30','-i',str(root/'frames-transicion/%03d.png'),'-c:v','libvpx-vp9','-pix_fmt','yuva420p','-b:v','0','-crf','24','-auto-alt-ref','0','-an',str(root/'transicion.webm')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
# Validar alfa real con decodificador VP9 compatible con alfa.
probe=subprocess.run([ffmpeg,'-c:v','libvpx-vp9','-i',str(root/'transicion.webm'),'-vf','alphaextract,scale=1:1','-f','rawvideo','-pix_fmt','gray','-'],check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
assert len(probe.stdout)==46 and min(probe.stdout)<10 and max(probe.stdout)>245, list(probe.stdout)
checks={}
for name,xy in [('partida',(960,540)),('casters',(500,500)),('camara',(500,500)),('contador-salas',(960,540))]:
 im=Image.open(root/'PNG'/f'{name}.png');checks[name]=im.getpixel(xy)[3];assert checks[name]==0,(name,checks[name])
for name in ['tabla-posiciones-ARTE-SIN-DATOS','top-15-killers-ARTE-SIN-DATOS']:
 assert Image.open(root/'PNG'/f'{name}.png').size==(1920,1080)
aliases={'inicio':'01-INICIAMOS','equipos':'02-EQUIPOS','tabla-posiciones-ARTE-SIN-DATOS':'03-TABLA-POSICIONES-ARTE','contador-salas':'04-CONTADOR-SALAS','top-15-killers-ARTE-SIN-DATOS':'05-TOP-15-KILLERS-ARTE','cierre':'06-FINALIZAMOS'}
for source,dest in aliases.items():shutil.copy2(root/'PNG'/f'{source}.png',root/f'{dest}.png')
Image.open(root/'PNG/miniatura.png').convert('RGB').resize((1280,720),Image.Resampling.LANCZOS).save(root/'miniatura-youtube.jpg',quality=94)
files=[root/f'{n}.png' for n in aliases.values()]
# Vista de seis piezas, tres filas con miniaturas 528x297 en dos columnas.
canvas=Image.new('RGB',(1120,1020),'#303035');d=ImageDraw.Draw(canvas)
for i,f in enumerate(files):
 im=Image.open(f).convert('RGBA');bg=Image.new('RGBA',im.size,'#242626');bg.alpha_composite(im)
 canvas.paste(bg.convert('RGB').resize((540,304),Image.Resampling.LANCZOS),((i%2)*560,(i//2)*340));d.text(((i%2)*560+10,(i//2)*340+312),f.stem,fill='#DCCC9C')
canvas.save(root/'vista-general.jpg',quality=93)
(root/'verificacion-alfa.json').write_text(json.dumps({'alfaPNG':checks,'framesWebM':len(probe.stdout),'alfaWebMMin':min(probe.stdout),'alfaWebMMax':max(probe.stdout)},indent=2),encoding='utf8')
dest=Path(r'C:\Users\nicolas\Desktop\Hud_Pic\Pumas_YouTube')
if dest.exists():
 from datetime import datetime
 dest=dest.with_name('Pumas_YouTube_'+datetime.now().strftime('%Y%m%d_%H%M%S'))
shutil.copytree(root,dest,ignore=shutil.ignore_patterns('frames-transicion','*.py','*.mjs','__pycache__'))
archive=dest.with_suffix('.zip')
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for f in dest.rglob('*'):
  if f.is_file():z.write(f,Path(dest.name)/f.relative_to(dest))
print(json.dumps({'carpeta':str(dest),'zip':str(archive),'PNGs':len(list((dest/'PNG').glob('*.png'))),'verificacion':checks},ensure_ascii=False))
