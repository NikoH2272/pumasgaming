"""Componentes separados para el HUD del observador; no incorporan el juego."""
from pathlib import Path
import base64,json
from html import escape

root=Path(__file__).resolve().parent
out=root/'integracion';out.mkdir(exist_ok=True)
font=base64.b64encode((root/'assets/barlow-condensed-normal-700.woff2').read_bytes()).decode()
body=base64.b64encode((root/'assets/barlow-normal-700.woff2').read_bytes()).decode()
logo=base64.b64encode((root/'assets/pumas.png').read_bytes()).decode()
style=f'<style>@font-face{{font-family:C;src:url(data:font/woff2;base64,{font})}}@font-face{{font-family:B;src:url(data:font/woff2;base64,{body})}}</style>'

def svg(w,h,content):
 return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{style}</defs>{content}</svg>'

def counter(w,h,ronda=1,mapa='BERMUDA'):
 # Cada pieza tiene su propio tamaño; ningún fondo ocupa el área del juego.
 return f'''<g id="contador"><rect width="{w}" height="{h}" fill="#101111"/><rect width="{w}" height="5" fill="#DCCC9C"/><rect x="0" y="5" width="5" height="{h-5}" fill="#DCCC9C"/><text id="sala" x="22" y="40" font-family="B,Arial" font-size="22" fill="#FFFFFF">SALA {ronda:02d} / 06</text><text id="mapa" x="22" y="96" font-family="C,Arial" font-size="43" fill="#FFFFFF">{escape(mapa)}</text><text x="22" y="119" font-family="B,Arial" font-size="12" letter-spacing="2" fill="#DCCC9C">MAPA EN JUEGO</text></g>'''

def brand(w,h):
 return f'''<g id="marca-pumas"><rect width="{w}" height="{h}" fill="#101111"/><rect y="{h-4}" width="{w}" height="4" fill="#DCCC9C"/><image x="10" y="12" width="45" height="45" href="data:image/png;base64,{logo}"/><text x="66" y="43" font-family="B,Arial" font-size="21" fill="#FFFFFF">PUMAS GAMING</text></g>'''

pieces={'contador-mapa-rojo':svg(350,134,counter(350,134)),'marca-pumas-azul':svg(278,74,brand(278,74))}
for name,content in pieces.items():
 (out/(name+'.svg')).write_text(content,encoding='utf8')
 (root/(name+'.html')).write_text('<!doctype html><html lang="es"><meta charset="utf-8"><style>body{margin:0;background:transparent}svg{display:block}</style>'+content+'<script>window.PUMAS_READY=true</script></html>',encoding='utf8')
cfg=json.loads((root/'config.js').read_text(encoding='utf8').removeprefix('window.PUMAS = ').rstrip(';\n'))
def combined(ronda=1,mapa='BERMUDA',contador=True,marca=True):
 content=(f'<g transform="translate(1562 938)">{counter(350,134,ronda,mapa)}</g>' if contador else '')+(f'<g transform="translate(4 346)">{brand(278,74)}</g>' if marca else '')
 return svg(1920,1080,content)

dynamic='''<script src="config.js"></script><script>(()=>{const p=new URLSearchParams(location.search);const r=Math.max(1,Math.min(6,Number(p.get('ronda'))||Number(window.PUMAS.salaActual)||1));const sala=document.getElementById('sala'),mapa=document.getElementById('mapa');if(sala)sala.textContent='SALA '+String(r).padStart(2,'0')+' / 06';if(mapa)mapa.textContent=p.get('mapa')||window.PUMAS.mapas[r-1]||'POR CONFIRMAR';window.PUMAS_READY=true})();</script>'''
def save(name,content,live=False):
 (out/(name+'.svg')).write_text(content,encoding='utf8')
 (root/(name+'.html')).write_text('<!doctype html><html lang="es"><meta charset="utf-8"><title>Pumas · HUD de partida</title><style>body{margin:0;background:transparent}svg{display:block}</style>'+content+(dynamic if live else '<script>window.PUMAS_READY=true</script>')+'</html>',encoding='utf8')

for i,mapa in enumerate(cfg['mapas'][:6],1):save('overlay-mapa-'+str(i),combined(i,mapa))
for mapa in ['BERMUDA','PURGATORIO']:save('overlay-mapa-6-'+mapa.lower(),combined(6,mapa))
save('partida',combined(),live=True)
save('contador-salas',combined(marca=False),live=True)
save('contador-salas-ARTE-SIN-DATOS',combined(mapa='',marca=False))
save('marca-pumas',combined(contador=False))

manifest_path=out/'campos.json'
manifest=json.loads(manifest_path.read_text(encoding='utf8'))
manifest['hudPartida']={'canvas':{'width':1920,'height':1080},'referencia':{'width':962,'height':505},'contadorMapa':{'x':1562,'y':938,'width':350,'height':134,'color':'#DCCC9C','textos':[{'id':'sala','x':1584,'baseline':978,'fontSize':22},{'id':'mapa','x':1584,'baseline':1034,'fontSize':43}]},'marcaPumas':{'x':4,'y':346,'width':278,'height':74,'color':'#DCCC9C'}}
manifest['assets']['contador-salas']={'file':'contador-salas.svg','fields':manifest['hudPartida']['contadorMapa']['textos']}
manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
print('Overlays completos corregidos: contador abajo a la derecha, Pumas bajo minimapa.')
