from pathlib import Path
import base64,json

root=Path(__file__).resolve().parent
out=root/'tiktok/propuestas-caribe'
for d in ['assets','SVG','PNG','HTML','PREVIAS']:(out/d).mkdir(parents=True,exist_ok=True)
def b64(p):return base64.b64encode(p.read_bytes()).decode()
font=b64(root/'assets/barlow-condensed-italic-800.woff2');bold=b64(root/'assets/barlow-normal-700.woff2');cond=b64(root/'assets/barlow-condensed-normal-700.woff2');logo=b64(root/'assets/pumas.png')
proyectn=b64(out/'assets/proyectn.png')
style=f'<style>@font-face{{font-family:D;src:url(data:font/woff2;base64,{font})}}@font-face{{font-family:B;src:url(data:font/woff2;base64,{bold})}}@font-face{{font-family:C;src:url(data:font/woff2;base64,{cond})}}</style>'
def t(id,x,y,value,size=32,fill='#F5F0E1',font='B',anchor='start'):
 return f'<text id="{id}" x="{x}" y="{y}" font-family="{font},Arial" font-size="{size}" fill="{fill}" text-anchor="{anchor}">{value}</text>'
def rect(x,y,w,h,fill,stroke='none',width=1):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>'
variants=[{'name':'01-MONUMENTO-CARIBE','background':'fondo-01.png','gameY':660,'headline':[(24,300,'SOMOS',74,'#F5F0E1'),(24,420,'CAMPEONES',116,'#E4D0A3'),(24,522,'DEL CARIBE',100,'#F5F0E1')],'badgeY':565}, {'name':'02-ARENA-CARIBE','background':'fondo-02.png','gameY':350,'headline':[(24,1060,'ORGULLO',134,'#E4D0A3'),(24,1180,'DEL CARIBE',117,'#F5F0E1')],'badgeY':1250},{'name':'03-LEGADO-PUMAS','background':'fondo-03.png','gameY':764,'headline':[(24,376,'PUMAS',190,'#E4D0A3'),(24,540,'GAMING',168,'#F5F0E1')],'badgeY':606}]
manifest={'canvas':{'width':1080,'height':1920},'palette':{'background':'#101111','gold':'#DCCC9C'},'sponsors':'Recuadros vacíos; no se inventaron marcas','variants':[]}
for v in variants:
 y=v['gameY'];bg=b64(out/'assets'/v['background'])
 svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs>{style}<mask id="ventana">{rect(0,0,1080,1920,"white")}{rect(24,y,936,526.5,"black")}</mask><linearGradient id="oro"><stop stop-color="#F8E8BB"/><stop offset=".55" stop-color="#C5A46D"/><stop offset="1" stop-color="#715A32"/></linearGradient><linearGradient id="sombra"><stop stop-color="#050706" stop-opacity=".72"/><stop offset="1" stop-color="#050706" stop-opacity="0"/></linearGradient></defs>'
 svg+=f'<g mask="url(#ventana)"><image width="1080" height="1920" href="data:image/png;base64,{bg}" preserveAspectRatio="xMidYMid slice"/>'+rect(0,130,980,490,'url(#sombra)')+rect(0,1720,1080,200,'#080A09AA')+'</g>'
 svg+=f'<image id="pumas" x="24" y="150" width="64" height="64" href="data:image/png;base64,{logo}"/>'+t('marca',110,191,'PUMAS GAMING',31)
 for i,(x,yy,copy,size,color) in enumerate(v['headline']):svg+=t('titular-'+str(i),x,yy,copy,size,color,'D')
 svg+=t('logro',24,v['badgeY'],'FFLA CARIBE · 2026',25,'#DCCC9C','C')
 svg+=rect(24,y-64,936,54,'#0D100FEE')+rect(24,y-64,4,54,'url(#oro)')+t('sala',46,y-28,'SALA 01 / 06',24,'#F5F0E1')+t('mapa',936,y-28,'BERMUDA',34,'#E4D0A3','C','end')
 svg+=rect(24,y,936,526.5,'none','url(#oro)',3)+rect(24,y,110,5,'#E4D0A3')+rect(850,y+521.5,110,5,'#E4D0A3')
 if v['name'].startswith('01'):svg+=t('evento',24,1280,'ENTRENAMIENTOS PUMAS',43,'#F5F0E1','C')
 svg+=t('sponsors-label',24,1400,'NUESTROS ALIADOS',26,'#DCCC9C','C')
 slots=[]
 for i,x in enumerate([24,344,664]):
  svg+=f'<g id="sponsor-{i}-marco">'+rect(x,1434,296,126,'#0B0D0BD9','#DCCC9C66')+rect(x,1434,42,3,'#DCCC9C')+rect(x+254,1557,42,3,'#DCCC9C')+f'</g><image id="sponsor-{i}" x="{x+20}" y="1454" width="256" height="86" preserveAspectRatio="xMidYMid meet"/>'
  slots.append({'id':'sponsor-'+str(i),'x':x+20,'y':1454,'width':256,'height':86})
 svg+=f'<g id="impulsado-proyectn">'+t('powered-label',24,1624,'IMPULSADO POR',21,'#DCCC9C','C')+f'<svg x="236" y="1576" width="52" height="72" viewBox="281 168 632 874" preserveAspectRatio="xMidYMid meet"><image id="proyectn-logo" width="1196" height="1182" href="data:image/png;base64,{proyectn}"/></svg>'+t('powered-name',310,1627,'PROYECTN',34,'#F5F0E1','B')+'</g>'+rect(24,1652,936,1,'#DCCC9C44')+t('web',24,1692,'pumasgaming.com',24,'#F5F0E1','C')+'</svg>'
 name=v['name'];(out/'SVG'/f'{name}.svg').write_text(svg,encoding='utf8');(out/'HTML'/f'{name}.html').write_text('<!doctype html><html lang="es"><meta charset="utf-8"><style>html,body{margin:0;background:transparent}svg{display:block}</style>'+svg+'</html>',encoding='utf8')
 manifest['variants'].append({'name':name,'game':{'x':24,'y':y,'width':936,'height':526.5,'source':'Juego limpio 1920 × 1080, ajuste proporcional al 48,75 %'},'sponsors':slots,'fields':{'sala':'sala','mapa':'mapa','web':'web','subtitulo':'logro','poweredBy':'impulsado-proyectn','titulos':['titular-'+str(i) for i in range(len(v['headline']))]},'headline':v['headline']})
(out/'integracion.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
(out/'index.html').write_text('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Referencias Caribe · Pumas</title><style>body{background:#101111;color:#f3e8cf;padding:30px;font:17px system-ui}h1,a{color:#DCCC9C}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:25px}img{width:100%}</style><h1>Tres referencias · Pumas Caribe</h1><p>Una sola ventana de juego, sin cámara. Los sponsors quedan vacíos para integrar sus logos. La cuadrícula marca el video transparente.</p><div class="grid">'+''.join(f'<article><h2>{v["name"]}</h2><a href="PREVIAS/{v["name"]}.jpg"><img src="PREVIAS/{v["name"]}.jpg"></a><p><a href="PNG/{v["name"]}.png">PNG con transparencia</a> · <a href="SVG/{v["name"]}.svg">SVG editable</a></p></article>' for v in variants)+'</div></html>',encoding='utf8')
print('Preparadas tres propuestas Caribe')
