/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Formato Especial de 150: Sorteo y grupos, Horarios, Tablas y edits de resultados, con el aspecto del de 28. */
(function () {
    'use strict';
    const P = window.PumasPortal, B = window.BloqueTablas, esc = P.escaparHtml, $ = id => document.getElementById(id);
    const admin = !!$('bpStaff');
    const FASES = [['f1', 'Eliminatoria 1'], ['f2', 'Eliminatoria especial'], ['r1', 'Repechaje día 1'], ['f4', 'Cruces día 2'], ['r2', 'Repechaje final'], ['final', 'Gran final']];
    const LETRAS = { f1: [...'ABCDEFGHIJ'], f2: [...'KLMNO'], r1: ['U'], f4: [...'ABCD'], r2: ['U'], final: ['U'] };
    // hora por defecto de cada bloque: día del evento (0) o el siguiente (1), hora Colombia
    const HORAS = {
        f1: { A: [0, '11:00'], B: [0, '11:40'], C: [0, '12:20'], D: [0, '13:00'], E: [0, '13:40'], F: [0, '14:20'], G: [0, '15:00'], H: [0, '15:40'], I: [0, '16:20'], J: [0, '17:00'] },
        f2: { K: [0, '18:00'], L: [0, '19:00'], M: [0, '20:00'], N: [0, '21:00'], O: [0, '22:00'] }, r1: { U: [0, '23:20'] },
        f4: { AB: [1, '11:35'], CD: [1, '12:55'], AC: [1, '14:15'], BD: [1, '15:35'], AD: [1, '16:55'], BC: [1, '18:15'] }, r2: { U: [1, '20:00'] }, final: { U: [1, '22:00'] }
    };
    const ZONAS = [['COL', 'America/Bogota'], ['MX', 'America/Mexico_City'], ['ARG', 'America/Argentina/Buenos_Aires']];
    const rpc = async (n, a) => { const r = await P.db().rpc(n, a); if (r.error) throw Error(r.error.message); return r.data; };
    const token = () => P.sesion()?.token;
    const aviso = t => { $('f150Aviso2').textContent = t || ''; };
    const vacio = t => `<p class="fe-vacio">${t}</p>`;
    const logos = {};
    let d = null, horarios = {}, sesiones = [], fase = 'f1', tipo = 'general', parVideo = 0, video = null, origen = null, vista = '';

    const equipos = () => d.equipos || [];
    const porId = id => equipos().find(e => String(e.id) === String(id));
    const nombre = id => porId(id)?.nombre || 'Equipo ' + id;
    const legible = u => window.FormatoLogo ? window.FormatoLogo.legible(u) : u;
    const logo = n => logos[n] ? `<img class="fe-logo" src="${esc(logos[n])}" alt="" loading="lazy">` : `<i class="fe-logo fe-sin">${esc(String(n || '?').trim().slice(0, 2).toUpperCase())}</i>`;
    const eq = n => `<span class="fe-eq">${logo(n)}<span>${esc(n)}</span></span>`;
    const subir = e => admin && porId(e.id) ? `<label class="f150-subir" title="${logos[e.nombre] ? 'Cambiar' : 'Subir'} logo de ${esc(e.nombre)}"><i class="fa-solid fa-upload"></i><input type="file" data-logo150="${esc(e.id)}" accept="image/png,image/jpeg,image/webp" hidden></label>` : '';
    const datosFase = k => d.datos?.fases?.[k];

    async function cargar() {
        d = await rpc('bloque_especial_ver', { p_cupo: $('beEvento').value || null });
        const faltan = equipos().map(e => e.nombre).filter(n => !(n in logos));
        if (faltan.length) {
            const r = await P.db().rpc('salas_logos', { p_seccion: 'crazy', p_nombres: faltan });
            faltan.forEach(n => { logos[n] = r.data?.logos?.[n]?.url || ''; });
        }
        // sin el SQL 308 no hay horarios guardados: salen los del formato
        const h = d.cupo ? await P.db().rpc('bloque_horarios', { p_cupo: d.cupo.id }) : {};
        horarios = h.data || {};
        if (admin && !sesiones.length) sesiones = (await P.db().from('entrenamientos_sesiones').select('id,titulo,fecha').order('fecha', { ascending: false }).limit(100)).data || [];
    }
    /* Grupos de una fase; antes del sorteo, la primera se muestra por orden de inscripción */
    function grupos(k) {
        const f = datosFase(k);
        if (f) return Object.fromEntries(Object.entries(f.grupos).sort().map(([g, ids]) => [g, ids.map(id => porId(id) || { id, nombre: 'Equipo ' + id })]));
        if (k !== 'f1') return null;
        const g = Object.fromEntries(LETRAS.f1.map(x => [x, []]));
        equipos().slice(0, 150).forEach((e, i) => g[LETRAS.f1[i % 10]].push(e));
        return g;
    }
    function bloques(k) {
        const g = grupos(k), claves = k === 'f4' ? B.CRUCES : LETRAS[k];
        return claves.map(c => ({ k: c, nombre: k === 'f4' ? `Grupo ${c[0]} vs ${c[1]}` : c === 'U' ? FASES.find(x => x[0] === k)[1] : 'Grupo ' + c,
            equipos: !g ? [] : k === 'f4' ? [...(g[c[0]] || []), ...(g[c[1]] || [])] : g[c] || [] }));
    }
    function cuando(k, b) {
        const guardada = horarios[`${k}-${b}`];
        if (guardada) return new Date(guardada);
        if (!d.cupo?.fecha) return null;
        const [mas, hora] = HORAS[k][b], dia = new Date(new Date(d.cupo.fecha).getTime() + mas * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
        return new Date(`${dia}T${hora}:00-05:00`);
    }
    const fechaLarga = f => new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).format(f);
    const reloj = (f, z) => new Intl.DateTimeFormat('es', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false }).format(f);
    const horasTexto = f => ZONAS.map(([l, z]) => `${l} ${reloj(f, z)}`).join(' · ');
    const cuandoTexto = f => f ? `📅 ${fechaLarga(f)}\n🕐 ${horasTexto(f)}` : '🕐 Horario por confirmar';
    const listaTexto = l => l.map((e, i) => `${i + 1}. ${e.nombre}`).join('\n') || 'Equipos por definir';
    const textoBloque = (k, b) => `*MATCH DAY ${b.nombre.toUpperCase()}*\n${cuandoTexto(cuando(k, b.k))}\n\n${listaTexto(b.equipos)}`;
    const titulo = () => (d.cupo?.titulo || 'Formato Especial').toUpperCase();
    const textoFase = k => `*${titulo()}*\n*${FASES.find(x => x[0] === k)[1].toUpperCase()}*\n\n${bloques(k).map(b => textoBloque(k, b)).join('\n\n➖➖➖➖➖\n\n')}\n\n⏰ Estar en sala antes de la hora.`;
    const textoHorarios = () => `*${titulo()}*\n\n` + FASES.map(([k, n]) => `*${n.toUpperCase()}*\n`
        + bloques(k).map(b => { const f = cuando(k, b.k); return `🕐 ${f ? horasTexto(f) : 'Por confirmar'} → ${b.nombre}`; }).join('\n')).join('\n\n') + '\n\n⏰ Estar en sala antes de la hora.';

    const chips = () => `<div class="fe-acciones">${FASES.map(([k, n]) => `<button type="button" class="fe-btn${k === fase ? ' oro' : ''}" data-fase150="${k}" aria-pressed="${k === fase}">${n}</button>`).join('')}</div>`;

    /* Tablas con quién pasa; sin resultados salen en ceros */
    const ceros = e => ({ id: e.id, salas: 0, booyahs: 0, kills: 0, puntos: 0 });
    const destinoDe = (k, i, id) => B.destinoFila(k, i + 1, id, d.evaluaciones?.[k]) || '';
    const clase = t => t === 'Eliminado' ? 'fuera' : t.startsWith('Repechaje') || t === 'Compara octavos' ? 'repe' : 'pasa';
    function tablasDe(k) {
        const ev = d.evaluaciones?.[k];
        if (ev?.tablas) return Object.entries(ev.tablas).sort();
        const g = grupos(k);
        if (!g) return [];
        return k === 'f4' ? [['GENERAL', Object.values(g).flat().map(ceros)]] : Object.entries(g).map(([x, l]) => [x, l.map(ceros)]);
    }
    const hayPuntos = filas => filas.some(f => +f.salas > 0);
    const tablaHTML = (filas, k, conDestino) => `<div class="fe-scroll"><table class="fe-tabla"><thead><tr><th>#</th><th>Equipo</th><th>Salas</th><th>Booyah</th><th>Kills</th><th>Puntos</th></tr></thead><tbody>${filas.map((f, i) => {
        const dest = conDestino && hayPuntos(filas) ? destinoDe(k, i, f.id) : '';
        return `<tr${dest ? ` class="${clase(dest)}" title="${esc(dest)}"` : ''}><td>${i + 1}</td><td>${eq(nombre(f.id))}</td><td>${f.salas}</td><td>${f.booyahs}</td><td>${f.kills}</td><td><b>${f.puntos}</b></td></tr>`;
    }).join('')}</tbody></table></div>`;
    const general = k => tablasDe(k).flatMap(([, l]) => l).slice().sort((a, b) => b.puntos - a.puntos || b.booyahs - a.booyahs || b.kills - a.kills);

    const V = {
        grupos(caja) {
            const g = grupos(fase), hecho = !!datosFase(fase);
            origen = null;
            const partes = g ? Object.keys(g) : [], pares = [];
            for (let i = 0; i < partes.length; i += 2) pares.push(partes.slice(i, i + 2));
            if (parVideo >= pares.length) parVideo = 0;
            caja.innerHTML = `${chips()}<div class="fe-acciones">
                    ${admin && fase === 'f1' && !hecho ? `<button type="button" class="fe-btn oro" data-sortear150 ${equipos().length === 150 ? '' : 'disabled'}><i class="fa-solid fa-shuffle"></i> Hacer sorteo${equipos().length < 150 ? ` · faltan ${150 - equipos().length}` : ''}</button>` : ''}
                    ${hecho && pares.length ? `<select id="f150Par" aria-label="Grupos del video">${pares.map((p, i) => `<option value="${i}"${i === parVideo ? ' selected' : ''}>Video · grupos ${p.join(' y ')}</option>`).join('')}</select>
                    <button type="button" class="fe-btn" data-ver150><i class="fa-solid fa-play"></i> Ver sorteo</button>
                    <button type="button" class="fe-btn" data-video150><i class="fa-solid fa-download"></i> Descargar video</button>` : ''}
                    ${admin && g ? `<button type="button" class="fe-btn" data-copiar150="${esc(textoFase(fase))}"><i class="fa-solid fa-copy"></i> Copiar toda la fase</button>` : ''}</div>
                <p class="fe-nota">${hecho ? 'Grupos sorteados.' : fase === 'f1' ? `Todavía no hay sorteo: mientras tanto los grupos van por orden de inscripción. El sorteo se activa con los 150 (hay ${equipos().length}).` : 'Estos grupos salen solos al confirmar la fase anterior (pestaña Tablas).'}</p>
                ${admin && hecho ? '<p class="fe-nota"><i class="fa-solid fa-right-left"></i> Para cambiar de grupo: toca un equipo y luego el equipo con el que se cambia.</p>' : ''}
                <div class="fe-sorteo">${hecho ? '<canvas id="f150Lienzo" aria-label="Animación del sorteo" hidden></canvas>' : ''}
                <div class="fe-grupos">${g ? Object.entries(g).map(([k, l]) => {
                    const t = k === 'U' ? FASES.find(x => x[0] === fase)[1] : 'Grupo ' + k;
                    const hora = cuandoTexto(cuando(fase, fase === 'f4' ? B.CRUCES.find(c => c.includes(k)) : k));
                    const desc = `*${titulo()}*\n*${t.toUpperCase()}*\n\n${fase === 'f4' ? B.CRUCES.filter(c => c.includes(k)).map(c => `🎮 *MATCH DAY ${c}*\n${cuandoTexto(cuando(fase, c))}`).join('\n\n') : hora}\n\n⏰ Estar en sala antes de la hora.`;
                    return `<div class="fe-grupo"><h3>${t}</h3><ol>${l.map(e => `<li>${admin && hecho ? `<button type="button" class="fe-mover" data-mover150="${esc(e.id)}" aria-pressed="false">${eq(e.nombre)}</button>` : eq(e.nombre)}${subir(e)}</li>`).join('') || '<li><span class="fe-libre">Libre</span></li>'}</ol>
                        ${admin ? `<div class="fe-acciones"><button type="button" class="fe-btn" data-copiar150="${esc(desc)}"><i class="fa-solid fa-copy"></i> Descripción</button>
                        <button type="button" class="fe-btn oro" data-copiar150="${esc(`*LISTA ${t.toUpperCase()}*\n${hora}\n\n${listaTexto(l)}`)}"><i class="fa-solid fa-list-ol"></i> Lista</button>
                        <button type="button" class="fe-btn" data-copiar150="${esc(listaTexto(l))}"><i class="fa-solid fa-copy"></i> Solo nombres</button></div>` : ''}</div>`;
                }).join('') : vacio('Los grupos de esta fase todavía no existen.')}</div></div>`;
        },
        horarios(caja) {
            const local = f => f ? new Date(f - f.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
            const datos = datosFase(fase);
            caja.innerHTML = `${chips()}<p class="fe-nota">${datos?.salas || (fase === 'f1' ? 2 : fase === 'r1' || fase === 'r2' ? 4 : 3)} salas por bloque.</p>
                <div class="fe-acciones"><button type="button" class="fe-btn oro" data-copiar150="${esc(textoFase(fase))}"><i class="fa-solid fa-copy"></i> Copiar texto de la fase</button>
                <button type="button" class="fe-btn" data-copiar150="${esc(textoHorarios())}"><i class="fa-solid fa-clock"></i> Copiar todos los horarios</button></div>
                <div class="fe-cruces">${bloques(fase).map(b => {
                    const f = cuando(fase, b.k), sesion = datos?.enlaces?.[b.k]?.sesion || '';
                    const estado = datos?.oficial ? '<p class="fe-estado fin">Confirmado</p>' : sesion ? '<p class="fe-estado vivo">Con resultado</p>' : '<p class="fe-estado">Pendiente</p>';
                    return `<article class="fe-cruce"><h3>${b.nombre}</h3>${estado}
                        <div class="fe-horas">${f ? `<small>${esc(fechaLarga(f))}</small>${ZONAS.map(([l, z]) => `<span><b>${reloj(f, z)}</b> ${l}</span>`).join('')}` : '<small>Horario por confirmar</small>'}</div>
                        <ul>${b.equipos.map(e => `<li>${eq(e.nombre)}</li>`).join('') || '<li>Equipos por definir</li>'}</ul>
                        ${admin ? `<button type="button" class="fe-btn" data-copiar150="${esc(textoBloque(fase, b))}"><i class="fa-solid fa-copy"></i> Copiar texto</button>
                        <label>Fecha y hora (tu hora)<input type="datetime-local" data-fecha150="${b.k}" value="${local(f)}"></label>
                        <label>Resultado de este bloque<select data-sesion150="${b.k}" ${!datos || datos.oficial ? 'disabled' : ''}><option value="">${datos ? 'Sin cargar' : 'Después del sorteo'}</option>${sesiones.map(s => `<option value="${esc(s.id)}"${String(s.id) === String(sesion) ? ' selected' : ''}>${esc(s.titulo)} · ${esc(new Date(s.fecha).toLocaleString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }))}</option>`).join('')}</select></label>` : ''}
                    </article>`;
                }).join('')}</div>${admin ? '<div class="fe-acciones"><button type="button" class="fe-btn oro" data-guardar150><i class="fa-solid fa-floppy-disk"></i> Guardar horarios y resultados</button></div>' : ''}`;
        },
        tablas(caja) {
            const datos = datosFase(fase), ev = d.evaluaciones?.[fase], lista = tablasDe(fase);
            const conocidos = new Set(equipos().map(e => e.nombre.trim().toLowerCase()));
            const sueltos = admin && datos && !datos.oficial ? Object.entries(ev?.desconocidos || {}).flatMap(([b, ns]) => ns
                .filter(n => !conocidos.has(String(n).trim().toLowerCase()) && !datos.enlaces?.[b]?.alias?.[n]).map(n => ({ b, n }))) : [];
            const opciones = b => bloques(fase).find(x => x.k === b)?.equipos.map(e => `<option value="${esc(e.id)}">${esc(e.nombre)}</option>`).join('') || '';
            const ver = fase === 'f4' || lista.length < 2 ? 'general' : tipo;
            caja.innerHTML = `${chips()}
                <p class="fe-nota">${!lista.length ? '' : datos?.oficial ? 'Tabla confirmada.' : 'Tabla provisional.'}</p>
                ${sueltos.length ? `<div class="fe-sueltos"><h3>Nombres que no coinciden: di de quién son</h3>${sueltos.map(x => `<label>${esc(x.n)}<select data-alias150="${esc(x.n)}" data-bloque="${x.b}"><option value="">Es de…</option>${opciones(x.b)}</select></label>`).join('')}</div>` : ''}
                ${ev?.errores?.length ? `<details><summary>${ev.errores.length} cosas pendientes</summary><ul>${ev.errores.slice(0, 60).map(e => `<li>${esc(e)}</li>`).join('')}</ul></details>` : ''}
                ${fase === 'f4' || lista.length < 2 ? '' : `<div class="fe-acciones">${[['general', 'General'], ['grupo', 'Por grupo']].map(([k, n]) => `<button type="button" class="fe-btn${ver === k ? ' oro' : ''}" data-tipo150="${k}" aria-pressed="${ver === k}">${n}</button>`).join('')}</div>`}
                ${!lista.length ? vacio('Esta fase todavía no tiene equipos.') : ver === 'general' ? `<h2>General · ${general(fase).length} equipos</h2>${tablaHTML(general(fase), fase, lista.length === 1)}`
                    : `<div class="fe-por-grupo">${lista.map(([k, l]) => `<section><h2>Grupo ${k}</h2>${tablaHTML(l, fase, true)}</section>`).join('')}</div>`}
                ${ev?.octavos && hayPuntos(ev.octavos) ? `<h2>Mejores octavos · pasan 5</h2>${tablaHTML(ev.octavos, 'f1', false)}` : ''}`;
        },
        /* Piezas con resultados, encima de los Match Day */
        async resultados(caja) {
            const con = tablasDe(fase).filter(([, l]) => hayPuntos(l)), marca = localStorage.getItem('beMarca') === 'pumas' ? 'pumas' : 'crazy';
            const t = d.cupo?.titulo || 'Formato Especial', nf = FASES.find(x => x[0] === fase)[1].toUpperCase();
            const filas = l => l.map((f, i) => ({ ...f, nombre: nombre(f.id), pasa: destinoDe(fase, i, f.id) !== 'Eliminado' }));
            const piezas = con.map(([k, l]) => {
                const unica = k === 'U' || k === 'GENERAL';
                return { nombre: unica ? 'Tabla ' + nf : 'Tabla grupo ' + k, tipo: l.length > 15 ? 'tablah' : 'tabla', cabeza: [nf, unica ? 'CLASIFICACIÓN' : 'GRUPO ' + k],
                    rotulo: unica ? 'LÍDER' : 'LÍDER DEL GRUPO ' + k, corte: 0, filas: filas(l), titulo: t };
            });
            if (fase === 'final' && con.length) {
                const f = filas(con[0][1]);
                piezas.unshift({ nombre: 'Campeón', tipo: 'campeon', e: f[0], jugadores: [], titulo: t }, { nombre: 'Podio', tipo: 'podio', top: f.slice(0, 3), titulo: t });
            }
            caja.innerHTML = `<h2>Tablas y campeón</h2>${chips()}<div class="fe-edits">${piezas.map((x, i) => `<button type="button" data-res150="${i}"><canvas width="${x.tipo === 'tablah' ? 1920 : 1080}" height="${x.tipo === 'tablah' ? 1080 : 1350}"></canvas><span>${esc(x.nombre)}</span></button>`).join('') || vacio('Salen cuando esta fase tenga resultados.')}</div>`;
            const mapa = new Map(Object.entries(logos).filter(([, u]) => u).map(([n, u]) => [n, legible(u)]));
            const lienzos = caja.querySelectorAll('canvas');
            for (let i = 0; i < piezas.length; i++) await window.FormatoEdits.pintar(lienzos[i], { ...piezas[i], marca }, mapa);
        }
    };

    async function pintar(cual, recargar) {
        vista = cual;
        const caja = document.querySelector(`[data-vista150="${cual}"]`);
        if (!caja || !V[cual]) return;
        video?.parar?.(); video = null;
        if (!caja.innerHTML) caja.innerHTML = vacio('Cargando…');
        try { if (recargar || !d) await cargar(); await V[cual](caja); }
        catch (e) { console.error(e); caja.innerHTML = vacio('No se pudo cargar: ' + esc(e.message)); }
    }
    const repintar = async () => { d = null; await pintar(vista, true); $('beRefrescar')?.click(); };
    const guardar = (accion, payload) => rpc('bloque_especial_guardar', { p_token: token(), p_cupo: d.cupo.id, p_revision: d.revision, p_accion: accion, p_payload: payload });
    const staff = (accion, payload) => rpc('bloque_admin', { p_token: token(), p_cupo: d.cupo.id, p_accion: accion, p_payload: payload });

    async function montarVideo() {
        const g = grupos(fase), par = Object.keys(g).slice(parVideo * 2, parVideo * 2 + 2), lienzo = $('f150Lienzo');
        lienzo.hidden = false;
        video?.parar();
        const parte = Object.fromEntries(par.map(k => [k, g[k]]));
        video = await window.FormatoVideo.montar(lienzo, { titulo: d.cupo.titulo, grupos: parte, marca: localStorage.getItem('feMarca'),
            logos: new Map(Object.values(parte).flat().filter(e => logos[e.nombre]).map(e => [e.id, legible(logos[e.nombre])])) });
    }
    async function guardarBloques() {
        const nuevo = { ...horarios };
        document.querySelectorAll('[data-fecha150]').forEach(i => { if (i.value) nuevo[`${fase}-${i.dataset.fecha150}`] = new Date(i.value).toISOString(); else delete nuevo[`${fase}-${i.dataset.fecha150}`]; });
        const cambios = [...document.querySelectorAll('[data-sesion150]')].filter(s => !s.disabled && s.value && s.value !== String(datosFase(fase)?.enlaces?.[s.dataset.sesion150]?.sesion || ''))
            .map(s => [s.dataset.sesion150, s.value]);
        await staff('horarios', { horarios: nuevo });
        for (const [bloque, sesion] of cambios) {
            const r = await guardar('vincular', { fase, bloque, sesion, alias: datosFase(fase).enlaces?.[bloque]?.alias || {} });
            d.revision = r.revision;
        }
        await repintar(); aviso('Horarios y resultados guardados.');
    }

    const zona = $('f150Vistas');
    zona.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        try {
            if (b.dataset.fase150) { fase = b.dataset.fase150; tipo = 'general'; await pintar(b.closest('[data-vista150]').dataset.vista150); }
            else if (b.dataset.tipo150) { tipo = b.dataset.tipo150; await pintar('tablas'); }
            else if (b.dataset.copiar150) { await navigator.clipboard.writeText(b.dataset.copiar150); aviso('Copiado.'); }
            else if (b.hasAttribute('data-res150')) window.FormatoEdits.descargar(b.querySelector('canvas'), b.textContent.trim());
            else if (b.hasAttribute('data-sortear150')) {
                if (!confirm('¿Sortear los 150 equipos en A–J? La lista de inscritos quedará fija.')) return;
                await guardar('sortear', {}); await repintar(); aviso('Sorteo guardado.');
            }
            else if (b.hasAttribute('data-ver150')) { await montarVideo(); $('f150Lienzo').scrollIntoView({ behavior: 'smooth', block: 'center' }); await video.reproducir(); }
            else if (b.hasAttribute('data-video150')) {
                b.disabled = true; aviso('Grabando el video, no cambies de pestaña…');
                try { await montarVideo(); await video.grabar(); aviso('Video descargado.'); } finally { b.disabled = false; }
            }
            else if (b.dataset.mover150) {
                const marcar = si => { b.classList.toggle('on', si); b.setAttribute('aria-pressed', si); };
                if (!origen) { origen = b.dataset.mover150; marcar(true); return aviso('Ahora toca con quién se cambia.'); }
                if (origen === b.dataset.mover150) { origen = null; marcar(false); return aviso(''); }
                await staff('mover', { fase, a: origen, b: b.dataset.mover150 });
                await repintar(); aviso('Cambio guardado. Vuelve a descargar los edits y el texto.');
            }
            else if (b.hasAttribute('data-guardar150')) { b.disabled = true; try { await guardarBloques(); } finally { b.disabled = false; } }
        } catch (err) { aviso(err.message); }
    });
    zona.addEventListener('change', async e => {
        const t = e.target;
        try {
            if (t.id === 'f150Par') { parVideo = +t.value; video?.parar(); video = null; }
            else if (t.dataset.logo150 && t.files[0]) {
                const q = porId(t.dataset.logo150);
                aviso('Subiendo logo…');
                await window.FormatoLogo.subir(P.db(), { p_token: token(), p_portal: 'entrenamientos', p_equipo: q.nombre }, t.files[0], 'admin_logo_autorizar');
                delete logos[q.nombre]; await repintar(); aviso(`Logo de ${q.nombre} actualizado.`);
            }
            else if (t.dataset.alias150 && t.value) {
                const bloque = t.dataset.bloque, x = datosFase(fase).enlaces?.[bloque];
                await guardar('vincular', { fase, bloque, sesion: x.sesion, alias: { ...x.alias, [t.dataset.alias150]: t.value } });
                await repintar(); aviso('Nombre enlazado.');
            }
        } catch (err) { aviso(err.message); }
    });
    document.addEventListener('f150:pestana', e => pintar(e.detail === 'edits' ? 'resultados' : e.detail, true));
    $('beEvento').addEventListener('change', () => { d = null; if (V[vista]) setTimeout(() => pintar(vista, true), 0); });
})();
