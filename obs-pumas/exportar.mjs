import {Browser} from '../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {dirname,join} from 'node:path';
const root=dirname(fileURLToPath(import.meta.url));
mkdirSync(join(root,'PNG'),{recursive:true});
const browser=await Browser.launch({width:1920,height:1080});
try{
const page=await browser.newPage({width:1920,height:1080});
await page.send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});
const jobs=['inicio','equipos','partida','casters','camara','pausa','resultados','general','booyah','cierre','rotacion','miniatura','lowerthird'].map(s=>[s,s+'.html']);
for(const s of ['tabla-posiciones','top-15-killers','contador-salas']){jobs.push([s,s+'.html']);jobs.push([s+'-ARTE-SIN-DATOS','integracion/'+s+'.svg']);}
for(const n of [12,15])for(const type of ['tabla-posiciones','equipos','matchday']){const s=type+'-'+n;jobs.push([s,s+'.html']);jobs.push([s+'-ARTE-SIN-DATOS','integracion/'+s+'.svg']);}
for(let n=1;n<=6;n++) {jobs.push(['mapa-'+n,'mapa.html?ronda='+n]);jobs.push(['overlay-mapa-'+n,'overlay-mapa-'+n+'.html']);}
jobs.push(['overlay-mapa-6-bermuda','overlay-mapa-6-bermuda.html'],['overlay-mapa-6-purgatorio','overlay-mapa-6-purgatorio.html']);
const report=[];
for(const [name,file] of jobs.filter(([name])=>!process.env.PUMAS_EXPORTAR||process.env.PUMAS_EXPORTAR.split(',').includes(name))){
await page.setViewport({width:name.startsWith('matchday')?1080:1920,height:name.startsWith('matchday')?1350:1080});
await page.goto(pathToFileURL(join(root,file.split('?')[0])).href+(file.includes('?')?'?'+file.split('?')[1]:''),{settleMs:100});
await page.eval(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});
if(file.endsWith('.svg'))await page.eval(()=>{window.PUMAS_READY=true});
const check=await page.eval(()=>({ready:window.PUMAS_READY,broken:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src),overflow:[...document.querySelectorAll('h1,h2,strong')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>x.textContent)}));
if(!check.ready||check.broken.length||check.overflow.length) throw Error(name+JSON.stringify(check));
await page.screenshot({path:join(root,'PNG',name+'.png'),format:'png'});
report.push({name,...check});
console.log('OK',name);
}
writeFileSync(join(root,'verificacion.json'),JSON.stringify({capturas:report,erroresJS:page.consoleErrors},null,2));
if(page.consoleErrors.length)throw Error(page.consoleErrors.join('\n'));
}finally{await browser.close()}
