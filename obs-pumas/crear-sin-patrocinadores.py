from pathlib import Path
import xml.etree.ElementTree as E,json
root=Path(__file__).resolve().parent/'tiktok/propuestas-caribe'
out=root/'SIN-PATROCINADORES'
for d in ['SVG','HTML','PNG','PREVIAS']:(out/d).mkdir(parents=True,exist_ok=True)
E.register_namespace('','http://www.w3.org/2000/svg')
m=json.loads((root/'integracion.json').read_text(encoding='utf8'))
remove={'sponsors-label'}|{f'sponsor-{i}{suffix}' for i in range(3) for suffix in ['', '-marco']}
for v in m['variants']:
 name=v['name'];svg=E.fromstring((root/'SVG'/f'{name}.svg').read_text(encoding='utf8'))
 for parent in list(svg.iter()):
  for child in list(parent):
   if child.get('id') in remove:parent.remove(child)
 ids={n.get('id') for n in svg.iter()};assert not (remove&ids);assert 'impulsado-proyectn' in ids
 text=E.tostring(svg,encoding='unicode')
 (out/'SVG'/f'{name}.svg').write_text(text,encoding='utf8')
 (out/'HTML'/f'{name}.html').write_text('<!doctype html><html lang="es"><meta charset="utf-8"><style>body{margin:0;background:transparent}svg{display:block}</style>'+text+'</html>',encoding='utf8')
 v['sponsors']=[]
(out/'integracion.json').write_text(json.dumps(m,ensure_ascii=False,indent=2),encoding='utf8')
(out/'LEEME.md').write_text('''# Tres propuestas sin patrocinadores

Se quitaron el título Nuestros aliados y los tres recuadros de sponsors. Se conserva Impulsado por ProyectN con el logo blanco proporcionado. Los PNG son 1080 × 1920 y mantienen transparente el hueco del juego. SVG/ contiene las mismas composiciones editables. Las versiones anteriores permanecen en la carpeta superior.
''',encoding='utf8')
print('Tres SVG sin sección de patrocinadores preparados')
