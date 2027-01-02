(()=>{
const text=(svg,id,value)=>{const n=svg.querySelector('[id="'+id+'"]');if(n)n.textContent=String(value??'')};
const validImage=v=>typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<10000000;
async function apply(svg,c){
 const titles=Array.isArray(c.titles)?c.titles:[];
 titles.forEach((v,i)=>text(svg,'titular-'+i,v));
 for(const [id,key] of [['logro','badge'],['sala','sala'],['mapa','mapa'],['web','web'],['evento','evento']])text(svg,id,c[key]);
 (c.sponsors||[]).slice(0,3).forEach((v,i)=>{const n=svg.querySelector('#sponsor-'+i);if(!n)return;if(validImage(v))n.setAttribute('href',v);else n.removeAttribute('href')});
 const mask=svg.querySelector('mask#ventana rect:nth-child(2)');if(mask)mask.setAttribute('fill',c.showGame===false?'white':'black');
 await document.fonts.ready;await new Promise(r=>requestAnimationFrame(r));
 const problems=[];
 for(const node of svg.querySelectorAll('text')){
  const original=Number(node.dataset.originalSize||node.getAttribute('font-size'));node.dataset.originalSize=original;node.setAttribute('font-size',original);
  const x=Number(node.getAttribute('x')),end=node.getAttribute('text-anchor')==='end';
  const max=node.id==='sala'?320:end?Math.min(620,x-24):960-x;
  const length=node.getComputedTextLength();
  if(length>max){node.setAttribute('font-size',Math.max(20,original*max/length*.98));if(node.getComputedTextLength()>max+1)problems.push(node.id)}
 }
 return problems;
}
function serialized(svg){const clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');return new XMLSerializer().serializeToString(clone)}
async function png(svg){
 const url=URL.createObjectURL(new Blob([serialized(svg)],{type:'image/svg+xml;charset=utf-8'}));
 try{const image=new Image;image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;const context=canvas.getContext('2d');context.clearRect(0,0,1080,1920);context.drawImage(image,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Export PNG imposible')),'image/png'))}finally{URL.revokeObjectURL(url)}
}
window.ArteRuntime={apply,serialized,png,validImage};
})();
