from pathlib import Path
import json
root=Path(__file__).resolve().parent/'tiktok/propuestas-caribe'
m=json.loads((root/'integracion.json').read_text(encoding='utf8'))
presets={
 '01-MONUMENTO-CARIBE':{'caribe':['SOMOS','CAMPEONES','DEL CARIBE'],'iniciamos':['EN BREVE','INICIAMOS','PUMAS GAMING'],'en-directo':['PUMAS','EN DIRECTO','FREE FIRE'],'pausa':['VOLVEMOS','EN SEGUIDA','PUMAS GAMING'],'finalizamos':['GRACIAS','FINALIZAMOS','PUMAS GAMING']},
 '02-ARENA-CARIBE':{'caribe':['ORGULLO','DEL CARIBE'],'iniciamos':['INICIAMOS','EN BREVE'],'en-directo':['PUMAS','EN DIRECTO'],'pausa':['YA','VOLVEMOS'],'finalizamos':['FINALIZAMOS','GRACIAS POR VER']},
 '03-LEGADO-PUMAS':{'caribe':['PUMAS','GAMING'],'iniciamos':['INICIAMOS','EN BREVE'],'en-directo':['PUMAS','EN DIRECTO'],'pausa':['YA','VOLVEMOS'],'finalizamos':['FINALIZAMOS','NOS VEMOS']}
}
templates={v['name']:(root/'SVG'/f'{v["name"]}.svg').read_text(encoding='utf8') for v in m['variants']}
bundle={'manifest':m,'templates':templates,'presets':presets}
(root/'plantillas.js').write_text('window.PUMAS_ARTE = '+json.dumps(bundle,ensure_ascii=False)+';\n',encoding='utf8')
for v in m['variants']:
 name=v['name']
 for preset,titles in presets[name].items():
  config={'design':name,'preset':preset,'titles':titles,'badge':'FFLA CARIBE · 2026' if preset=='caribe' else 'ENTRENAMIENTOS OFICIALES','sala':'SALA 01 / 06','mapa':'BERMUDA','web':'pumasgaming.com','evento':'ENTRENAMIENTOS PUMAS','sponsors':['','',''],'showGame':True}
  stem=name+'--'+preset
  html='<!doctype html><html lang="es"><meta charset="utf-8"><style>html,body{margin:0;background:transparent}svg{display:block}</style>'+templates[name]+'<script src="../arte-runtime.js"></script><script>window.ARTE_CONFIG='+json.dumps(config,ensure_ascii=False)+';window.ARTE_READY=window.ArteRuntime.apply(document.querySelector("svg"),window.ARTE_CONFIG);</script></html>'
  (root/'HTML'/f'{stem}.html').write_text(html,encoding='utf8')
manifest={'version':1,'designs':presets,'exports':[name+'--'+preset for name,ps in presets.items() for preset in ps]}
(root/'variantes.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
print('Preparados editor y 15 variantes de títulos')
p=root/'index.html';s=p.read_text(encoding='utf8');s=s.replace('<div class="grid">','<p><a href="editor.html">ABRIR EDITOR · Títulos y logos</a> · <a href="INTEGRACION-EDITABLE.md">Guía de integración</a></p><div class="grid">');p.write_text(s,encoding='utf8')
