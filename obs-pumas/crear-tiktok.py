from pathlib import Path
import base64,json

root=Path(__file__).resolve().parent
out=root/'tiktok';out.mkdir(exist_ok=True)
for folder in ['SVG','HTML','PNG']: (out/folder).mkdir(exist_ok=True)
def b64(p):return base64.b64encode(p.read_bytes()).decode()
logo=b64(root/'assets/pumas.png')
font=b64(root/'assets/barlow-condensed-normal-700.woff2');body=b64(root/'assets/barlow-normal-500.woff2')
style=f'<style>@font-face{{font-family:C;src:url(data:font/woff2;base64,{font})}}@font-face{{font-family:B;src:url(data:font/woff2;base64,{body})}}</style>'
def rect(x,y,w,h,fill='#1D1F1C',stroke='none',id=''):
 return f'<rect id="{id}" x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{stroke}"/>'
def txt(id,x,y,t='',size=30,color='#F8F7F2',anchor='start',font='C'):
 return f'<text id="{id}" x="{x}" y="{y}" font-family="{font},Arial" font-size="{size}" fill="{color}" text-anchor="{anchor}">{t}</text>'
def slot(id,x,y,w,h):
 return rect(x,y,w,h,'#101111','#DCCC9C66',id+'-marco')+f'<image id="{id}" x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMax meet"/>'
def frame(title,holes=[]):
 masks=''.join(rect(x,y,w,h,'black') for x,y,w,h in holes)
 svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs>{style}<mask id="huecos">{rect(0,0,1080,1920,"white")}{masks}</mask><linearGradient id="oro"><stop stop-color="#F6E9C3"/><stop offset="1" stop-color="#9A8149"/></linearGradient></defs>'
 svg+=f'<g id="fondo" mask="url(#huecos)">'+rect(0,0,1080,1920,'#101111')+rect(0,0,10,1920,'url(#oro)')+rect(970,0,110,1920,'#151712')+'</g>'
 svg+=f'<image x="40" y="151" width="64" height="64" href="data:image/png;base64,{logo}"/>'+txt('marca',124,195,'PUMAS GAMING',38,'#DCCC9C')+txt('titulo',24,294,title,68)
 svg+=rect(24,1648,936,1,'#DCCC9C44')+txt('web',24,1695,'pumasgaming.com',25,'#DCCC9C')
 return svg

manifest={'canvas':{'width':1080,'height':1920},'horizontal':{'width':1920,'height':1080},'palette':{'background':'#101111','gold':'#DCCC9C','white':'#F8F7F2'},'reservaUI':{'superior':140,'derecha':120,'inferiorDesde':1720,'nota':'Márgenes de trabajo aproximados, no una garantía del interfaz de TikTok. Validar en un teléfono.'},'assets':{}}
def field(id,x,y,w,size=30):return {'id':id,'type':'text','x':x,'baseline':y,'maxWidth':w,'fontSize':size}
def imagefield(id,x,y,w,h):return {'id':id,'type':'image','x':x,'y':y,'width':w,'height':h,'fit':'contain'}
def save(name,content,fields=[],videos=[]):
 svg=content+'</svg>'
 (out/'SVG'/f'{name}.svg').write_text(svg,encoding='utf8')
 (out/'HTML'/f'{name}.html').write_text('<!doctype html><html lang="es"><meta charset="utf-8"><title>Pumas vertical</title><style>html,body{margin:0;background:transparent}svg{display:block}</style>'+svg+'</html>',encoding='utf8')
 manifest['assets'][name]={'svg':'SVG/'+name+'.svg','png':'PNG/'+name+'.png','fields':fields,'videoSlots':videos}

game=(24,404,936,526.5);secondary=(24,1050,936,526.5)
for camera in [False,True]:
 name='03-PARTIDA-CON-CAMARA' if camera else '02-PARTIDA-SIN-CAMARA'
 svg=frame('FREE FIRE · EN PARTIDA',[game,secondary])
 svg+=rect(24,326,936,58,'#24251E')+txt('sala-label',44,364,'SALA',22,'#DCCC9C')+txt('sala',112,365,'01 / 06',30)+txt('mapa',928,365,'BERMUDA',35,'#DCCC9C','end')
 for i,(x,y,w,h) in enumerate([game,secondary]):svg+=rect(x,y,w,h,'none','#DCCC9C88','video-'+str(i)+'-marco')
 svg+=txt('seccion-secundaria',24,1017,'EN CABINA' if camera else 'DETALLE DE LA JUGADA',38,'#DCCC9C')
 svg+=rect(24,1576.5,936,54,'#24251E')+txt('nombre-caster' if camera else 'detalle-label',44,1614,'',29)
 videos=[{'id':'juego-completo','x':24,'y':404,'width':936,'height':526.5,'source':'JUEGO_LIMPIO','sourceSize':[1920,1080],'crop':[0,0,0,0],'scale':.4875}, {'id':'camara' if camera else 'juego-detalle','x':24,'y':1050,'width':936,'height':526.5,'source':'CAMARA' if camera else 'JUEGO_LIMPIO','sourceSize':[1920,1080],'crop':[0,0,0,0] if camera else [480,270,480,270],'scale':.4875 if camera else .975}]
 save(name,svg,[field('sala',112,365,220,30),field('mapa',928,365,460,35),field('nombre-caster' if camera else 'detalle-label',44,1614,890,29)],videos)

for name,title,sub in [('01-INICIAMOS','INICIAMOS','EN BREVE'),('08-PAUSA','YA VOLVEMOS','LA COMPETENCIA CONTINÚA'),('09-FINALIZAMOS','FINALIZAMOS','GRACIAS POR ACOMPAÑARNOS')]:
 svg=frame('TRANSMISIÓN OFICIAL')+txt('titular',24,610,title,114,'#DCCC9C')+txt('subtitulo',24,700,sub,53)+f'<image x="204" y="840" width="600" height="600" href="data:image/png;base64,{logo}"/>'+txt('evento',24,1560,'',38)
 save(name,svg,[field('evento',24,1560,936,38)])

for n in [12,15]:
 svg=frame('EQUIPOS EN JUEGO')+txt('cantidad',24,362,str(n)+' EQUIPOS',28,'#DCCC9C');fields=[]
 cols=3;w=296;h=238 if n==12 else 192;gapY=20
 for i in range(n):
  x=24+(i%3)*320;y=414+(i//3)*(h+gapY);box=112 if n==12 else 90;cx=x+w/2
  svg+=f'<g id="equipo-fila-{i}">'+rect(x,y,w,h)+rect(x,y,w,3,'url(#oro)')+txt('slot-'+str(i),x+16,y+30,str(i+1).zfill(2),22,'#DCCC9C')+slot('logo-'+str(i),cx-box/2,y+36,box,box)+txt('equipo-'+str(i),cx,y+h-22,'',28,'#F8F7F2','middle')+'</g>'
  fields.extend([imagefield('logo-'+str(i),cx-box/2,y+36,box,box),field('equipo-'+str(i),cx,y+h-22,260,28)])
 save('04-EQUIPOS-'+str(n),svg,fields)

for n in [12,15]:
 svg=frame('TABLA DE POSICIONES')+rect(24,330,936,270)+rect(24,330,936,4,'url(#oro)')+txt('lider',44,371,'01 · EQUIPO LÍDER',30,'#DCCC9C');fields=[]
 for k in range(4):
  x=44+k*142;svg+=slot('personaje-0-'+str(k),x,389,124,138);fields.append(imagefield('personaje-0-'+str(k),x,389,124,138))
 svg+=slot('logo-0',738,382,174,145)+txt('equipo-0',44,578,'',34);fields.extend([imagefield('logo-0',738,382,174,145),field('equipo-0',44,578,530,34)])
 for key,x,label in [('booyah',650,'BOOYAH'),('elims',786,'ELIMS.'),('puntos',930,'PTS.')]:
  svg+=txt(key+'-label-0',x,550,label,16,'#DCCC9C','end')+txt(key+'-0',x,578,'',34,'#DCCC9C','end');fields.append(field(key+'-0',x,578,100,34))
 left=5 if n==12 else 7
 for col,indices in enumerate([range(1,left+1),range(left+1,n)]):
  x=24+col*480;svg+=rect(x,626,456,42,'url(#oro)')+txt('head-'+str(col),x+16,656,'EQUIPO',23,'#101111')+txt('headpts-'+str(col),x+435,656,'PTS.',23,'#101111','end')
  for j,i in enumerate(indices):
   y=688+j*125
   svg+=f'<g id="fila-{i}">'+rect(x,y,456,110)+txt('pos-'+str(i),x+14,y+37,str(i+1).zfill(2),30,'#DCCC9C')+slot('logo-'+str(i),x+68,y+15,48,48)+txt('equipo-'+str(i),x+130,y+49,'',27)+txt('elims-label-'+str(i),x+16,y+91,'ELIMS.',19,'#B6B2A7')+txt('elims-'+str(i),x+106,y+91,'',25)+txt('booyah-label-'+str(i),x+188,y+91,'BOOYAH',16,'#B6B2A7')+txt('booyah-'+str(i),x+284,y+91,'',25)+txt('puntos-'+str(i),x+435,y+91,'',35,'#DCCC9C','end')+'</g>'
   fields.extend([imagefield('logo-'+str(i),x+68,y+15,48,48),field('equipo-'+str(i),x+130,y+49,300,27),field('elims-'+str(i),x+106,y+91,65,25),field('booyah-'+str(i),x+284,y+91,60,25),field('puntos-'+str(i),x+435,y+91,100,35)])
 save('05-TABLA-'+str(n),svg,fields)

svg=frame('TOP 15 KILLERS');fields=[]
svg+=rect(24,330,936,50,'url(#oro)')+txt('head-jugador',136,366,'JUGADOR / EQUIPO',26,'#101111')+txt('head-kills',930,366,'ELIMS.',26,'#101111','end')
for i in range(15):
 y=398+i*79
 svg+=f'<g id="killer-{i}">'+rect(24,y,936,71)+txt('rank-'+str(i),40,y+46,str(i+1).zfill(2),35,'#DCCC9C')+slot('logo-'+str(i),103,y+11,48,48)+txt('jugador-'+str(i),170,y+30,'',28)+txt('equipo-'+str(i),170,y+58,'',20,'#B6B2A7')+txt('kills-'+str(i),930,y+48,'',40,'#DCCC9C','end')+'</g>'
 fields.extend([imagefield('logo-'+str(i),103,y+11,48,48),field('jugador-'+str(i),170,y+30,620,28),field('equipo-'+str(i),170,y+58,620,20),field('kills-'+str(i),930,y+48,120,40)])
save('06-TOP-15-KILLERS',svg,fields)
(out/'integracion.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
(out/'index.html').write_text('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pumas · Arte vertical</title><style>body{background:#101111;color:#eee;font:17px system-ui;padding:30px}h1,a{color:#DCCC9C}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:25px}img{width:100%;background:repeating-conic-gradient(#191b19 0% 25%,#242624 0% 50%) 0/24px 24px}a{display:block;margin:12px 0}</style><h1>Pumas Gaming · Vertical 1080 × 1920</h1><p>Negro y dorado · PNG con transparencia y SVG editable. Las zonas cuadriculadas son los huecos de video.</p><a href="ANALISIS-Y-MONTAJE.md">Análisis, medidas y composición simultánea</a><div class="grid">'+''.join(f'<article><h3>{name}</h3><a href="PNG/{name}.png"><img src="PNG/{name}.png" alt="{name}"></a><a href="SVG/{name}.svg">SVG editable</a></article>' for name in manifest['assets'])+'</div></html>',encoding='utf8')
print('Creados',len(manifest['assets']),'artes verticales en',out)
