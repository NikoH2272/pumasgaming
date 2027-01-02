import {Browser} from '../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';
import {dirname,join} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {readFileSync,writeFileSync} from 'node:fs';
const root=join(dirname(fileURLToPath(import.meta.url)),'tiktok');const m=JSON.parse(readFileSync(join(root,'integracion.json')));
const b=await Browser.launch({width:1080,height:1920});
try{const p=await b.newPage({width:1080,height:1920});await p.send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});const report=[];
for(const name of Object.keys(m.assets)){
await p.goto(pathToFileURL(join(root,'HTML',name+'.html')).href,{settleMs:30});await p.eval(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('image[href]')].map(i=>new Promise((res,rej)=>{const im=new Image;im.onload=res;im.onerror=()=>rej(Error('Imagen rota'));im.src=i.getAttribute('href')})))});
const overflow=await p.eval(()=>[...document.querySelectorAll('text')].filter(t=>t.getBoundingClientRect().right>961&&t.id!=='marca').map(t=>t.id));if(overflow.length)throw Error(name+': texto fuera de zona '+overflow);
await p.screenshot({path:join(root,'PNG',name+'.png'),format:'png'});report.push({name,width:1080,height:1920});console.log('OK',name);
}if(p.consoleErrors.length)throw Error(p.consoleErrors.join('\n'));writeFileSync(join(root,'verificacion.json'),JSON.stringify({renders:report,erroresJS:p.consoleErrors},null,2));
}finally{await b.close()}
