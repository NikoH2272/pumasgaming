from pathlib import Path
import base64,json

root=Path(__file__).resolve().parent
out=root/'integracion';out.mkdir(exist_ok=True)
logo=base64.b64encode((root/'assets/pumas.png').read_bytes()).decode()
fonts=''.join('@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+base64.b64encode((root/'assets'/file).read_bytes()).decode()+')}' for family,file in [('Barlow','barlow-normal-500.woff2'),('Condensed','barlow-condensed-normal-700.woff2')])
def text(id,x,y,value,size=30,fill='#F8F7F2',anchor='start',font='Barlow'):
 return f'<text id="{id}" x="{x}" y="{y}" fill="{fill}" font-family="{font},Arial,sans-serif" font-size="{size}" text-anchor="{anchor}">{value}</text>'
def rect(x,y,w,h,fill,stroke='none'):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{stroke}"/>'
def image_slot(id,x,y,w,h):
 return f'<g id="{id}-marco">'+rect(x,y,w,h,'#101111','#DCCC9C55')+f'</g><image id="{id}" x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMax meet"/>'
def frame(title,eyebrow):
 return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><style>{fonts}</style><linearGradient id="panel"><stop stop-color="#28271F"/><stop offset="1" stop-color="#151817"/></linearGradient><linearGradient id="gold"><stop stop-color="#F6E9C3"/><stop offset="1" stop-color="#A58A49"/></linearGradient><pattern id="lines" width="140" height="140" patternUnits="userSpaceOnUse"><path d="M0 70L70 0 140 70 70 140Z M20 70L70 20 120 70 70 120Z" fill="none" stroke="#DCCC9C" stroke-opacity=".035"/></pattern></defs><g id="fondo">{rect(0,0,1920,1080,'#101111')}{rect(0,0,1920,1080,'url(#lines)')}{rect(0,0,12,1080,'url(#gold)')}</g><g id="marca"><image x="80" y="55" width="58" height="58" xlink:href="data:image/png;base64,{logo}"/>{text('marca-texto',160,92,'PUMAS GAMING',23,'#F8F7F2')}{text('evento',1840,92,'ENTRENAMIENTOS · FREE FIRE',22,'#DCCC9C','end')}</g><g id="cabecera">{text('etiqueta',80,194,eyebrow,20,'#DCCC9C')}{text('titulo',80,280,title,94,'#F8F7F2','start','Condensed')}</g><g id="pie">{rect(80,994,1760,1,'#DCCC9C55')}{text('web',80,1038,'pumasgaming.com',22,'#DCCC9C')}{text('pie-derecho',1840,1038,'PUMAS GAMING · TRANSMISIÓN OFICIAL',20,'#B6B2A7','end')}</g>'''

manifest={'canvas':{'width':1920,'height':1080},'palette':{'background':'#101111','gold':'#DCCC9C','cream':'#F6E9C3','white':'#F8F7F2'},'assets':{}}
def write(name,svg,fields,mode):
 svg+='</svg>'
 (out/(name+'.svg')).write_text(svg,encoding='utf8')
 manifest['assets'][name]={'file':name+'.svg','fields':fields}
 # El SVG sin datos es el arte base. El HTML aplica datos editables de config.js.
 script='''const c=window.PUMAS;const set=(id,v)=>{const n=document.getElementById(id);if(n)n.textContent=v??''};set('evento',c.evento);set('web',c.web);'''
 if mode=='tabla':
  script+='const maxEquipos='+('12' if name.endswith('-12') else '15')+';'
  script+='''const image=(id,src)=>{const n=document.getElementById(id);if(n&&typeof src==='string'&&/^(assets|logos|personajes)\\/[\\w .\\/-]+\\.(png|webp|jpe?g)$/i.test(src))n.setAttribute('href',src)};const rows=[...c.equipos].sort((a,b)=>(Number(b.puntos)||0)-(Number(a.puntos)||0)).slice(0,maxEquipos);rows.forEach((t,i)=>{set('equipo-'+i,t.nombre);set('booyah-'+i,t.booyah??'—');set('elims-'+i,t.kills??'—');set('puntos-'+i,t.puntos??'—');image('logo-'+i,t.logo);if(i===0)(t.personajes||[]).slice(0,4).forEach((src,k)=>image('personaje-0-'+k,src))});'''
 elif mode=='killers':
  script+='''const rows=[...(c.topKillers||[])].sort((a,b)=>(Number(b.kills)||0)-(Number(a.kills)||0)).slice(0,15);rows.forEach((t,i)=>{set('jugador-'+i,t.nombre);set('equipo-'+i,t.equipo);set('kills-'+i,t.kills??'—')});'''
 elif mode=='salas':
  script+='''set('sala-actual',String(c.salaActual||1).padStart(2,'0'));set('salas-total','/ '+String(c.mapas.length).padStart(2,'0'));set('mapa-actual',c.mapas[(c.salaActual||1)-1]||'POR CONFIRMAR');'''
 elif mode=='equipos' or mode=='matchday':
  script+='const maxEquipos='+('12' if name.endswith('-12') else '15')+';'
  script+='''c.equipos.slice(0,maxEquipos).forEach((t,i)=>{set('equipo-'+i,t.nombre);const n=document.getElementById('logo-'+i);if(n&&typeof t.logo==='string'&&/^(assets|logos)\\/[\\w .\\/-]+\\.(png|webp|jpe?g)$/i.test(t.logo))n.setAttribute('href',t.logo)});set('fecha',c.fecha||'');set('hora',c.horario||'');'''
 (root/(name+'.html')).write_text('<!doctype html><html lang="es"><meta charset="utf-8"><title>Pumas · '+name+'</title><style>html,body{margin:0;background:transparent}svg{display:block}</style>'+svg+'<script src="config.js"></script><script>'+script+'window.PUMAS_READY=true;</script></html>',encoding='utf8')

def crear_tabla(cantidad):
 izquierda=6 if cantidad==12 else 8
 svg=frame('TABLA DE POSICIONES','CLASIFICACIÓN GENERAL');fields=[]
 # Dos columnas de posiciones. La primera abre con una tarjeta mayor para el líder.
 svg+='<g id="tabla-columna-0"><g id="fila-0">'+rect(80,330,862,286,'url(#panel)')+rect(80,330,862,5,'url(#gold)')
 svg+=text('pos-0',105,382,'01',52,'#DCCC9C',font='Condensed')+text('lider-label',182,376,'EQUIPO LÍDER',24,'#DCCC9C',font='Condensed')
 for k,x in enumerate([106,246,386,526]):
  svg+=image_slot('personaje-0-'+str(k),x,398,124,144)
  fields.append({'id':'personaje-0-'+str(k),'type':'image','x':x,'y':398,'width':124,'height':144,'fit':'contain-bottom'})
 svg+=image_slot('logo-0',718,386,164,156)
 fields.append({'id':'logo-0','type':'image','x':718,'y':386,'width':164,'height':156,'fit':'contain'})
 svg+=rect(80,556,862,60,'#DCCC9C12')+text('equipo-0',106,596,'',37,'#F8F7F2',font='Condensed')
 fields.append({'id':'equipo-0','type':'text','x':106,'baseline':596,'maxWidth':440,'fontSize':37,'anchor':'start'})
 for key,x,label in [('booyah',654,'BOOYAH'),('elims',766,'ELIMS.'),('puntos',879,'PTS.')]:
  svg+=text(key+'-label-0',x,575,label,13,'#DCCC9C','middle')+text(key+'-0',x,604,'',29,'#F8F7F2','middle','Condensed')
  fields.append({'id':key+'-0','type':'text','x':x,'baseline':604,'maxWidth':80,'fontSize':29,'anchor':'middle'})
 svg+='</g>'
 for col,x,header,indices in [(0,80,632,range(1,izquierda)),(1,978,330,range(izquierda,cantidad))]:
  if col:svg+='<g id="tabla-columna-1">'
  svg+=rect(x,header,862,38,'url(#gold)')
  for id,tx,label,anchor in [('pos',x+17,'POS.','start'),('equipo',x+122,'EQUIPO','start'),('booyah',x+594,'BOOYAH','middle'),('elims',x+699,'ELIMS.','middle'),('pts',x+807,'PTS.','middle')]:svg+=text(f'cabecera-{col}-{id}',tx,header+26,label,17,'#101111',anchor)
  for j,i in enumerate(indices):
   y=(680+j*(54 if cantidad==12 else 39)) if col==0 else (382+j*(95 if cantidad==12 else 81))
   h=(45 if cantidad==12 else 33) if col==0 else (82 if cantidad==12 else 71);baseline=y+(33 if cantidad==12 else 25) if col==0 else y+(53 if cantidad==12 else 46);size=(29 if cantidad==12 else 26) if col==0 else 32
   svg+=f'<g id="fila-{i}">'+rect(x,y,862,h,'url(#panel)')+rect(x,y+h-1,862,1,'#DCCC9C33')+text('pos-'+str(i),x+17,baseline,str(i+1).zfill(2),size,'#DCCC9C',font='Condensed')
   box=(35 if cantidad==12 else 27) if col==0 else 43;bx=x+65;by=y+(h-box)/2
   svg+=image_slot('logo-'+str(i),bx,by,box,box)
   fields.append({'id':'logo-'+str(i),'type':'image','x':bx,'y':by,'width':box,'height':box,'fit':'contain'})
   for key,tx,anchor,width in [('equipo',x+122,'start',410),('booyah',x+594,'middle',80),('elims',x+699,'middle',80),('puntos',x+807,'middle',80)]:
    svg+=text(key+'-'+str(i),tx,baseline,'',size,'#F8F7F2',anchor,'Condensed');fields.append({'id':key+'-'+str(i),'type':'text','x':tx,'baseline':baseline,'maxWidth':width,'fontSize':size,'anchor':anchor})
   svg+='</g>'
  svg+='</g>'
 write('tabla-posiciones-'+str(cantidad),svg,fields,'tabla')
 if cantidad==15:write('tabla-posiciones',svg,fields,'tabla')

crear_tabla(12)
crear_tabla(15)

svg=frame('TOP 15 KILLERS','ELIMINACIONES · CLASIFICACIÓN INDIVIDUAL');fields=[]
for col,x in enumerate([80,678,1276]):
 svg+=f'<g id="killers-columna-{col}">'+rect(x,330,564,48,'url(#gold)')+text('head-player-'+str(col),x+90,361,'JUGADOR / EQUIPO',19,'#101111')+text('head-kills-'+str(col),x+514,361,'ELIMS.',19,'#101111','middle')
 for j in range(5):
  i=col*5+j;y=398+j*106
  svg+=f'<g id="killer-fila-{i}">'+rect(x,y,564,90,'url(#panel)')+rect(x,y,4,90,'#DCCC9C')+text('rank-'+str(i),x+20,y+57,str(i+1).zfill(2),42,'#DCCC9C',font='Condensed')
  for key,tx,ty,size,anchor,width in [('jugador',x+90,y+39,32,'start',330),('equipo',x+90,y+68,20,'start',330),('kills',x+514,y+57,45,'middle',80)]:
   svg+=text(key+'-'+str(i),tx,ty,'',size,'#B6B2A7' if key=='equipo' else '#F8F7F2',anchor,'Barlow' if key=='equipo' else 'Condensed');fields.append({'id':key+'-'+str(i),'x':tx,'baseline':ty,'maxWidth':width,'fontSize':size,'anchor':anchor})
  svg+='</g>'
 svg+='</g>'
write('top-15-killers',svg,fields,'killers')

svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><style>{fonts}</style></defs><g id="contador-salas">'+rect(60,60,560,150,'#101111')+rect(60,60,7,150,'#DCCC9C')+rect(67,60,140,150,'#DCCC9C')+text('sala-label',137,94,'SALA',19,'#101111','middle')+text('sala-actual',132,174,'01',74,'#101111','middle','Condensed')+text('salas-total',246,114,'/ 06',32,'#DCCC9C')+text('mapa-actual',238,168,'BERMUDA',43,'#F8F7F2',font='Condensed')+'</g>'
write('contador-salas',svg,[{'id':'sala-actual','x':132,'baseline':174,'fontSize':74},{'id':'salas-total','x':246,'baseline':114,'fontSize':32},{'id':'mapa-actual','x':238,'baseline':168,'fontSize':43,'maxWidth':360}],'salas')

def crear_equipos(cantidad):
 svg=frame('EQUIPOS EN JUEGO',str(cantidad)+' EQUIPOS · TRANSMISIÓN OFICIAL');fields=[]
 cols=4 if cantidad==12 else 5;gap=20;w=(1760-gap*(cols-1))/cols
 for i in range(cantidad):
  x=80+(i%cols)*(w+gap);y=330+(i//cols)*207;cx=x+w/2
  svg+=f'<g id="tarjeta-{i}">'+rect(x,y,w,185,'url(#panel)')+rect(x,y,w,2,'#DCCC9C66')+text('slot-'+str(i),x+18,y+27,'SLOT '+str(i+1).zfill(2),17,'#DCCC9C')+image_slot('logo-'+str(i),cx-49,y+28,98,98)+text('equipo-'+str(i),cx,y+162,'',29,'#F8F7F2','middle','Condensed')+'</g>'
  fields.extend([{'id':'logo-'+str(i),'type':'image','x':cx-49,'y':y+28,'width':98,'height':98,'fit':'contain'},{'id':'equipo-'+str(i),'type':'text','x':cx,'baseline':y+162,'maxWidth':w-36,'fontSize':29,'anchor':'middle'}])
 write('equipos-'+str(cantidad),svg,fields,'equipos')
 if cantidad==15:write('equipos',svg,fields,'equipos')

def crear_matchday(cantidad):
 svg=f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1350" viewBox="0 0 1080 1350"><defs><style>{fonts}</style><linearGradient id="panel"><stop stop-color="#28271F"/><stop offset="1" stop-color="#151817"/></linearGradient><linearGradient id="gold"><stop stop-color="#F6E9C3"/><stop offset="1" stop-color="#A58A49"/></linearGradient></defs>'
 svg+=rect(0,0,1080,1350,'#101111')+rect(0,0,10,1350,'url(#gold)')+rect(730,0,350,1350,'#DCCC9C05')
 svg+=f'<image x="56" y="46" width="66" height="66" xlink:href="data:image/png;base64,{logo}"/>'+text('marca',144,88,'PUMAS GAMING',24,'#DCCC9C')+text('formato',1024,88,'FREE FIRE',24,'#DCCC9C','end')
 svg+=text('titulo-match',51,281,'MATCH',186,'#F8F7F2',font='Condensed')+text('titulo-day',556,281,'DAY',186,'#DCCC9C',font='Condensed')+text('evento',56,348,'',36,'#F8F7F2',font='Condensed')
 svg+=rect(56,378,968,1,'#DCCC9C66')+text('fecha-label',56,419,'FECHA',17,'#DCCC9C')+rect(56,435,468,64,'#191B19','#DCCC9C44')+text('fecha',76,478,'',30,'#F8F7F2',font='Condensed')+text('hora-label',556,419,'HORA',17,'#DCCC9C')+rect(556,435,468,64,'#191B19','#DCCC9C44')+text('hora',576,478,'',30,'#F8F7F2',font='Condensed')
 svg+=text('participantes',56,550,str(cantidad)+' EQUIPOS · UNA JORNADA',22,'#DCCC9C')
 fields=[{'id':'evento','type':'text','x':56,'baseline':348,'maxWidth':968,'fontSize':36},{'id':'fecha','type':'text','x':76,'baseline':478,'maxWidth':428,'fontSize':30},{'id':'hora','type':'text','x':576,'baseline':478,'maxWidth':428,'fontSize':30}]
 cols=4 if cantidad==12 else 5;gap=14;w=(968-gap*(cols-1))/cols
 for i in range(cantidad):
  x=56+(i%cols)*(w+gap);y=580+(i//cols)*174;cx=x+w/2
  svg+=f'<g id="tarjeta-{i}">'+rect(x,y,w,158,'url(#panel)')+rect(x,y,w,2,'#DCCC9C55')+text('slot-'+str(i),x+12,y+23,str(i+1).zfill(2),17,'#DCCC9C')+image_slot('logo-'+str(i),cx-38,y+22,76,76)+text('equipo-'+str(i),cx,y+137,'',23,'#F8F7F2','middle','Condensed')+'</g>'
  fields.extend([{'id':'logo-'+str(i),'type':'image','x':cx-38,'y':y+22,'width':76,'height':76,'fit':'contain'},{'id':'equipo-'+str(i),'type':'text','x':cx,'baseline':y+137,'maxWidth':w-20,'fontSize':23,'anchor':'middle'}])
 svg+=rect(56,1154,968,2,'url(#gold)')+text('youtube',540,1228,'EN VIVO POR YOUTUBE',48,'#DCCC9C','middle','Condensed')+text('web',540,1291,'pumasgaming.com',27,'#F8F7F2','middle')
 name='matchday-'+str(cantidad);write(name,svg,fields,'matchday');manifest['assets'][name]['canvas']={'width':1080,'height':1350}

for cantidad in [12,15]:crear_equipos(cantidad);crear_matchday(cantidad)
(out/'campos.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
print('Arte SVG e interfaces HTML creados en',out)
import runpy
runpy.run_path(str(root/'crear-hud-juego.py'))
