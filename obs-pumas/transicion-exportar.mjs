import {Browser} from '../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';
import {mkdirSync} from 'node:fs';import {fileURLToPath,pathToFileURL} from 'node:url';import {dirname,join} from 'node:path';
const root=dirname(fileURLToPath(import.meta.url));const frames=join(root,'frames-transicion');mkdirSync(frames,{recursive:true});
const b=await Browser.launch({width:1920,height:1080});
try{const p=await b.newPage({width:1920,height:1080});await p.send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});
await p.goto(pathToFileURL(join(root,'transicion.html')).href,{settleMs:0});
await p.eval(async()=>{await document.fonts.ready;await document.images[0].decode();document.getAnimations().forEach(a=>a.pause())});
for(let i=0;i<46;i++){await p.eval(t=>{document.getAnimations().forEach(a=>{a.currentTime=t})},i*1000/30);await p.screenshot({path:join(frames,String(i).padStart(3,'0')+'.png'),format:'png'});}
console.log('46 fotogramas RGBA exportados');}finally{await b.close()}
