/* =====================================================================
   PUMAS GAMING · Salas en vivo (sql/58)
   El admin elige la carpeta Replays de su PC y un RoomId: los .bin se leen en
   el navegador (replay-bin.js) y solo se publica un resumen pequeño, que la
   página pública (entrenamientos/salas-en-vivo.html) vuelve a pintar.
   Se indica la hora y cuántas salas se toman: cuando todas terminan, el
   entreno se guarda solo con los MatchResult_*.log que escribe el juego.
   Necesita portal.js, completos.js (armas) y, en el admin, replay-bin.js.
   ===================================================================== */
(function (raiz) {
    const CLAVE = 'salas_vivo_entrenamientos';
    const CADA_PUBLICO = 10000, LATIDO = 30000, SIN_SENAL = 120000, QUIETO = 20000, MIN_ENVIO = 5000, DESFASE = 3;
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const escuadra = pid => Math.floor(pid / 16777216);
    const mmss = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const fechaDe = clave => clave.slice(-19);                       // AAAA-MM-DD-HH-MM-SS
    const horaDe = clave => fechaDe(clave).slice(11, 16).replace('-', ':');
    const masVotado = v => { const o = Object.entries(v).sort((a, b) => b[1] - a[1])[0]; return o ? o[0] : ''; };

    /* ---------------- Quién sigue vivo ---------------- */
    // Escuadra → segundo en que quedó eliminada. En vivo: nadie de la escuadra sigue en la partida
    // (bin.caidos). Al terminar manda el .json (evento 1 = equipo eliminado, con el reloj 3 s por
    // detrás del .bin; evento 5 = booyah).
    function fueraDeSala(s) {
        const pids = new Map(), fuera = new Map(), ev = s.info.Events || [];
        s.bin.jugadores.forEach(j => { if (j.nick) pids.set(escuadra(j.pid), [...(pids.get(escuadra(j.pid)) || []), j.pid]); });
        pids.forEach((l, q) => { if (l.every(p => s.bin.caidos.has(p))) fuera.set(q, Math.max(...l.map(p => s.bin.caidos.get(p)))); });
        ev.forEach(e => { if (e.Event === 1) fuera.set(escuadra(e.PlayerID), e.Time + DESFASE); });
        const booyah = ev.find(e => e.Event === 5);
        if (booyah) pids.forEach((l, q) => {
            if (q === escuadra(booyah.PlayerID)) fuera.delete(q); else if (!fuera.has(q)) fuera.set(q, s.bin.duracion);
        });
        return fuera;
    }

    /* ---------------- MatchResult_*.log (resultado oficial de cada sala) ---------------- */
    function leerLog(texto) {
        const equipos = [];
        String(texto || '').split('\n').forEach(linea => {
            const e = linea.match(/TeamName:\s*(.+?)\s+Rank:\s*(\d+)\s+KillScore:\s*(\d+)\s+RankScore:\s*(\d+)\s+TotalScore:\s*(\d+)/i);
            if (e) { equipos.push({ nombre: e[1].trim(), rank: +e[2], kills: +e[3], puntosPos: +e[4], total: +e[5], jugadores: [] }); return; }
            const j = linea.match(/NAME:\s*(.+?)\s+ID:\s*(\d+).*?KILL:\s*(\d+)/i);
            if (j && equipos.length) equipos[equipos.length - 1].jugadores.push({ nombre: j[1].trim(), cuenta: j[2], kills: +j[3] });
        });
        return equipos;
    }
    // textos en el orden de las salas → lo que espera pumas_guardar_entreno (igual que la carga a mano)
    function filasDeLogs(textos) {
        const salas = [], killers = [];
        textos.forEach((t, i) => leerLog(t).forEach(e => {
            salas.push({ numero_sala: i + 1, equipo_nombre: e.nombre, rank: e.rank, kill_score: e.kills, rank_score: e.puntosPos, total_score: e.total, es_booyah: e.rank === 1 });
            e.jugadores.forEach(j => killers.push({ jugador_nombre: j.nombre, equipo_nombre: e.nombre, kills: j.kills }));
        }));
        return { salas, killers };
    }

    // textos de MatchResult del más viejo al más nuevo → ID de cuenta → último equipo con el que jugó
    function historialDe(textos) {
        const m = new Map();
        textos.forEach(t => leerLog(t).forEach(e => e.jugadores.forEach(j => m.set(j.cuenta, e.nombre))));
        return m;
    }

    /* ---------------- Resumen del bloque ---------------- */
    // salas: [{ clave, info (.json), bin (PumasBin.leer), log (texto, si ya terminó), vivo }] en orden
    // armaDe(id) → nombre · total: cuántas salas se van a tomar · historial: ver historialDe
    function resumen(roomId, salas, armaDe, total, historial) {
        // Escuadra → equipo según el resultado de la sala: el .json y, por encima, el .log (por ID de cuenta)
        const oficialesDe = s => {
            const m = new Map((s.info.Events || []).filter(e => e.Event === 1).map(e => [escuadra(e.PlayerID), e.SParam]));
            leerLog(s.log).forEach(e => e.jugadores.forEach(j => { const pid = s.bin.cuentas.get(j.cuenta); if (pid) m.set(escuadra(pid), e.nombre); }));
            return m;
        };
        const porNick = new Map();      // nick → equipo, aprendido de las salas ya terminadas
        salas.forEach(s => {
            const nombres = oficialesDe(s);
            s.bin.jugadores.forEach(j => { const n = nombres.get(escuadra(j.pid)); if (n && j.nick) porNick.set(j.nick, n); });
        });
        const equipos = new Map(), jugadores = new Map();
        let actual = null;
        salas.forEach((s, i) => {
            const oficiales = oficialesDe(s), votos = new Map();
            s.bin.jugadores.forEach(j => {
                const n = porNick.get(j.nick); if (!n) return;
                const v = votos.get(escuadra(j.pid)) || {}; v[n] = (v[n] || 0) + 1; votos.set(escuadra(j.pid), v);
            });
            // Equipo con el que jugaron antes: hacen falta al menos 2 de la escuadra
            const antes = new Map();
            s.bin.jugadores.forEach(j => {
                const n = historial && historial.get(j.account_id); if (!n) return;
                const v = antes.get(escuadra(j.pid)) || {}; v[n] = (v[n] || 0) + 1; antes.set(escuadra(j.pid), v);
            });
            const delHistorial = q => { const v = antes.get(q) || {}, n = masVotado(v); return v[n] >= 2 ? n : ''; };
            // Un nombre por escuadra: resultado de la sala, bloque, salas anteriores y clan, sin repetir
            const escuadrasSala = [...new Set([...s.bin.jugadores.keys()].map(escuadra))].sort((a, b) => a - b);
            const nombres = new Map(oficiales), usados = new Set(oficiales.values());
            [q => masVotado(votos.get(q) || {}), delHistorial, q => s.bin.equipos.get(q)].forEach(fuente => escuadrasSala.forEach(q => {
                const n = !nombres.has(q) && fuente(q);
                if (n && !usados.has(n)) { nombres.set(q, n); usados.add(n); }
            }));
            const equipoDe = pid => nombres.get(escuadra(pid)) || 'Equipo ' + escuadra(pid);
            const nick = pid => (s.bin.jugadores.get(pid) || {}).nick || '';
            const kills = new Map();     // equipo → kills de esta sala
            const equipo = pid => { const n = equipoDe(pid); if (!kills.has(n)) kills.set(n, 0); return n; };
            const jugador = pid => {
                const nombre = nick(pid);
                let j = jugadores.get(nombre);
                if (!j) { j = { nombre, equipo: '', k: 0, d: 0, armas: {} }; jugadores.set(nombre, j); }
                j.equipo = equipoDe(pid);
                return j;
            };
            s.bin.jugadores.forEach(j => { if (j.nick) { equipo(j.pid); jugador(j.pid); } });
            let bajas = 0;
            s.bin.sucesos.forEach(x => {
                if (x.tipo === 'baja') bajas++;
                if (x.autor === x.victima || !nick(x.autor)) return;
                const j = jugador(x.autor);
                if (x.tipo === 'derribo') { j.d++; return; }
                j.k++;
                const arma = x.arma === undefined ? '' : armaDe(x.arma);
                if (arma) j.armas[arma] = (j.armas[arma] || 0) + 1;
                const n = equipo(x.autor); kills.set(n, kills.get(n) + 1);
            });
            leerLog(s.log).forEach(e => kills.set(e.nombre, e.kills));   // sala terminada: kills oficiales
            kills.forEach((k, n) => {
                const e = equipos.get(n) || { nombre: n, total: 0, por: salas.map(() => null) };
                e.por[i] = k; e.total += k; equipos.set(n, e);
            });
            if (i === salas.length - 1) {
                const fuera = fueraDeSala(s), estado = new Map();   // equipo → { vivos, de, cayo }
                const escuadras = new Map();
                s.bin.jugadores.forEach(j => { if (j.nick) escuadras.set(escuadra(j.pid), [...(escuadras.get(escuadra(j.pid)) || []), j.pid]); });
                escuadras.forEach((pids, q) => {
                    const vivos = fuera.has(q) ? 0 : Math.max(1, pids.filter(p => !s.bin.caidos.has(p)).length);
                    estado.set(equipoDe(pids[0]), { vivos, de: pids.length, cayo: fuera.get(q) || 0 });
                });
                actual = { s, nick, bajas, estado };
            }
        });
        // En la sala actual: vivos de cada equipo. Sin nadie vivo = eliminado (null = no juega esta sala)
        equipos.forEach(e => {
            const x = actual.estado.get(e.nombre);
            e.vivos = x ? x.vivos : null; e.de = x ? x.de : 0; e.cayo = x && !x.vivos ? Math.round(x.cayo) : null;
        });
        const feed = actual.s.bin.sucesos.slice(-30).reverse().map(x => ({
            t: Math.round(x.t), tipo: x.tipo, victima: actual.nick(x.victima) || '¿?',
            autor: x.autor === x.victima || x.autor < 16777216 ? '' : actual.nick(x.autor) || '¿?',
            arma: x.arma === undefined ? '' : armaDe(x.arma)
        }));
        const estados = [...actual.estado.values()];
        return {
            activo: true, total: total || 0, roomId: String(roomId),
            terminado: !!total && salas.length >= total && salas.every(s => s.log), nombre: actual.s.info.RoomName || String(roomId),
            vivo: !!actual.s.vivo, reloj: actual.s.bin.duracion, bajasSala: actual.bajas,
            equiposVivos: estados.filter(e => e.vivos).length, equiposSala: estados.length,
            salas: salas.map(s => ({ hora: horaDe(s.clave), vivo: !!s.vivo })),
            bajas: [...equipos.values()].reduce((a, e) => a + e.total, 0),
            equipos: [...equipos.values()].sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre)),
            jugadores: [...jugadores.values()].filter(j => j.k || j.d).sort((a, b) => b.k - a.k || b.d - a.d).slice(0, 20)
                .map(j => ({ nombre: j.nombre, equipo: j.equipo, k: j.k, d: j.d, arma: masVotado(j.armas) })),
            feed
        };
    }

    /* ---------------- Pintado (público y vista previa del admin) ---------------- */
    const CSS = `
.sv{--sv-oro:var(--oro,#DCCC9C);--sv-linea:var(--linea,#363636);--sv-caja:var(--s1,#1D1D1D);--sv-gris:var(--gris-c,#959595);--sv-disp:var(--f-disp,'Barlow Condensed','Arial Narrow',sans-serif);color:#F2F2F2;text-align:left}
.sv-cab{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin-bottom:14px}
.sv-chip{padding:5px 10px;background:var(--sv-oro);color:#141414;font:700 12px/1 sans-serif;letter-spacing:.14em;text-transform:uppercase}
.sv-chip.no{background:transparent;border:1px solid var(--sv-linea);color:var(--sv-gris)}
.sv-cab h2{margin:0;font:italic 800 clamp(28px,4vw,42px)/1 var(--sv-disp);text-transform:uppercase;color:#F2F2F2}
.sv-cab small{color:var(--sv-gris)}
.sv-cifras{display:flex;flex-wrap:wrap;gap:1px;margin-bottom:22px;background:var(--sv-linea);border:1px solid var(--sv-linea)}
.sv-cifras div{flex:1 1 140px;padding:14px 18px;background:var(--sv-caja)}
.sv-cifras b{display:block;font:700 34px/1 var(--sv-disp);color:var(--sv-oro);font-variant-numeric:tabular-nums}
.sv-cifras small{color:var(--sv-gris);font-size:11px;letter-spacing:.12em;text-transform:uppercase}
.sv-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));gap:22px}
.sv section.sv-caja{margin:0;padding:0;max-width:none;width:auto}
.sv-caja{min-width:0;border:1px solid var(--sv-linea);background:var(--sv-caja)}
.sv-caja.ancha{grid-column:1/-1}
.sv-caja h3{margin:0;padding:14px 16px;border-bottom:1px solid var(--sv-linea);font:italic 800 24px/1 var(--sv-disp);text-transform:uppercase;color:#F2F2F2}
.sv-rollo{max-height:460px;overflow:auto}
.sv-caja.ancha .sv-rollo{max-height:680px}
.sv table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
.sv th{position:sticky;top:0;padding:9px 12px;background:var(--sv-caja);color:#c9c4b8;font-size:11px;letter-spacing:.1em;text-transform:uppercase;text-align:left;white-space:nowrap}
.sv td{padding:9px 12px;border-top:1px solid #2a2a2a}
.sv .n{text-align:right}
.sv .tot{color:var(--sv-oro);font-weight:700}
.sv .viva{background:rgba(220,204,156,.08)}
.sv .sub{display:block;color:var(--sv-gris);font-size:12px}
.sv-estado{white-space:nowrap;font-size:12px}
.sv-estado i{display:inline-block;width:7px;height:14px;margin-right:3px;background:var(--sv-oro);transform:skewX(-16deg);vertical-align:middle}
.sv-estado i.x{background:#3d3d3d}
.sv-fuera{padding:3px 7px;border:1px solid rgba(255,138,141,.5);color:#ff8a8d;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
.sv tr.fuera td:nth-child(-n+2){color:var(--sv-gris)}
.sv tr.fuera .sv-nombre{text-decoration:line-through;text-decoration-color:rgba(255,138,141,.6)}
.sv-arma{display:inline-flex;align-items:center;gap:6px;color:#c9c4b8;font-size:12px;white-space:nowrap}
.sv-arma img{width:46px;height:24px;object-fit:contain;filter:brightness(2.1)}
.sv-tipo{color:var(--sv-gris);font-size:11px;letter-spacing:.1em;text-transform:uppercase}
.sv-tipo.baja{color:#ff8a8d}
.sv-vacio{padding:34px 16px;border:1px dashed var(--sv-linea);color:var(--sv-gris);text-align:center}
@media (max-width:600px){.sv .por{display:none}.sv td,.sv th{padding:8px 6px}.sv-arma img{width:32px}.sv-estado i{width:5px}}`;
    function estilos() {
        if (document.getElementById('pgSalasVivoCss')) return;
        const st = document.createElement('style'); st.id = 'pgSalasVivoCss'; st.textContent = CSS; document.head.appendChild(st);
    }
    const armaHTML = nombre => {
        if (!nombre) return '<span class="sv-arma">—</span>';
        const f = raiz.PumasCompletos ? raiz.PumasCompletos.fotoArma(nombre) : '';
        return `<span class="sv-arma">${f ? `<img src="${esc(f)}" alt="" onerror="this.remove()">` : ''}${esc(nombre)}</span>`;
    };
    const estadoHTML = e => {
        if (e.vivos === null) return '<span class="sv-estado">–</span>';
        if (!e.vivos) return `<span class="sv-estado"><span class="sv-fuera">Eliminado</span> ${mmss(e.cayo)}</span>`;
        return `<span class="sv-estado" aria-label="${e.vivos} de ${e.de} vivos">${Array.from({ length: e.de }, (_, i) => `<i class="${i < e.vivos ? '' : 'x'}"></i>`).join('')} ${e.vivos} vivo${e.vivos === 1 ? '' : 's'}</span>`;
    };
    function pintar(cont, d, sinSenal) {
        estilos();
        if (!d || !d.activo) { cont.innerHTML = '<div class="sv"><div class="sv-vacio">No hay ninguna sala en vivo ahora mismo. Vuelve cuando empiece el siguiente bloque.</div></div>'; return; }
        const vivo = d.vivo && !sinSenal, n = d.salas.length;
        const cifra = (v, t) => `<div><b>${esc(v)}</b><small>${t}</small></div>`;
        const clase = i => (vivo && d.salas[i].vivo ? ' viva' : '');
        const scroll = [...cont.querySelectorAll('.sv-rollo')].map(e => e.scrollTop);
        cont.innerHTML = `<div class="sv">
<div class="sv-cab"><span class="sv-chip${vivo ? '' : ' no'}">${d.terminado ? 'Bloque terminado' : vivo ? '● En vivo' : sinSenal ? 'Sin señal' : 'Entre salas'}</span><h2>${esc(d.nombre)}</h2><small>RoomId ${esc(d.roomId)}</small></div>
<div class="sv-cifras">${cifra(d.total ? n + ' / ' + d.total : n, 'Salas del bloque')}${cifra(d.bajas, 'Kills del bloque')}${cifra(d.equiposVivos + ' / ' + d.equiposSala, 'Equipos vivos · sala ' + n)}${cifra(d.bajasSala, 'Bajas · sala ' + n)}${cifra(mmss(d.reloj), 'Tiempo grabado')}</div>
<div class="sv-grid">
<section class="sv-caja ancha"><h3>Equipos · kills y estado</h3><div class="sv-rollo"><table><thead><tr><th>#</th><th>Equipo</th><th>Sala ${n}</th>${d.salas.map((s, i) => `<th class="n por${clase(i)}" title="${esc(s.hora)}">S${i + 1}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${
    d.equipos.map((e, i) => `<tr class="${e.vivos === 0 ? 'fuera' : ''}"><td>${i + 1}</td><td><span class="sv-nombre">${esc(e.nombre)}</span></td><td>${estadoHTML(e)}</td>${e.por.map((k, s) => `<td class="n por${clase(s)}">${k ?? '–'}</td>`).join('')}<td class="n tot">${e.total}</td></tr>`).join('')}</tbody></table></div></section>
<section class="sv-caja"><h3>Kill feed · sala ${n}</h3><div class="sv-rollo"><table><tbody>${
    d.feed.map(x => `<tr><td class="n">${mmss(x.t)}</td><td>${esc(x.autor || 'Zona / caída')}<span class="sub">→ ${esc(x.victima)}</span></td><td>${armaHTML(x.arma)}</td><td class="sv-tipo ${x.tipo === 'baja' ? 'baja' : ''}">${x.tipo === 'baja' ? 'Baja' : 'Derribo'}</td></tr>`).join('') || '<tr><td>Todavía no hay bajas en esta sala.</td></tr>'}</tbody></table></div></section>
<section class="sv-caja"><h3>Jugadores del bloque</h3><div class="sv-rollo"><table><thead><tr><th>Jugador</th><th class="n">Kills</th><th class="n">Derribos</th><th>Arma con más kills</th></tr></thead><tbody>${
    d.jugadores.map(j => `<tr><td>${esc(j.nombre)}<span class="sub">${esc(j.equipo)}</span></td><td class="n tot">${j.k}</td><td class="n">${j.d}</td><td>${armaHTML(j.arma)}</td></tr>`).join('')}</tbody></table></div></section>
</div></div>`;
        cont.querySelectorAll('.sv-rollo').forEach((e, i) => { e.scrollTop = scroll[i] || 0; });
    }

    /* ---------------- Página pública ---------------- */
    // Primero se pregunta solo la fecha; el resumen se baja cuando cambió (ahorra datos).
    function montarPublico(contId) {
        const cont = document.getElementById(contId), P = raiz.PumasPortal;
        let marca = null, datos = null;
        const fila = campos => P.db().from('sitio_config').select(campos).eq('clave', CLAVE).maybeSingle();
        const repintar = () => pintar(cont, datos, !!marca && Date.now() - new Date(marca).getTime() > SIN_SENAL);
        async function ciclo() {
            if (!document.hidden) {
                try {
                    const a = await fila('actualizado'); if (a.error) throw a.error;
                    const nueva = a.data ? a.data.actualizado : '';
                    if (nueva !== marca) {
                        const b = nueva ? await fila('valor') : { data: null }; if (b.error) throw b.error;
                        datos = b.data ? b.data.valor : null; marca = nueva;
                    }
                    repintar();
                } catch (e) { if (!datos) cont.innerHTML = '<p style="text-align:center;padding:20px">No se pudo cargar. Reintentando…</p>'; }
            }
            setTimeout(ciclo, CADA_PUBLICO);
        }
        ciclo();
    }

    /* ---------------- Admin ---------------- */
    const LS = 'pg_salas_vivo', LS_GUARDADOS = 'pg_salas_vivo_guardados';
    const MARGEN_HORA = 20 * 60000, REPOSO_LOG = 5000, REINTENTO = 60000, TITULO = 'ENTRENOS PUMAS GG';
    const lsLeer = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
    const lsPoner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: solo esta vez */ } };
    const partidaDe = nombre => ((/_(\d{15,})_/.exec(nombre) || [])[1]) || '';
    // "ReplayInfo_…_2026-12-02-11-03-53" → milisegundos (hora local del PC)
    const instante = clave => { const p = fechaDe(clave).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], p[3], p[4], p[5]).getTime(); };
    // Las salas del bloque: las del RoomId desde la hora indicada (con margen), hasta completar la cantidad
    const salasDelBloque = (claves, cfg) => claves.filter(c => instante(c) >= new Date(cfg.hora).getTime() - MARGEN_HORA).slice(0, cfg.total);

    // Estilos propios: el formulario mide igual en cualquier página donde se monte
    const CSS_ADMIN = `
.sva{text-align:left;color:#F2F2F2}
.sva *{box-sizing:border-box}
.sva-ayuda{max-width:68ch;margin:0 0 20px;color:#c9c4b8;font-size:14px;line-height:1.6}
.sva-campos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:end}
.sva-campos label{display:grid;gap:6px;min-width:0;color:#DCCC9C;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.sva-campos input,.sva-campos select{width:100%;height:44px;margin:0;padding:0 12px;background:#0a0b10;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:4px;font:400 15px sans-serif;color-scheme:dark}
.sva-room{grid-column:2/-1}
.sva-carpeta .sva-btn{width:100%}
.sva-btn{min-height:44px;margin:0;padding:0 20px;background:transparent;color:#DCCC9C;border:1px solid rgba(220,204,156,.55);border-radius:4px;font:700 12px sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}
.sva-btn.principal{background:#DCCC9C;border-color:#DCCC9C;color:#141414}
.sva-btn:disabled{opacity:.4;cursor:not-allowed}
.sva-btn:focus-visible,.sva-enlace:focus-visible{outline:2px solid #DCCC9C;outline-offset:3px}
.sva-acciones{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:20px;padding-top:20px;border-top:1px solid rgba(255,255,255,.1)}
.sva-enlace{display:inline-flex;align-items:center;min-height:44px;margin-left:auto;color:#DCCC9C;font-size:14px}
.sva [data-sv=estado]{margin:14px 0 4px}
.sva [data-sv=guardado]{margin:0 0 18px}
@media (max-width:700px){.sva-campos{grid-template-columns:1fr 1fr}.sva-carpeta,.sva-room,.sva-campos label:nth-of-type(2){grid-column:1/-1}.sva-acciones .sva-btn{flex:1 1 100%}.sva-enlace{margin:0 auto}}`;

    let montado = false;
    function montarAdmin(contId) {
        if (montado) return;
        const cont = document.getElementById(contId), P = raiz.PumasPortal;
        if (!cont) return;
        montado = true;
        if (!document.getElementById('pgSalasVivoAdmCss')) {
            const st = document.createElement('style'); st.id = 'pgSalasVivoAdmCss'; st.textContent = CSS_ADMIN; document.head.appendChild(st);
        }
        cont.innerHTML = `<div class="sva">
<p class="sva-ayuda">Elige la carpeta <code>Free Fire_64_Data</code> (la que tiene los <code>MatchResult</code> y adentro <code>Replays</code>). Indica la hora y cuántas salas se toman: al terminar la última, el entreno se guarda solo. Deja esta pestaña abierta.</p>
<div class="sva-campos">
<div class="sva-carpeta"><button type="button" class="sva-btn" data-sv="carpeta">Elegir carpeta</button></div>
<label class="sva-room">RoomId a presentar<select data-sv="room" disabled><option value="">Primero elige la carpeta</option></select></label>
<label>Fecha y hora del entreno<input type="datetime-local" data-sv="hora"></label>
<label>Salas que se toman<input type="number" data-sv="total" min="1" max="12" value="5" inputmode="numeric"></label>
<label>Tipo de partida<select data-sv="tipo"><option>NORMAL</option><option>TRANSMITIDO</option><option>AGUANTE</option></select></label>
</div>
<div class="sva-acciones"><button type="button" class="sva-btn principal" data-sv="emitir" disabled>Transmitir y guardar al terminar</button><button type="button" class="sva-btn" data-sv="parar">Detener y quitar de la página</button><a class="sva-enlace" href="salas-en-vivo.html" target="_blank">Ver página pública ↗</a></div>
<p data-sv="estado" role="status" aria-live="polite"></p><p data-sv="guardado" role="status" aria-live="polite"></p><div data-sv="vista"></div>
</div>`;
        const $ = n => cont.querySelector(`[data-sv="${n}"]`);
        const escribir = (n, t, color) => { $(n).textContent = t; $(n).style.color = color || ''; };
        const decir = (t, color) => escribir('estado', t, color);
        const jsons = new Map(), bins = new Map(), logs = new Map();   // clave → { mod, info, texto } · bin · partida → { nombre, texto, mod }
        let carpeta = null, emision = null, enviado = '', enviadoEn = 0, turno = null, completo = false, reintentarEn = 0;
        const previa = lsLeer(LS);
        ['hora', 'total', 'tipo'].forEach(n => { if (previa[n]) $(n).value = previa[n]; });
        const campos = () => ({ room: $('room').value, hora: $('hora').value, total: Math.floor(+$('total').value) || 0, tipo: $('tipo').value });
        const bloquear = on => ['carpeta', 'room', 'hora', 'total', 'tipo', 'emitir'].forEach(n => { $(n).disabled = on; });

        async function publicar(valor) {
            const s = P.sesion();
            if (!s) throw new Error('Tu sesión expiró. Inicia sesión de nuevo.');
            const { error } = await P.db().rpc('pumas_salas_vivo_guardar', { p_token: s.token, p_valor: valor });
            if (error) throw new Error(P.faltaSql(error) ? 'Falta correr sql/58_salas_en_vivo.sql en Supabase.' : error.message);
        }

        async function leerCarpeta() {
            const archivos = { json: new Map(), bin: new Map(), log: new Map() };
            let replays = carpeta;
            for await (const [nombre, h] of carpeta.entries()) {
                if (h.kind === 'directory' && nombre === 'Replays') replays = h;
                else if (h.kind === 'file' && /^MatchResult_.+\.log$/i.test(nombre)) archivos.log.set(partidaDe(nombre), [nombre, h]);
            }
            for await (const [nombre, h] of replays.entries()) {
                const m = /^(ReplayInfo_.+)\.(json|bin)$/i.exec(nombre);
                if (h.kind === 'file' && m) archivos[m[2].toLowerCase()].set(m[1], h);
            }
            for (const [clave, h] of archivos.json) {
                try {
                    const f = await h.getFile();
                    if (jsons.get(clave)?.mod === f.lastModified) continue;
                    const texto = (await f.text()).replace(/^﻿/, '');
                    jsons.set(clave, { mod: f.lastModified, texto, info: JSON.parse(texto) });
                } catch (e) { /* a medio escribir: se reintenta */ }
            }
            for (const [partida, [nombre, h]] of archivos.log) {
                const f = await h.getFile();
                if (logs.get(partida)?.mod !== f.lastModified) logs.set(partida, { nombre, mod: f.lastModified, texto: await f.text() });
            }
            return archivos.bin;
        }
        const claves = binarios => [...binarios.keys()].filter(c => jsons.has(c)).sort((a, b) => fechaDe(a).localeCompare(fechaDe(b)));
        const roomDe = clave => String(jsons.get(clave).info.RoomId);

        function pintarRooms(lista) {
            const rooms = new Map();
            lista.forEach(c => { const r = roomDe(c); rooms.set(r, [...(rooms.get(r) || []), c]); });
            const sel = $('room'), antes = sel.value;
            const html = '<option value="">— Selecciona un RoomId —</option>' + [...rooms].reverse().map(([r, cs]) => {
                const f = fechaDe(cs[cs.length - 1]);
                return `<option value="${esc(r)}">${esc(jsons.get(cs[0]).info.RoomName || r)} · RoomId ${esc(r)} · ${f.slice(8, 10)}-${f.slice(5, 7)} ${esc(horaDe(cs[cs.length - 1]))} · ${cs.length} sala(s)</option>`;
            }).join('');
            if (sel.dataset.html !== html) { sel.innerHTML = html; sel.dataset.html = html; sel.value = antes; }
            sel.disabled = !!emision;
        }

        async function leerSala(clave, handle, esUltima) {
            const f = await handle.getFile();
            let a = bins.get(clave);
            if (!a || a.tam !== f.size || a.mod !== f.lastModified) {
                a = { tam: f.size, mod: f.lastModified, cambio: a ? Date.now() : f.lastModified, bin: raiz.PumasBin.leer(await f.arrayBuffer()) };
                bins.set(clave, a);
            }
            const j = jsons.get(clave), info = j.info, terminada = !!(info.Events && info.Events.length);
            const log = logs.get(partidaDe(clave));
            const listo = log && Date.now() - log.mod > REPOSO_LOG && leerLog(log.texto).length ? log : null;
            return { clave, info, texto: j.texto, bin: a.bin, terminada, log: terminada && listo ? listo.texto : '', logNombre: listo ? listo.nombre : '',
                vivo: esUltima && !terminada && Date.now() - a.cambio < QUIETO };
        }

        /* Guardado automático: lo mismo que "Cargar con estadísticas", sin elegir archivos.
           Son dos pasos (entreno y estadísticas). Si falla el segundo, el bloque queda anotado como
           pendiente y solo se repiten las estadísticas, sobre el mismo entreno.
           Devuelve true cuando en esta transmisión ya no hay que volver a intentarlo. */
        async function guardar(salas, cfg) {
            const guardados = lsLeer(LS_GUARDADOS), ids = salas.map(s => partidaDe(s.clave)), bloque = ids.join();
            let previo = ids.map(i => guardados[i]).find(Boolean);
            if (previo && !((previo.pendiente || previo.intento) && previo.bloque === bloque)) { escribir('guardado', '✔ Este bloque ya está guardado en Entrenos.', '#6ee7a8'); return true; }
            if (Date.now() < reintentarEn) return false;
            const marcar = valor => { ids.forEach(i => { guardados[i] = valor; }); lsPoner(LS_GUARDADOS, guardados); };
            if (!previo || previo.intento) {
                // intento: se envió y no llegó respuesta. Se repite con la misma hora. Si la base dice que ya está,
                // solo se da por el nuestro cuando tiene exactamente los mismos resultados (la fecha sola no basta).
                const intento = previo || { intento: true, bloque, hora: cfg.hora, tipo: cfg.tipo }, fechaEnvio = new Date(intento.hora);
                const moderador = (document.getElementById('inputModerador') || {}).value || (P.sesion() || {}).nombre || '';
                const quitar = () => { ids.forEach(i => { delete guardados[i]; }); lsPoner(LS_GUARDADOS, guardados); };
                try {
                    escribir('guardado', 'Guardando el entreno…');
                    const filas = filasDeLogs(salas.map(s => s.log));
                    marcar(intento);
                    let sesion;
                    try {
                        sesion = (await P.entrenos.guardarPumas({ titulo: TITULO, jornada: intento.tipo, fecha: fechaEnvio, moderador, salas: filas.salas, killers: filas.killers })).id;
                    } catch (e) {
                        if (!/ya está guardado/i.test(e.message)) {
                            if (!/fetch|network|load failed|timeout|abort/i.test(e.message)) quitar();   // la base lo rechazó: no entró
                            throw e;
                        }
                        if (!previo) { marcar(true); escribir('guardado', '✔ Ese entreno (misma fecha y hora) ya estaba guardado.', '#6ee7a8'); return true; }
                        const mio = (await P.entrenos.listar('entrenamientos')).find(x => x.titulo === TITULO && new Date(x.fecha).getTime() === fechaEnvio.getTime());
                        if (!mio) throw new Error('el entreno ya está en la base pero no se encontró su número');
                        const { data, error } = await P.db().from('salas_resultados').select('numero_sala,equipo_nombre,rank,total_score').eq('sesion_id', mio.id);
                        if (error) throw new Error(error.message);
                        const huella = l => l.map(r => [r.numero_sala, String(r.equipo_nombre).trim().slice(0, 60), r.rank, r.total_score].join('|')).sort().join(';');
                        if (huella(data || []) !== huella(filas.salas)) {
                            marcar(true);
                            escribir('guardado', 'Ya hay otro entreno con esa fecha y hora y resultados distintos: no se toca. Revísalo en el panel.', '#FFD54A');
                            return true;
                        }
                        sesion = mio.id;
                    }
                    previo = { pendiente: true, bloque, sesion, hora: intento.hora, tipo: intento.tipo };
                    marcar(sesion ? previo : true);
                    if (!sesion) { escribir('guardado', 'Entreno guardado, pero sin número: revisa las estadísticas a mano.', '#FFD54A'); return true; }
                } catch (e) {
                    reintentarEn = Date.now() + REINTENTO;
                    escribir('guardado', 'No se pudo guardar: ' + e.message + ' (reintenta en 1 minuto)', '#ff8a8d');
                    return false;
                }
            }
            const fecha = new Date(previo.hora), hecho = `✔ Entreno guardado: ${salas.length} salas, ${fecha.toLocaleString()}.`;
            try {
                const C = raiz.PumasCompletos;
                if (C.olvidarConfig) C.olvidarConfig();   // si la consulta falló antes, no se queda con esa respuesta
                if (!(await C.habilitado('entrenamientos'))) {
                    escribir('guardado', hecho + ' Sin estadísticas avanzadas (no están habilitadas o no se pudo comprobar): quedan pendientes y se intentan al volver a transmitir.', '#FFD54A');
                    return true;
                }
                const res = C.emparejar(salas.map(s => s.logNombre), [], {}, salas.map(s => ({ nombre: s.clave + '.json', texto: s.texto })), salas.map(s => s.log));
                res.salas.forEach(x => { const s = salas.find(y => partidaDe(y.clave) === C.idDeArchivo(x.archivo)); if (s) C.aplicarBin(x, s.bin); });
                // Nunca reemplaza: la base comprueba y escribe en la misma transacción (sql/59). Sin esa función
                // no se escribe nada y las estadísticas quedan pendientes.
                const { data: r, error } = await P.db().rpc('pumas_stats_completar', { p_token: (P.sesion() || {}).token, p_sesion: String(previo.sesion),
                    p_filas: C.filasBD(res.salas, { fecha: fecha.toISOString(), titulo: 'ENTRENO PUMAS · ' + previo.tipo }) });
                if (error) throw new Error(P.faltaSql(error) ? 'falta correr sql/59_salas_vivo_estadisticas.sql en Supabase' : error.message);
                marcar(previo.sesion);
                escribir('guardado', hecho + (r.previas ? ' Ese entreno ya tenía estadísticas: no se tocan.' : ` Estadísticas: ${r.filas} jugadores.`), '#6ee7a8');
                return true;
            } catch (e) {
                reintentarEn = Date.now() + REINTENTO;
                escribir('guardado', hecho + ' Faltan las estadísticas avanzadas: ' + e.message + ' (reintenta en 1 minuto)', '#FFD54A');
                return false;
            }
        }

        let ultimoGuardado = '';   // el aviso de guardado no se pisa en cada vuelta
        async function actualizar() {
            const binarios = await leerCarpeta(), lista = claves(binarios);
            if (!lista.length) { decir('Esa carpeta todavía no tiene salas (.json y .bin).', '#ff8a8d'); return; }
            pintarRooms(lista);
            const cfg = emision || campos(), falta = !cfg.room || !cfg.hora || cfg.total < 1;
            completo = false;
            $('emitir').disabled = !!emision || falta;
            if (falta) { $('vista').innerHTML = ''; decir('Selecciona el RoomId, la hora y cuántas salas.'); return; }
            // Una sala sin resultado a la que ya le siguió otra del mismo RoomId se abandonó: no cuenta
            const delRoom = lista.filter(c => roomDe(c) === cfg.room);
            const claveSalas = salasDelBloque(delRoom.filter((c, i) => i === delRoom.length - 1 || (jsons.get(c).info.Events || []).length), cfg);
            if (!claveSalas.length) { $('vista').innerHTML = ''; decir('Todavía no hay salas de ese RoomId desde esa hora.' + (emision ? ' Esperando la primera…' : ''), '#FFD54A'); return; }
            const salas = [];
            for (const c of claveSalas) salas.push(await leerSala(c, binarios.get(c), c === lista[lista.length - 1]));
            const historial = historialDe([...logs.values()].sort((a, b) => fechaDe(a.nombre.replace(/\.log$/i, '')).localeCompare(fechaDe(b.nombre.replace(/\.log$/i, '')))).map(l => l.texto));
            const d = resumen(cfg.room, salas, raiz.PumasCompletos.nombreArma, cfg.total, historial);
            pintar($('vista'), d);
            completo = d.terminado;
            const avance = `${salas.filter(s => s.log).length} de ${cfg.total} salas con resultado`;
            // Sala terminada sin su resultado y ningún .log a la vista: se eligió solo la carpeta Replays
            const sinLog = !logs.size && salas.some(s => s.terminada);
            if (sinLog) escribir('guardado', 'No veo los MatchResult: elige la carpeta Free Fire_64_Data (no solo Replays) o no se podrá guardar.', '#ff8a8d');
            if (!emision) { decir(`Vista previa (${avance}). Todavía no se está transmitiendo.`); return; }
            if (d.terminado) {
                const firma = claveSalas.join();
                if (ultimoGuardado !== firma && await guardar(salas, emision)) ultimoGuardado = firma;
            } else if (!sinLog) escribir('guardado', `Se guardará solo al terminar: ${avance}.`);
            const texto = JSON.stringify(d), hace = Date.now() - enviadoEn;
            if ((texto !== enviado && hace >= MIN_ENVIO) || hace >= LATIDO) {
                await publicar(d); enviado = texto; enviadoEn = Date.now();
            }
            decir(`● Transmitiendo RoomId ${emision.room} · último envío ${new Date(enviadoEn).toLocaleTimeString()} · ${(texto.length / 1024).toFixed(1)} KB`, '#6ee7a8');
        }
        // Un solo recorrido a la vez
        function ciclo() {
            if (!carpeta || turno) return turno;
            turno = actualizar().catch(e => decir(e.message + ' (reintentando)', '#ff8a8d')).finally(() => { turno = null; });
            return turno;
        }
        // El reloj va en un Worker: el navegador frena los temporizadores de pestañas ocultas
        const reloj = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 3000)'], { type: 'text/javascript' })));
        reloj.onmessage = ciclo;

        $('carpeta').onclick = async () => {
            const enOtro = 'Abre esta página en Google Chrome o Edge: este navegador no deja leer carpetas.';
            if (!raiz.showDirectoryPicker) { decir(enOtro, '#ff8a8d'); return; }
            const desde = Date.now();
            try { carpeta = await raiz.showDirectoryPicker({ mode: 'read' }); }
            catch (e) {
                // Cancelar a mano tarda; si "cancela" al instante, el navegador bloqueó la ventana
                if (e.name !== 'AbortError') decir(`No se pudo abrir la carpeta (${e.name}: ${e.message}). ${enOtro}`, '#ff8a8d');
                else if (Date.now() - desde < 400) decir(enOtro, '#ff8a8d');
                return;
            }
            jsons.clear(); bins.clear(); logs.clear(); $('room').dataset.html = ''; escribir('guardado', '');
            decir('Leyendo la carpeta…'); ciclo();
        };
        ['room', 'hora', 'total', 'tipo'].forEach(n => { $(n).onchange = async () => { await turno; escribir('guardado', ''); lsPoner(LS, campos()); ciclo(); }; });
        $('emitir').onclick = async () => {
            await turno;
            await ciclo();
            const cfg = campos();
            if (!carpeta || !cfg.room || !cfg.hora || cfg.total < 1) return;
            // Bloque ya completo: se guardaría de inmediato, así que se pregunta antes
            if (completo && !raiz.confirm('Esas salas ya terminaron: se guardarán ahora en Entrenos. Si ya las cargaste a mano quedarán repetidas. ¿Guardar?')) return;
            emision = cfg; enviado = ''; enviadoEn = 0; reintentarEn = 0; ultimoGuardado = ''; lsPoner(LS, cfg); bloquear(true);
            ciclo();
        };
        $('parar').onclick = async () => {
            emision = null;
            await turno;
            bloquear(false); escribir('guardado', '');
            try { await publicar({ activo: false }); decir('La página pública quedó sin sala en vivo.'); }
            catch (e) { decir(e.message, '#ff8a8d'); }
        };
    }

    const api = { resumen, leerLog, historialDe, filasDeLogs, salasDelBloque, fueraDeSala, pintar, montarPublico, montarAdmin };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else raiz.PumasVivo = api;
})(typeof window !== 'undefined' ? window : globalThis);
