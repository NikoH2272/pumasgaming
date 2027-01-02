from pathlib import Path
p=Path(__file__).with_name('crear-arte-integrable.py')
s=p.read_text(encoding='utf8')
if 'def crear_tabla(cantidad)' not in s:
 start=s.index("svg=frame('TABLA DE POSICIONES'");end=s.index("svg=frame('TOP 15 KILLERS'",start)
 block=s[start:end].rstrip()
 block=block.replace('range(1,8)','range(1,izquierda)').replace('range(8,15)','range(izquierda,cantidad)')
 block=block.replace('(680+j*39)', '(680+j*(54 if cantidad==12 else 39))').replace('(382+j*81)','(382+j*(95 if cantidad==12 else 81))')
 block=block.replace('h=33 if col==0 else 71;baseline=y+(25 if col==0 else 46);size=26 if col==0 else 32','h=(45 if cantidad==12 else 33) if col==0 else (82 if cantidad==12 else 71);baseline=y+(33 if cantidad==12 else 25) if col==0 else y+(53 if cantidad==12 else 46);size=(29 if cantidad==12 else 26) if col==0 else 32')
 block=block.replace('box=27 if col==0 else 43','box=(35 if cantidad==12 else 27) if col==0 else 43')
 block=block.replace("write('tabla-posiciones',svg,fields,'tabla')","write('tabla-posiciones-'+str(cantidad),svg,fields,'tabla')\nif cantidad==15:write('tabla-posiciones',svg,fields,'tabla')")
 s=s[:start]+'def crear_tabla(cantidad):\n izquierda=6 if cantidad==12 else 8\n'+'\n'.join(' '+line for line in block.splitlines())+'\n\ncrear_tabla(12)\ncrear_tabla(15)\n\n'+s[end:]
 s=s.replace("if mode=='tabla':\n", "if mode=='tabla':\n  script+='const maxEquipos='+('12' if name.endswith('-12') else '15')+';'\n")
 s=s.replace('.slice(0,15);rows.forEach((t,i)=>', '.slice(0,maxEquipos);rows.forEach((t,i)=>',1)
 p.write_text(s,encoding='utf8')

# Mantener solo las dos capacidades autorizadas en el editor.
p=Path(__file__).with_name('index.html');s=p.read_text(encoding='utf8')
s=s.replace('de 1 a 24','12 o 15').replace('||!c.equipos.length||c.equipos.length>24','||![12,15].includes(c.equipos.length)').replace('Usa entre 1 y 24 equipos.','Usa exactamente 12 o 15 equipos.')
s=s.replace("'equipos','tabla-posiciones'","'equipos-12','equipos-15','tabla-posiciones-12','tabla-posiciones-15','matchday-12','matchday-15'")
p.write_text(s,encoding='utf8')
