from pathlib import Path
import shutil, json

root=Path(__file__).resolve().parent
assets=root/'assets'
assets.mkdir(exist_ok=True)
repo=root.parent
hud=Path(r'C:\Users\nicolas\Desktop\Hud_Pic')
for name in ['MapTeamBG.png','ScoreboardTab.png','TeamPlayerBackground1.png']:
    shutil.copy2(hud/name,assets/name)
shutil.copy2(repo/'imagenes/LOGO PUMAS WEB.png',assets/'pumas.png')
for f in (repo/'fonts').glob('barlow*.woff2'): shutil.copy2(f,assets/f.name)
for f in (repo/'imagenes/mapas').glob('*.png'): shutil.copy2(f,assets/f.name)
config={
 'evento':'ENTRENAMIENTOS PUMAS', 'subtitulo':'FREE FIRE · COMUNIDAD COMPETITIVA',
 'web':'pumasgaming.com',
 'mapas':['BERMUDA','PURGATORIO','NEXTERRA','KALAHARI','SOLARA','POR CONFIRMAR'],
 'casters':['COMENTARISTA 01','COMENTARISTA 02'], 'ganador':'POR CONFIRMAR',
 'equipos':[{'nombre':'POR CONFIRMAR','logo':'','kills':None,'puntos':None,'killsMapa':None,'puntosMapa':None} for _ in range(15)]
}
if not (root/'config.js').exists():
 (root/'config.js').write_text('window.PUMAS = '+json.dumps(config,ensure_ascii=False,indent=2)+';\n',encoding='utf8')
scenes=['inicio','equipos','partida','casters','pausa','resultados','general','booyah','cierre','mapa','rotacion','miniatura','transicion','lowerthird','camara']
for scene in scenes:
 (root/(scene+'.html')).write_text(f'<!doctype html><html lang="es"><meta charset="utf-8"><title>Pumas · {scene}</title><link rel="stylesheet" href="estilo.css"><body data-scene="{scene}"><main id="lienzo"></main><script src="config.js"></script><script src="escenas.js"></script></body></html>',encoding='utf8')
print('Fuentes HTML y recursos preparados:',root)
