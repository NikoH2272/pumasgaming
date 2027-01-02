import {Browser} from '../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';
import {dirname,join} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {readFileSync,writeFileSync} from 'node:fs';
const root=join(dirname(fileURLToPath(import.meta.url)),'tiktok/propuestas-caribe');const b=await Browser.launch();
try{
const p=await b.newPage({width:1300,height:1100});await p.goto(pathToFileURL(join(root,'editor.html')).href,{settleMs:200});
const sponsor='data:image/png;base64,'+readFileSync(join(root,'assets/proyectn.png')).toString('base64');
const result=await p.eval(async sponsor=>{
 const initial=PumasArte.getConfig();if(initial.design!=='01-MONUMENTO-CARIBE')throw Error('Diseño inicial incorrecto');
 const sample={...initial,design:'03-LEGADO-PUMAS',titles:['FINALIZAMOS','NOS VEMOS'],preset:'finalizamos',sponsors:[sponsor,'','']};
 await PumasArte.loadConfig(sample);
 const svg=document.querySelector('#preview svg');if(svg.querySelector('#titular-0').textContent!=='FINALIZAMOS')throw Error('El título no cambió');if(svg.querySelector('#sponsor-0').getAttribute('href')!==sponsor)throw Error('Sponsor no insertado');
 if(!svg.querySelector('#proyectn-logo'))throw Error('Falta ProyectN');
 const blob=await PumasArte.exportPNG(),img=new Image,url=URL.createObjectURL(blob);img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);const alpha=ctx.getImageData(500,900,1,1).data[3];if(alpha!==0)throw Error('Se perdió alfa del juego');URL.revokeObjectURL(url);
 await PumasArte.loadConfig({...sample,showGame:false});const closed=await PumasArte.exportPNG(),im2=new Image,u2=URL.createObjectURL(closed);im2.src=u2;await im2.decode();ctx.clearRect(0,0,1080,1920);ctx.drawImage(im2,0,0);const alphaClosed=ctx.getImageData(500,900,1,1).data[3];if(alphaClosed!==255)throw Error('No cerró el hueco');URL.revokeObjectURL(u2);
 await PumasArte.loadConfig(initial);
 return {tituloEditable:true,sponsorInsertado:true,logoProyectn:true,png:{width:img.width,height:img.height,bytes:blob.size,alphaJuego:alpha,alphaFondoCerrado:alphaClosed},configJSON:true};
},sponsor);
if(p.consoleErrors.length)throw Error(p.consoleErrors.join('\n'));
writeFileSync(join(root,'verificacion-editor.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await b.close()}
