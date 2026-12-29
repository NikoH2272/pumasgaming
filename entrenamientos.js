/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Entrenamientos del portal: calendario + listado + estadísticas (Supabase) */
(function(){
  const _SB_URL="https://ejgxcuveubgjbvdlnimr.supabase.co",_SB_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZ3hjdXZldWJnamJ2ZGxuaW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0OTI3NDYsImV4cCI6MjEwOTA2ODc0Nn0.aAYCjQxetfnJpoKMvg9IYtU6dpwIU-CkXCA5mc8Zhgo";
  // Lecturas públicas por la caché compartida de Cloudflare (proyectn.com); si no responde, directo a Supabase.
  const _kitCache=new URL('portal-kit/',document.currentScript?document.currentScript.src:location.href).href;
  let _pgCacheMod;
  const _pgCacheFetch=async(input,init)=>{
    if(!/(^|\.)pumasgaming\.com$/.test(location.hostname)) return fetch(input,init);
    let m; try{ m=await(_pgCacheMod||(_pgCacheMod=import(_kitCache+'cache-client.mjs?v=20261117b'))); }catch(e){ _pgCacheMod=null; return fetch(input,init); }
    return m.fetchPublico(input,init,{supabaseURL:_SB_URL,anonKey:_SB_KEY,origin:'https://proyectn.com'});
  };
  const sb=supabase.createClient(_SB_URL,_SB_KEY,{global:{fetch:_pgCacheFetch}});
  const $=id=>document.getElementById(id);
  const MES=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  const ZONA_HORARIA='America/Bogota';
const diaLocal=iso=>new Date(iso).toLocaleDateString('en-CA',{timeZone:ZONA_HORARIA});
const esc0=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt=d=>new Date(d+"T00:00:00").toLocaleDateString("es",{day:"numeric",month:"short",year:"numeric"});
  let mes=new Date().getMonth(), anio=new Date().getFullYear(), porFecha={}, todas=[], sel=null;

  function pintar(){
    if(!$("trainMain")) return; // el inicio puede llevar solo las cifras, sin calendario
    const first=new Date(anio,mes,1).getDay(), dias=new Date(anio,mes+1,0).getDate();
    let g="<div class='calendar-day empty'></div>".repeat(first);
    for(let d=1;d<=dias;d++){
      const k=`${anio}-${String(mes+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
      g+=`<div class="calendar-day${porFecha[k]?" has-session":""}${k===sel?" selected-day":""}" data-d="${k}">${d}</div>`;
    }
    const lista=sel&&porFecha[sel]?porFecha[sel]:todas.slice(0,3);
    const titulo=sel&&porFecha[sel]?`Entrenamientos del ${fmt(sel)}`:"Últimos entrenamientos";
    $("trainMain").innerHTML=`
      <div class="header-card-title"><i class="fa-solid fa-calendar-days"></i><h3>Calendario de Sesiones</h3></div>
      <div class="calendar-container">
        <div class="calendar-header"><button class="btn-ver" data-nav="-1">&lt;</button><h4>${MES[mes]} ${anio}</h4><button class="btn-ver" data-nav="1">&gt;</button></div>
        <div class="calendar-weekdays"><div>Dom</div><div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div></div>
        <div class="calendar-grid">${g}</div>
      </div>
      <div class="ses-head"><h4>${titulo}</h4>${sel?'<button class="btn-ver" data-all="1">Ver todos</button>':""}</div>
      <div class="ses-list">${lista.length?lista.map(s=>{const D=window.PumasDescargas;return `<div class="ses-row"><div><b>${esc(s.titulo)}</b> ${D?D.fechaHTML(s.fecha):''}<small>${D?'':fmt(diaLocal(s.fecha))}${s.jornada?(D?'':' · ')+esc(s.jornada):""}</small></div><div class="pg-ses-acc"><a class="btn-ver" href="entrenamientos/">Ver</a></div></div>`;}).join(""):"<p>Aún no hay entrenamientos registrados.</p>"}</div>`;
  }
  $("trainMain")?.addEventListener("click",e=>{
    const n=e.target.closest("[data-nav]"), d=e.target.closest("[data-d]"), a=e.target.closest("[data-all]");
    if(n){mes+=+n.dataset.nav; if(mes>11){mes=0;anio++;} if(mes<0){mes=11;anio--;} pintar();}
    else if(d){sel=porFecha[d.dataset.d]?d.dataset.d:null; pintar();}
    else if(a){sel=null; pintar();}
  });


const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function semanaISO(d){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())),n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);const y=t.getUTCFullYear();return y+'-'+Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7);}
function rangoSemana(d){const l=new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()||7)-1)),f=new Date(l.getFullYear(),l.getMonth(),l.getDate()+6),o={day:'numeric',month:'short'};return l.toLocaleDateString('es',o)+' – '+f.toLocaleDateString('es',o);}
async function parsearSesion(s){
  const vacio={teams:{},players:{},salas:0,kills:0};
  const [sr, kr] = await Promise.all([
    sb.from('salas_resultados').select('numero_sala,equipo_nombre,total_score,kill_score,es_booyah').eq('sesion_id', s.id),
    sb.from('top_killers').select('jugador_nombre,kills').eq('sesion_id', s.id)
  ]);
  if(sr.error) throw sr.error;
  if(kr.error) throw kr.error;
  if(sr.data && sr.data.length){
    const out={teams:{},players:{},salas:new Set(sr.data.map(r=>r.numero_sala)).size,kills:0};
    sr.data.forEach(r=>{const e=out.teams[r.equipo_nombre] ||= {p:0,b:0,k:0};e.p+=r.total_score||0;e.b+=r.es_booyah?1:0;e.k+=r.kill_score||0;out.kills+=r.kill_score||0;});
    (kr.data||[]).forEach(r=>{const e=out.players[r.jugador_nombre] ||= {k:0,s:0};e.k+=r.kills||0;e.s++;});
    return out;
  }
  if(!s.archivo_url) return vacio;
  const {data:fl}=await sb.storage.from('entrenamientos_logs').list(s.archivo_url);
  if(!fl) return vacio;
  const ck='pg_ses_v2_'+s.id;
  try{const c=JSON.parse(localStorage.getItem(ck)); if(c&&c.salas===fl.length) return c;}catch(e){}
  const out={teams:{},players:{},salas:fl.length,kills:0};
  await Promise.all(fl.map(async f=>{
    const {data}=await sb.storage.from('entrenamientos_logs').download(s.archivo_url+'/'+f.name); if(!data) return;
    (await data.text()).split('\n').forEach(l=>{
      const t=l.match(/TeamName:\s*(.+?)\s+Rank:\s*(\d+)\s+KillScore:\s*(\d+)\s+RankScore:\s*(\d+)\s+TotalScore:\s*(\d+)/i);
      if(t){const e=out.teams[t[1].trim()]=out.teams[t[1].trim()]||{p:0,b:0}; e.p+=+t[5]; if(+t[2]===1) e.b++;}
      const p=l.match(/NAME:\s*(.+?)\s+ID:\s*\d+.*?KILL:\s*(\d+)/i);
      if(p){const e=out.players[p[1].trim()]=out.players[p[1].trim()]||{k:0,s:0}; e.k+=+p[2]; e.s++; out.kills+=+p[2];}
    });
  }));
  try{localStorage.setItem(ck,JSON.stringify(out));}catch(e){}
  return out;
}
function agregar(lista){
  const eq={},pl={}; let salas=0,kills=0;
  lista.forEach(([s,d])=>{salas+=d.salas;kills+=d.kills;
    for(const n in d.teams){const e=eq[n]=eq[n]||{name:n,pts:0,b:0,ses:0};e.pts+=d.teams[n].p;e.b+=d.teams[n].b;e.ses++;}
    for(const n in d.players){const e=pl[n]=pl[n]||{name:n,k:0,s:0};e.k+=d.players[n].k;e.s+=d.players[n].s;}});
  // Misma fórmula que la página de entrenamientos de Pumas:
  // PR (Puntos Reales) = PG ÷ sesiones, entero · orden PR → booyah → PG
  // KDA = kills ÷ salas jugadas · orden KDA → kills
  const E=Object.values(eq).map(e=>({...e,pr:Math.round(e.pts/e.ses)})).sort((a,b)=>b.pr-a.pr||b.b-a.b||b.pts-a.pts||a.name.localeCompare(b.name));
  const P=Object.values(pl).filter(x=>x.s>=3).map(x=>({...x,kda:x.k/x.s})).sort((a,b)=>b.kda-a.kda||b.k-a.k); // mínimo 3 salas
  return {eq:E,pl:P,salas,kills};
}
async function parsearTodas(sesiones,alAvanzar){
  const res=[];
  for(let i=0;i<sesiones.length;i+=4){
    const ch=sesiones.slice(i,i+4), r=await Promise.all(ch.map(s=>parsearSesion(s).catch(()=>({teams:{},players:{},salas:0,kills:0}))));
    ch.forEach((s,j)=>res.push([s,r[j]])); if(alAvanzar) alAvanzar(res);
  }
  return res;
}
// Siempre la semana ACTUAL (lunes a domingo), aunque todavía no tenga entrenos
function semanaObjetivo(parsed){
  const key=p=>semanaISO(new Date(diaLocal(p[0].fecha)+'T00:00:00'));
  const hoy=new Date(diaLocal(new Date().toISOString())+'T00:00:00');
  const k=semanaISO(hoy), lista=parsed.filter(p=>key(p)===k);
  return {num:k.split('-')[1],lista,actual:true,rango:rangoSemana(hoy)};
}

  const set=(id,v)=>{const el=$(id); if(el) el.textContent=typeof v==='number'?v.toLocaleString('es'):v;};
  // Posición con clase (top1..top3): el color lo pone el estilo de cada página
  function rank(id,arr,val,vacio){const el=$(id); if(el) el.innerHTML=arr.length?arr.map((x,i)=>`<div class="rank-row${i<3?' top'+(i+1):''}"><span><b class="pos">${i+1}</b> ${esc(x.name)}</span><em>${val(x)}</em></div>`).join(''):`<p>${vacio}</p>`;}
  function pintarStats(parsed){const t=agregar(parsed);set('stEntrenos',parsed.length);set('stKills',t.kills);set('stSalas',t.salas);set('stEquipos',t.eq.length);}
  // La portada solo muestra cuatro cifras: se leen las salas de todos los entrenos en bloques de 50,
  // en vez de dos consultas (y sus preflights) por cada entreno.
  async function resumirSesiones(ses){
    const leer=async ids=>{
      const pagina=async(desde,hasta,opciones)=>{
        const r=await sb.from('salas_resultados').select('sesion_id,numero_sala,equipo_nombre,kill_score',opciones)
          .in('sesion_id',ids).order('sesion_id').order('numero_sala').order('equipo_nombre').order('rank').range(desde,hasta);
        if(r.error) throw r.error;
        return r;
      };
      const {data,count}=await pagina(0,999,{count:'exact'});
      // El tamaño real de página lo fija el máximo de filas del servidor
      const paso=data.length, resto=[];
      if(paso) for(let desde=paso;desde<count;desde+=paso) resto.push(pagina(desde,desde+paso-1));
      return data.concat(...(await Promise.all(resto)).map(r=>r.data));
    };
    const bloques=[];
    for(let i=0;i<ses.length;i+=50) bloques.push(leer(ses.slice(i,i+50).map(s=>s.id)));
    const porSesion={};
    (await Promise.all(bloques)).flat().forEach(r=>{
      const d=porSesion[r.sesion_id] ||= {teams:{},players:{},numeros:new Set(),salas:0,kills:0};
      d.teams[r.equipo_nombre]={p:0,b:0};
      d.numeros.add(r.numero_sala); d.salas=d.numeros.size;
      d.kills+=r.kill_score||0;
    });
    // Entrenos antiguos sin filas: sus cifras salen de los archivos guardados
    const antiguos=await parsearTodas(ses.filter(s=>!porSesion[s.id]&&s.archivo_url));
    return Object.entries(porSesion).map(([id,d])=>[{id},d]).concat(antiguos);
  }
  async function estadisticas(ses){
    set('stEntrenos',ses.length);
    if(!$('contenedorTopEquiposPublicos')&&!$('contenedorTopKillersPublicos')){
      try{
        const t=agregar(await resumirSesiones(ses));
        set('stKills',t.kills); set('stSalas',t.salas); set('stEquipos',t.eq.length);
        return;
      }catch(e){console.warn('Resumen rápido no disponible:',e);}
    }
    const parsed=await parsearTodas(ses,pintarStats);
    pintarStats(parsed);
    const sem=semanaObjetivo(parsed), w=agregar(sem.lista), nota=sem.actual?'':' · última con datos';
    const te=$('tituloTopEq'), tk=$('tituloTopKill');
    if(te) te.innerHTML=`Top 10 Equipos · Semana ${sem.num}<span class="wk-range">${sem.rango}${nota} · PR = PG ÷ sesiones</span>`;
    if(tk) tk.innerHTML=`Top 10 Killers · Semana ${sem.num}<span class="wk-range">${sem.rango}${nota} · KDA = kills ÷ salas</span>`;
    rank('contenedorTopEquiposPublicos',w.eq.slice(0,10),x=>`${x.pr} PR <small>${x.pts} PG · ${x.ses} ses.</small>`,'No tenemos resultados de la semana. Puedes consultar en el calendario los entrenos anteriores o más abajo el histórico.');
    rank('contenedorTopKillersPublicos',w.pl.slice(0,10),x=>`${x.kda.toFixed(2)} KDA <small>${x.k} kills</small>`,'No tenemos resultados de la semana. Puedes consultar en el calendario los entrenos anteriores o más abajo el histórico.');
  }

  async function iniciarEntrenamientos(){
    if(!$("trainMain")&&!$("stEntrenos")) return;
    try{
      const {data,error}=await sb.from("entrenamientos_sesiones").select("*").order("fecha",{ascending:false});
      if(error) throw error;
      todas=data||[];
      todas.forEach(s=>{const k=diaLocal(s.fecha); (porFecha[k]=porFecha[k]||[]).push(s);});
      if(todas.length&&!todas.some(s=>diaLocal(s.fecha).startsWith(`${anio}-${String(mes+1).padStart(2,"0")}`))){
        const f=diaLocal(todas[0].fecha); anio=+f.slice(0,4); mes=+f.slice(5,7)-1;
      }
      pintar(); estadisticas(todas);
    }catch(e){console.error(e); if($("trainMain")) $("trainMain").innerHTML="<p>No se pudieron cargar los entrenamientos.</p>";}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',iniciarEntrenamientos,{once:true});
  else iniciarEntrenamientos();
})();
