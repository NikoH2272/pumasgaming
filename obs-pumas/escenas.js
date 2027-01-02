(()=>{
const c=window.PUMAS,p=new URLSearchParams(location.search),s=document.body.dataset.scene,root=document.getElementById('lienzo');
const e=x=>String(x??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const safeLogo=x=>typeof x==='string'&&/^(assets\/|logos\/)[\w .\/-]+\.(png|webp|jpe?g|svg)$/i.test(x)?e(x):'';
const teams=Array.isArray(c.equipos)?c.equipos.slice(0,24):[];
const round=Math.max(1,Math.min(c.mapas.length,Number(p.get('ronda'))||1)),map=p.get('mapa')||c.mapas[round-1];
const images={BERMUDA:'bermuda',PURGATORIO:'purgatorio',NEXTERRA:'nexterra',KALAHARI:'kalahari',SOLARA:'solara'};
const logo='<img src="assets/pumas.png" alt="Pumas">';
const chrome=(tag='TRANSMISIÓN OFICIAL')=>`<div class="bg"></div><div class="rail"></div><header class="top"><div class="brand">${logo}<span>PUMAS GAMING</span></div><div class="edition">${e(tag)}</div></header><footer class="footer"><b>${e(c.web)}</b><span>${e(c.evento)} · FREE FIRE</span></footer>`;
const heading=(label,title)=>`<div class="heading"><p class="eyebrow">${e(label)}</p><h1>${title}</h1></div>`;
const mapcard=()=>`<div class="mapcard"><div class="mapnum"><small>MAPA</small><b>${String(round).padStart(2,'0')}</b></div><div class="mapinfo"><small>RONDA ${round} DE ${c.mapas.length}</small><h2>${e(map)}</h2></div></div>`;
const hero=(label,title,desc,status)=>chrome()+`<img class="hero-logo" src="assets/pumas.png" alt=""><div class="hero"><div class="eyebrow">${e(label)}</div><h1>${title}</h1><p>${e(desc)}</p>${status?`<div class="status"><i></i>${status}</div>`:''}</div>`;
if(s==='inicio'||s==='pausa'||s==='cierre'||s==='miniatura'){
const data={inicio:[c.evento,'<em>INICIAMOS</em><br>EN BREVE',c.subtitulo,''],pausa:[c.evento,'YA<br><em>VOLVEMOS</em>','La competencia continúa en unos momentos.','PAUSA DE TRANSMISIÓN'],cierre:['GRACIAS POR ACOMPAÑARNOS','<em>FINALIZAMOS</em><br>EL DIRECTO',c.evento,'PUMAS GAMING'],miniatura:['PUMAS GAMING','FREE FIRE<br><em>EN DIRECTO</em>',c.evento,'ENTRENAMIENTOS']}[s];root.innerHTML=hero(...data);
}else if(s==='equipos'){
root.innerHTML=chrome()+heading(c.evento,'EQUIPOS <em>EN JUEGO</em>')+`<div class="counter">${String(teams.length).padStart(2,'0')}<small>PARTICIPANTES</small></div><div class="teams" style="grid-template-columns:repeat(${teams.length>16?6:teams.length>12?5:4},1fr)">${teams.map((t,i)=>`<div class="team"><span class="slot">SLOT ${String(i+1).padStart(2,'0')}</span>${safeLogo(t.logo)?`<img src="${safeLogo(t.logo)}" alt="">`:`<div class="badge">${String(i+1).padStart(2,'0')}</div>`}<div><strong>${e(t.nombre)}</strong><small>EQUIPO</small></div></div>`).join('')}</div>`;
}else if(s==='resultados'||s==='general'){
const ranked=teams.map(t=>({...t,kills:s==='resultados'?t.killsMapa:t.kills,puntos:s==='resultados'?t.puntosMapa:t.puntos})).sort((a,b)=>(Number(b.puntos)||0)-(Number(a.puntos)||0));const half=Math.ceil(ranked.length/2);
root.innerHTML=chrome(s==='general'?'CLASIFICACIÓN GENERAL':`RESULTADOS · MAPA ${round}`)+heading(c.evento,s==='general'?'TABLA <em>GENERAL</em>':'RESULTADOS <em>DEL MAPA</em>')+`<div class="score">${[ranked.slice(0,half),ranked.slice(half)].map((col,k)=>`<section><div class="score-head"><span>POS.</span><span>EQUIPO</span><span>ELIMS.</span><span>PTS.</span></div>${col.map((t,i)=>`<div class="score-row" style="height:${Math.min(79,Math.floor(565/half)-9)}px"><span class="pos">${String(k*half+i+1).padStart(2,'0')}</span><strong>${e(t.nombre)}</strong><span class="stat">${t.kills==null?'—':e(t.kills)}</span><span class="stat">${t.puntos==null?'—':e(t.puntos)}</span></div>`).join('')}</section>`).join('')}</div><p class="table-note">${ranked.some(t=>t.puntos==null)?'RESULTADOS PENDIENTES DE CARGAR':'ORDEN POR PUNTOS · RESOLVER EMPATES SEGÚN LAS REGLAS DEL EVENTO'}</p>`;
}else if(s==='partida'){root.innerHTML=mapcard()+`<div class="microbrand">${logo}PUMAS GAMING</div>`;
}else if(s==='casters'){root.innerHTML=chrome('MESA DE ANÁLISIS')+heading(c.evento,'VOCES <em>DE LA PARTIDA</em>')+`<div class="cameras">${c.casters.slice(0,2).map(x=>`<div class="camera"><div class="nameplate">${e(x)}</div></div>`).join('')}</div>`;
// Los huecos de cámara conservan alfa: el fondo se perfora detrás de cada cámara.
root.querySelector('.bg').style.clipPath='polygon(0 0,100% 0,100% 100%,0 100%,0 0,80px 300px,80px 784px,940px 784px,940px 300px,80px 300px,0 0,980px 300px,980px 784px,1840px 784px,1840px 300px,980px 300px,0 0)';
}else if(s==='camara'){root.innerHTML=`<div class="camera" style="left:80px;top:300px"><div class="nameplate">${e(c.casters[0])}</div></div>`;
}else if(s==='mapa'){root.innerHTML=chrome('SIGUIENTE PARTIDA')+(images[map]?`<img class="mapimage" src="assets/${images[map]}.png" alt=""><div></div>`:'')+`<div class="solo-map"><p class="eyebrow">MAPA ${String(round).padStart(2,'0')} / ${c.mapas.length}</p><h1>${e(map)}</h1><div class="status">${e(c.evento)}</div></div>`;
}else if(s==='rotacion'){root.innerHTML=chrome()+heading(c.evento,'ROTACIÓN <em>DE MAPAS</em>')+`<div class="rotation">${c.mapas.map((m,i)=>`<div class="round">${images[m]?`<img src="assets/${images[m]}.png" alt="">`:''}<b>0${i+1} / 0${c.mapas.length}</b><h2>${e(m)}</h2></div>`).join('')}</div>`;
}else if(s==='booyah'){root.innerHTML=chrome('GANADOR DEL MAPA')+`<img class="hero-logo" src="assets/pumas.png" alt=""><div class="winner"><p class="eyebrow">MAPA ${round} · ${e(map)}</p><h1>BOOYAH!</h1><h2>${e(c.ganador)}</h2><p>${e(c.evento)}</p></div>`;
}else if(s==='lowerthird'){root.innerHTML=`<div class="lower"><small>${e(c.evento)}</small><h2>${e(c.casters[0])}</h2></div>`;
}else if(s==='transicion'){root.innerHTML=`<div class="sweep">${logo}</div>`}
window.PUMAS_READY=true;
})();
