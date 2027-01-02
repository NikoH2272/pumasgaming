from pathlib import Path
root=Path(__file__).resolve().parent
p=root/'crear-hud-juego.py';s=p.read_text(encoding='utf8')
for old,new in {'#171113':'#101111','#E32836':'#DCCC9C','#F3848D':'#DCCC9C','#0D192B':'#101111','#2877EC':'#DCCC9C'}.items():s=s.replace(old,new)
p.write_text(s,encoding='utf8')
for name in ['LEEME.md','integracion/INTEGRAR-EN-APLICACION.md']:
 p=root/name;s=p.read_text(encoding='utf8').replace('acento rojo','acento dorado').replace('acento azul','acento dorado');p.write_text(s,encoding='utf8')
