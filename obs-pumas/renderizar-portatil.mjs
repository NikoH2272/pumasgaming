import {Browser} from './lib/cdp.mjs';
import {resolve,dirname,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {existsSync,mkdirSync} from 'node:fs';
const [input,output,w='1080',h='1920']=process.argv.slice(2);
if(!input||!output)throw Error('Uso: node fuentes/renderizar.mjs entrada.html salida.png ancho alto');
const source=resolve(input),target=resolve(output),width=Number(w),height=Number(h);
if(!existsSync(source)||!['.html','.svg'].includes(extname(source).toLowerCase()))throw Error('Usa un HTML o SVG local existente.');
if(!Number.isInteger(width)||!Number.isInteger(height)||width<100||height<100||width>8000||height>8000)throw Error('Dimensiones no válidas.');
if(extname(target).toLowerCase()!=='.png')throw Error('La salida debe ser PNG.');
mkdirSync(dirname(target),{recursive:true});
const browser=await Browser.launch({width,height});
try{
const page=await browser.newPage({width,height});
await page.send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});
await page.goto(pathToFileURL(source).href,{settleMs:50,timeoutMs:5000});
await page.eval(async()=>{
 await document.fonts.ready;
 if(window.ARTE_READY)await window.ARTE_READY;
 await Promise.all([...document.querySelectorAll('img[src],svg image[href]')].map(n=>new Promise((r,j)=>{const im=new Image;im.onload=r;im.onerror=()=>j(Error('Imagen local no disponible'));im.src=n.getAttribute('href')||n.getAttribute('src')})));
});
if(page.consoleErrors.length)throw Error(page.consoleErrors.join('\n'));
await page.screenshot({path:target,format:'png'});
console.log('PNG creado:',target,width+'x'+height);
}finally{await browser.close()}
