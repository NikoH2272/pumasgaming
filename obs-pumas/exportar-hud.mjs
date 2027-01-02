import {Browser} from '../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';
import {dirname,join} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));const b=await Browser.launch();
try{const p=await b.newPage();await p.send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});
const jobs=[['contador-mapa-rojo',350,134],['marca-pumas-azul',278,74],['partida',1920,1080],['contador-salas',1920,1080],['contador-salas-ARTE-SIN-DATOS',1920,1080],['marca-pumas',1920,1080],...Array.from({length:6},(_,i)=>['overlay-mapa-'+(i+1),1920,1080]),['overlay-mapa-6-bermuda',1920,1080],['overlay-mapa-6-purgatorio',1920,1080]];
for(const [name,width,height] of jobs){
await p.setViewport({width,height});await p.goto(pathToFileURL(join(root,name+'.html')).href,{settleMs:50});
await p.eval(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('svg image')].map(i=>new Promise(r=>{const x=new Image();x.onload=r;x.onerror=r;x.src=i.getAttribute('href')})))});
await p.screenshot({path:join(root,'PNG',name+'.png'),format:'png'});console.log('OK',name,width,height);
}if(p.consoleErrors.length)throw Error(p.consoleErrors.join('\n'));
}finally{await b.close()}
