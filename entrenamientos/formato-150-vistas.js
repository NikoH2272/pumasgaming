/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Pestañas del Formato Especial de 120 con el mismo aspecto que las de 28: MVP y escuadras, Historial,
   Logos y cupos, Logos OBS y Bienvenidas. Se dibujan al abrirlas. */
(function () {
    'use strict';
    const P = window.PumasPortal, T = window.FormatoTablas, esc = P.escaparHtml, $ = id => document.getElementById(id);
    const admin = !!$('bpStaff');
    const FASES = [['f1', 'Eliminatoria 1', 'Grupo '], ['f2', 'Eliminatoria especial', 'Grupo '], ['r1', 'Repechaje día 1', ''], ['f4', 'Cruces', 'Grupo '], ['r2', 'Repechaje final', ''], ['final', 'Gran final', '']];
    const rpc = async (n, a) => { const r = await P.db().rpc(n, a); if (r.error) throw Error(r.error.message); return r.data; };
    const aviso = t => { $('f150Aviso2').textContent = t || ''; };
    const vacio = t => `<p class="fe-vacio">${t}</p>`;
    const token = () => P.sesion()?.token;
    const logos = {};
    let d = null, verHist = null, extra = '', vista = '';
    const marcados = new Set();

    const equipos = () => d.equipos || [];
    const porId = id => equipos().find(e => String(e.id) === String(id));
    const url = n => logos[n] || '';
    const legible = u => window.FormatoLogo ? window.FormatoLogo.legible(u) : u;
    const logo = (n, grande) => url(n) ? `<img class="fe-logo${grande ? ' gr' : ''}" src="${esc(url(n))}" alt="" loading="lazy">` : `<i class="fe-logo fe-sin${grande ? ' gr' : ''}">${esc(String(n || '?').trim().slice(0, 2).toUpperCase())}</i>`;
    const eq = n => `<span class="fe-eq">${logo(n)}<span>${esc(n)}</span></span>`;

    async function buscarLogos(nombres) {
        const faltan = [...new Set(nombres)].filter(n => n && !(n in logos));
        if (!faltan.length) return;
        const r = await P.db().rpc('salas_logos', { p_seccion: 'crazy', p_nombres: faltan });
        faltan.forEach(n => { logos[n] = r.data?.logos?.[n]?.url || ''; });
    }
    async function cargar() {
        d = await rpc('bloque_especial_ver', { p_cupo: $('beEvento').value || null });
        await buscarLogos(equipos().map(e => e.nombre));
    }
    /* Grupos ya armados de cada fase, como listas de equipos */
    function grupos() {
        const lista = [];
        for (const [k, nombre, pre] of FASES)
            for (const [g, ids] of Object.entries(d.datos?.fases?.[k]?.grupos || {}))
                lista.push({ k: `${k}-${g}`, fase: k, nombre: pre ? `${nombre} · ${pre}${g}` : nombre, equipos: ids.map(porId).filter(Boolean) });
        return lista;
    }

    /* ---------------- MVP y escuadras ---------------- */
    async function estadisticas() {
        await P.cargarKit('completos.js');
        const C = window.PumasCompletos, db = P.db(), porFase = [];
        for (const [k, nombre] of FASES) {
            const jugadores = new Map();
            for (const enlace of Object.values(d.datos?.fases?.[k]?.enlaces || {})) {
                if (!enlace?.sesion) continue;
                const alias = Object.fromEntries(Object.entries(enlace.alias || {}).map(([n, id]) => [T.norm(n), id]));
                const de = T.resolver(equipos(), alias);
                const stats = await C.traerTodo(() => db.from('stats_jugadores').select('*').eq('portal', 'entrenamientos').eq('sesion_id', enlace.sesion).order('id'));
                const propias = T.sinRepetir(stats.filter(j => de(j.equipo)).map(j => ({ ...j, equipo: de(j.equipo).nombre })), j => [j.sala, j.equipo, j.account_id || j.jugador].join('|'));
                if (!propias.length) continue;
                for (const j of C.calcular(C.salasDesdeBD(propias), []).jugadores) sumar(jugadores, j);
            }
            if (jugadores.size) porFase.push({ nombre, jugadores: ordenar([...jugadores.values()]) });
        }
        return porFase;
    }
    const sumar = (mapa, j) => {
        const k = T.norm(j.jugador) + '|' + T.norm(j.equipo), r = mapa.get(k) || { jugador: j.jugador, equipo: j.equipo, kills: 0, dano: 0, salas: 0 };
        r.kills += j.kills || 0; r.dano += j.dano || 0; r.salas += j.salas || 0; mapa.set(k, r);
    };
    const ordenar = l => l.sort((a, b) => b.kills - a.kills || b.dano - a.dano);
    const general = fases => { const m = new Map(); fases.forEach(f => f.jugadores.forEach(j => sumar(m, j))); return ordenar([...m.values()]); };
    const n = v => Math.round(v || 0).toLocaleString('es');

    /* ---------------- Historial ---------------- */
    function tablaOficial(k) {
        const f = d.datos?.fases?.[k], ev = d.evaluaciones?.[k];
        return f?.oficial && ev ? Object.values(ev.tablas || {})[0] || [] : [];
    }
    async function guardarHistorial() {
        const fecha = d.cupo.fecha, dia = new Date(fecha).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
        const nombre = prompt('¿Con qué nombre lo guardo?', `Bloque 120 del ${new Date(fecha).toLocaleDateString('es', { timeZone: 'America/Bogota', day: 'numeric', month: 'long' })}`);
        if (!nombre) return;
        const fila = f => ({ nombre: porId(f.id)?.nombre || String(f.id), puntos: f.puntos, kills: f.kills, booyahs: f.booyahs });
        const final = tablaOficial('final').map(fila);
        await rpc('formato_especial_historial_guardar', { p_token: token(), p_nombre: nombre, p_fecha: dia, p_datos: {
            formato: '150', campeon: final[0]?.nombre || null, tabla: final, general: tablaOficial('f4').map(fila),
            grupos: Object.fromEntries(grupos().filter(g => g.fase === 'f1').map(g => [g.k.slice(3), g.equipos.map(e => e.nombre)])),
            jugadores: general(await estadisticas()).slice(0, 15)
        } });
        aviso(`«${nombre}» quedó en el historial.`);
    }

    /* ---------------- Bienvenidas ---------------- */
    const marca = () => localStorage.getItem('feMarca') === 'pumas' ? 'pumas' : 'crazy';
    function nombresBien() {
        const vistos = new Map();
        [...equipos().map(e => e.nombre), ...extra.split('\n').map(s => s.trim())].forEach(x => { if (x && !vistos.has(T.norm(x) || x)) vistos.set(T.norm(x) || x, x); });
        return [...vistos.values()];
    }
    async function lienzoBien(nombre, lienzo = document.createElement('canvas')) {
        await buscarLogos([nombre]);
        const g = grupos().find(x => x.fase === 'f1' && x.equipos.some(e => e.nombre === nombre));
        lienzo.width = 1080; lienzo.height = 1350;
        await window.FormatoEdits.pintar(lienzo, { tipo: 'bienvenida', equipo: nombre, titulo: d.cupo?.titulo || 'Formato Especial', marca: marca(), grupo: g ? g.k.slice(3) : '' },
            new Map(url(nombre) ? [[nombre, legible(url(nombre))]] : []));
        return lienzo;
    }
    async function estadoBien() {
        const sel = nombresBien().filter(x => marcados.has(x)), b = $('f150BienBajar');
        b.disabled = !sel.length;
        b.textContent = sel.length > 1 ? `Descargar ZIP (${sel.length})` : 'Descargar imagen';
        const muestra = sel[0] || nombresBien()[0], lienzo = $('f150Muestra');
        lienzo.hidden = !muestra;
        if (muestra) await lienzoBien(muestra, lienzo);
    }
    async function bajarBien(nombres) {
        if (nombres.length === 1) return window.FormatoEdits.descargar(await lienzoBien(nombres[0]), 'bienvenida ' + nombres[0]);
        const archivos = [], usados = new Set();
        for (const [i, x] of nombres.entries()) {
            aviso(`Creando bienvenidas… ${i + 1} de ${nombres.length}`);
            const lienzo = await lienzoBien(x), blob = await new Promise(r => lienzo.toBlob(r, 'image/png'));
            let archivo = x.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/, '') || 'equipo';
            while (usados.has(archivo.toLowerCase())) archivo += ' (2)';
            usados.add(archivo.toLowerCase());
            archivos.push({ nombre: archivo + '.png', datos: new Uint8Array(await blob.arrayBuffer()) });
        }
        window.FormatoZip.bajar(archivos, 'bienvenidas-formato-especial-150.zip');
        aviso('ZIP descargado.');
    }

    /* ---------------- Logos y cupos ---------------- */
    async function telefonos() {
        const r = await rpc('ent_admin_listar', { p_token: token() }).catch(() => ({}));
        return new Map((r.inscritos || []).filter(c => String(c.entrenamiento_id) === String(d.cupo.id)).map(c => [String(c.id), c.telefono]));
    }
    async function exportar() {
        const tel = await telefonos(), g = grupos().filter(x => x.fase === 'f1');
        const celda = v => '"' + String(v ?? '').replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""') + '"';
        const filas = [['Equipo', 'Teléfono', 'Grupo', 'Logo'], ...equipos().map(e => [e.nombre, tel.get(String(e.id)), g.find(x => x.equipos.some(q => q.id === e.id))?.k.slice(3) || '', url(e.nombre)])];
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(['\uFEFF' + filas.map(f => f.map(celda).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
        a.download = 'formato-especial-150-equipos.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }

    /* ---------------- Logos OBS ---------------- */
    const listasObs = () => { const g = grupos(); return g.length ? g : [{ k: 'todos', nombre: 'Todos los inscritos', equipos: equipos() }]; };
    async function bajarZip(cual) {
        const lista = listasObs().filter(g => cual === 'todo' || g.k === cual), archivos = [], faltan = new Set();
        for (const g of lista) {
            aviso(`Preparando ${g.nombre}…`);
            const r = await window.FormatoZip.armar(g.equipos.map(e => ({ nombre: e.nombre, url: url(e.nombre) && legible(url(e.nombre)) })), cual === 'todo' ? g.nombre + '/' : '');
            archivos.push(...r.archivos); r.sinLogo.forEach(x => faltan.add(x));
        }
        window.FormatoZip.bajar(archivos, cual === 'todo' ? 'logos-formato-especial-150.zip' : `logos-${lista[0].nombre.replace(/[^\wáéíóúñ]+/gi, '-')}.zip`);
        aviso(faltan.size ? `ZIP descargado. ${faltan.size} sin logo (van en lista.txt).` : 'ZIP descargado.');
    }

    /* ---------------- Vistas ---------------- */
    const V = {
        async destacados(caja) {
            const fases = await estadisticas();
            if (!fases.length) { caja.innerHTML = vacio('El MVP y las escuadras salen de las estadísticas de cada fase. Aún no hay ninguno cargado.'); return; }
            const top = general(fases).slice(0, 10);
            const mvp = (j, titulo) => `<article class="fe-mvp">${logo(j.equipo, true)}<small>${titulo}</small><h3>${esc(j.jugador)}</h3><p>${esc(j.equipo)}</p><div><span><b>${j.kills}</b>kills</span><span><b>${n(j.dano)}</b>daño</span><span><b>${j.salas}</b>salas</span></div></article>`;
            const escuadra = f => {
                const total = new Map(); f.jugadores.forEach(j => total.set(j.equipo, (total.get(j.equipo) || 0) + j.kills));
                const mejor = [...total].sort((a, b) => b[1] - a[1])[0][0];
                return `<article class="fe-mvp">${logo(mejor, true)}<small>${f.nombre}</small><h3>${esc(mejor)}</h3><ul>${f.jugadores.filter(j => j.equipo === mejor).map(j => `<li><span>${esc(j.jugador)}</span><em>${j.kills} kills · ${n(j.dano)}</em></li>`).join('')}</ul></article>`;
            };
            caja.innerHTML = `<div class="fe-mvps">${mvp(top[0], 'MVP GENERAL')}${fases.map(f => mvp(f.jugadores[0], 'MVP · ' + f.nombre)).join('')}</div>
                <h2>Escuadra con más kills de cada fase</h2><div class="fe-mvps">${fases.map(escuadra).join('')}</div>
                <h2>Top 10 del bloque especial</h2><div class="fe-scroll"><table class="fe-tabla"><thead><tr><th>#</th><th>Jugador</th><th>Equipo</th><th>Kills</th><th>Daño</th><th>Salas</th></tr></thead><tbody>${top.map((j, i) => `<tr><td>${i + 1}</td><td><b>${esc(j.jugador)}</b></td><td>${eq(j.equipo)}</td><td>${j.kills}</td><td>${n(j.dano)}</td><td>${j.salas}</td></tr>`).join('')}</tbody></table></div>`;
        },
        async historial(caja) {
            const lista = await rpc('formato_especial_historial', {});
            const guardarlo = admin && d.cupo ? `<div class="fe-acciones"><button type="button" class="fe-btn oro" data-historial-guardar><i class="fa-solid fa-box-archive"></i> Guardar «${esc(d.cupo.titulo)}» en el historial</button></div>` : '';
            if (!lista.length) { caja.innerHTML = guardarlo + vacio('Todavía no hay bloques en el historial.'); return; }
            const x = lista.find(h => h.id === verHist) || lista[0], h = x.datos;
            await buscarLogos([...(h.tabla || []), ...(h.general || [])].map(f => f.nombre).concat(Object.values(h.grupos || {}).flat(), (h.jugadores || []).map(j => j.equipo), h.campeon || []));
            const tabla = (titulo, filas) => filas?.length ? `<h2>${titulo}</h2><div class="fe-scroll"><table class="fe-tabla"><thead><tr><th>#</th><th>Equipo</th><th>Booyah</th><th>Kills</th><th>Puntos</th></tr></thead><tbody>${filas.map((f, i) => `<tr><td>${i + 1}</td><td>${eq(f.nombre)}</td><td>${f.booyahs}</td><td>${f.kills}</td><td><b>${f.puntos}</b></td></tr>`).join('')}</tbody></table></div>` : '';
            caja.innerHTML = `${guardarlo}<div class="fe-acciones">${lista.map(y => `<button type="button" class="fe-btn${y.id === x.id ? ' oro' : ''}" data-historial="${y.id}" aria-pressed="${y.id === x.id}">${esc(y.nombre)}</button>`).join('')}</div>
                ${h.campeon ? `<div class="fe-mvps"><article class="fe-mvp">${logo(h.campeon, true)}<small>CAMPEÓN</small><h3>${esc(h.campeon)}</h3></article></div>` : ''}
                ${tabla('Tabla de la final', h.tabla)}${tabla('Tabla general', h.general)}
                ${h.jugadores?.length ? `<h2>Los más letales</h2><div class="fe-scroll"><table class="fe-tabla"><thead><tr><th>#</th><th>Jugador</th><th>Equipo</th><th>Kills</th><th>Daño</th></tr></thead><tbody>${h.jugadores.map((j, i) => `<tr><td>${i + 1}</td><td>${esc(j.jugador)}</td><td>${eq(j.equipo)}</td><td><b>${j.kills}</b></td><td>${n(j.dano)}</td></tr>`).join('')}</tbody></table></div>` : ''}
                ${h.grupos ? `<h2>Grupos</h2><div class="fe-grupos">${Object.entries(h.grupos).map(([g, l]) => `<div class="fe-grupo"><h3>Grupo ${esc(g)}</h3><ol>${l.map(y => `<li>${eq(y)}</li>`).join('')}</ol></div>`).join('')}</div>` : ''}
                ${admin ? `<div class="fe-acciones"><button type="button" class="fe-btn" data-historial-quitar="${esc(x.nombre)}">Quitar «${esc(x.nombre)}» del historial</button></div>` : ''}`;
        },
        async logos(caja) {
            if (!d.cupo) { caja.innerHTML = vacio('Primero crea el bloque en «Inscripciones y tandas».'); return; }
            const tel = await telefonos(), extra150 = (await rpc('bloque_admin', { p_token: token(), p_cupo: d.cupo.id, p_accion: 'ver', p_payload: {} }).catch(() => ({}))).datos || {}, faltan = equipos().filter(e => !url(e.nombre)).length;
            caja.innerHTML = `<p class="fe-nota">${equipos().length} inscritos · ${faltan} sin logo. El cuadriculado deja ver si el logo trae fondo.</p>
                <div class="fe-acciones"><button type="button" class="fe-btn" data-copiar><i class="fa-solid fa-link"></i> Copiar link de inscripción</button>
                <button type="button" class="fe-btn" data-exportar><i class="fa-solid fa-file-export"></i> Datos para Producción (CSV)</button></div>
                <div id="f150Pend"></div>
                <div id="f150Caja"></div>
                <div class="fe-logos">${[...equipos()].sort((a, b) => a.id - b.id).map((e, n) => `<article class="${url(e.nombre) ? '' : 'sin'}"><div class="fe-muestra">${logo(e.nombre, true)}</div>
                    <h3>${n + 1}. ${esc(e.nombre)}</h3><small data-fondo="${esc(e.id)}">${url(e.nombre) ? 'Revisando fondo…' : 'Falta el logo'}</small>
                    ${(x => x ? `<ul><li>Letras <b>${x.letras === '*' ? 'Todas' : esc(x.letras || '—')}</b></li><li>${esc(x.pais || 'Sin país')}</li>${x.instagram ? `<li><a href="https://instagram.com/${esc(x.instagram)}" target="_blank" rel="noopener">@${esc(x.instagram)}</a></li>` : ''}</ul>` : '')(extra150[e.id])}
                    ${/\d{7}/.test(tel.get(String(e.id)) || '') ? `<ul><li><a href="https://wa.me/${esc(tel.get(String(e.id)).replace(/\D/g, ''))}" target="_blank" rel="noopener">${esc(tel.get(String(e.id)))}</a></li></ul>` : ''}
                    <label class="fe-btn oro fe-subir"><i class="fa-solid fa-upload"></i> ${url(e.nombre) ? 'Cambiar logo' : 'Subir logo'}<input type="file" data-subir="${esc(e.id)}" accept="image/png,image/jpeg,image/webp" hidden></label>
                    <button type="button" class="fe-btn" data-otro="${esc(e.id)}" ${url(e.nombre) ? '' : 'disabled'}>Pedir otro logo</button>
                    <button type="button" class="fe-btn" data-cambiar="${esc(e.id)}"><i class="fa-solid fa-right-left"></i> Reemplazar</button>
                    <button type="button" class="fe-btn rojo" data-quitar="${esc(e.id)}">Cancelar cupo</button></article>`).join('') || vacio('Aún no hay inscritos.')}</div>`;
            await cajaPendientes();
            // los inscritos que entraron por el link VIP, en su propia sección
            const rejilla = [...caja.querySelectorAll('.fe-logos')].pop();
            const suyas = [...rejilla.querySelectorAll(':scope > article')].filter(a => idsVip.has(a.querySelector('[data-quitar]')?.dataset.quitar));
            if (suyas.length) {
                rejilla.insertAdjacentHTML('beforebegin', `<h3>Registro VIP · ${suyas.length}</h3><div class="fe-logos"></div><h3>Registro normal</h3>`);
                rejilla.previousElementSibling.previousElementSibling.append(...suyas);
            }
            await cajaInscripciones();
            equipos().filter(e => url(e.nombre)).forEach(async e => {
                const con = await window.FormatoLogo.tieneFondo(url(e.nombre)), x = caja.querySelector(`[data-fondo="${e.id}"]`);
                if (x) { x.textContent = con === null ? 'No se pudo revisar el fondo' : con ? 'Tiene fondo' : 'Sin fondo'; x.className = con ? 'mal' : 'bien'; }
            });
        },
        async obs(caja) {
            const lista = listasObs();
            caja.innerHTML = `<p class="fe-nota">Logos para la transmisión, separados por grupo de cada fase. Cada ZIP trae los logos por <b>nombre</b> y la lista.</p>
                <div class="fe-acciones"><button type="button" class="fe-btn oro" data-zip="todo"><i class="fa-solid fa-file-zipper"></i> ZIP de todo, por carpetas</button></div>
                <div class="fe-cruces">${lista.map(g => {
                    const faltan = g.equipos.filter(e => !url(e.nombre));
                    return `<article class="fe-cruce"><h3>${g.nombre}</h3><div class="fe-obs">${g.equipos.map(e => `<figure title="${esc(e.nombre)}">${logo(e.nombre)}<figcaption>${esc(e.nombre)}</figcaption></figure>`).join('') || vacio('Sin equipos')}</div>
                        <p class="fe-nota">${g.equipos.length - faltan.length} de ${g.equipos.length} con logo</p>
                        <button type="button" class="fe-btn oro" data-zip="${g.k}" ${g.equipos.length ? '' : 'disabled'}><i class="fa-solid fa-download"></i> ZIP</button></article>`;
                }).join('')}</div>`;
        },
        async bienvenidas(caja) {
            const nombres = nombresBien();
            caja.innerHTML = `<div class="fe-acciones">${[['crazy', 'Crazy Pumas'], ['pumas', 'Pumas Gaming']].map(([k, t]) => `<button type="button" class="fe-btn${marca() === k ? ' oro' : ''}" data-marca-bien="${k}" aria-pressed="${marca() === k}">${t}</button>`).join('')}</div>
                <p class="fe-nota">Marca los equipos: si es uno baja la imagen; si son varios, un ZIP.</p>
                <div class="fe-acciones"><button type="button" class="fe-btn" data-bien-todos="1">Marcar todos</button><button type="button" class="fe-btn" data-bien-todos="">Ninguno</button>
                <button type="button" class="fe-btn oro" id="f150BienBajar" data-bien-bajar disabled>Descargar</button></div>
                <div class="fe-bien"><ul>${nombres.map(x => `<li><label><input type="checkbox" data-bien="${esc(x)}"${marcados.has(x) ? ' checked' : ''}>${logo(x)}<span>${esc(x)}</span></label></li>`).join('') || '<li class="fe-nota">Todavía no hay inscritos: escríbelos abajo.</li>'}</ul>
                <canvas id="f150Muestra" width="1080" height="1350" hidden></canvas></div>
                <label class="fe-bien-extra">Otros equipos (uno por línea)<textarea id="f150Extra" rows="3">${esc(extra)}</textarea></label>`;
            await estadoBien();
        }
    };
    async function pintar(cual, recargar) {
        vista = cual;
        const caja = document.querySelector(`[data-vista150="${cual}"]`);
        if (!caja || !V[cual]) return;
        if (!caja.innerHTML) caja.innerHTML = vacio('Cargando…');
        try { if (recargar || !d) await cargar(); await V[cual](caja); }
        catch (e) { console.error(e); caja.innerHTML = vacio('No se pudo cargar: ' + esc(e.message)); }
    }
    // Lo que cambia inscritos: se vuelve a leer y se refresca también la parte de grupos y tablas
    async function releer() { await pintar(vista, true); $('beRefrescar').click(); }
    const staff = (accion, payload = {}) => rpc('bloque_admin', { p_token: token(), p_cupo: d.cupo.id, p_accion: accion, p_payload: payload });
    const horaLocal = iso => { if (!iso) return ''; const f = new Date(iso); return new Date(f - f.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
    let idsVip = new Set();
    const privado = (accion, payload = {}) => rpc('bloque_privado_admin', { p_token: token(), p_cupo: d.cupo.id, p_accion: accion, p_payload: payload });
    /* Los que se anotaron por el link de registro y esperan tu sí */
    async function cajaPendientes() {
        idsVip = new Set();
        const caja = document.querySelector('[data-vista150="logos"] #f150Pend');
        if (!caja) return;
        let lista, todas;
        try { todas = (await privado('ver')).solicitudes || []; lista = todas.filter(s => s.estado === 'pendiente'); }
        catch (e) { caja.innerHTML = `<p class="fe-nota">No se pudieron leer las solicitudes: ${esc(e.message)}</p>`; return; }
        await buscarLogos(lista.map(s => s.equipo));
        const tarjeta = s => `<article class="${url(s.equipo) ? '' : 'sin'}"><div class="fe-muestra">${logo(s.equipo, true)}</div><h3>${esc(s.equipo)}</h3><small data-pend-fondo="${esc(s.id)}">${url(s.equipo) ? 'Revisando fondo…' : 'Falta el logo'}</small>
                <ul><li>Letras <b>${s.letras === '*' ? 'Todas' : esc(s.letras || '—')}</b></li><li>${esc(s.pais || 'Sin país')}</li>${s.instagram ? `<li><a href="https://instagram.com/${esc(s.instagram)}" target="_blank" rel="noopener">@${esc(s.instagram)}</a></li>` : ''}<li>${esc(s.telefono)}</li></ul>
                ${s.nota ? `<p class="fe-nota">⚠ ${esc(s.nota)}</p>` : ''}
                <button type="button" class="fe-btn oro" data-pend="aprobar" data-id="${esc(s.id)}">Aprobar</button>
                <button type="button" class="fe-btn rojo" data-pend="negar" data-id="${esc(s.id)}">Negar</button></article>`;
        const seccion = (titulo, l) => l.length ? `<h2>${titulo} · ${l.length}</h2><div class="fe-logos">${l.map(tarjeta).join('')}</div>` : '';
        const vips = lista.filter(s => s.vip), resto = lista.filter(s => !s.vip);
        caja.innerHTML = `${seccion('Registro VIP · por aprobar', vips)}${seccion('Por aprobar', resto)}${lista.length ? '' : '<p class="fe-nota">Nadie pendiente. Toca «Revisar equipos» si esperas a alguien.</p>'}<h2>Inscritos</h2>`;
        idsVip = new Set(todas.filter(s => s.vip && s.registro).map(s => String(s.registro)));
        lista.filter(s => url(s.equipo)).forEach(async s => {
            const con = await window.FormatoLogo.tieneFondo(url(s.equipo)), x = caja.querySelector(`[data-pend-fondo="${s.id}"]`);
            if (x) { x.textContent = con === null ? 'No se pudo revisar el fondo' : con ? 'Tiene fondo' : 'Sin fondo'; x.className = con ? 'mal' : 'bien'; }
        });
    }
    /* Inscripciones, hora de apertura, link del grupo, tandas, staff y VIP, y los bloqueados */
    async function cajaInscripciones() {
        const caja = document.querySelector('[data-vista150="logos"] #f150Caja');
        if (!caja) return;
        const [x, tandas] = await Promise.all([staff('ver').catch(e => ({ error: e.message })), rpc('bloque_tandas').catch(() => ({}))]);
        const abiertos = tandas?.[d.cupo.id];
        caja.innerHTML = `<details class="fe-vetos" open><summary><i class="fa-solid fa-crown"></i> Inscripciones, staff y VIP</summary>
            ${x.error ? `<p class="fe-nota">No se pudo leer: ${esc(x.error)}</p>` : ''}
            <form id="f150Abre"><label>Las inscripciones abren a las (vacío = ya)<input id="f150AbreHora" type="datetime-local" value="${horaLocal(x.abre)}"></label><button class="fe-btn" type="submit">Guardar hora</button></form>
            <form id="f150Grupo"><label>Link del grupo de WhatsApp (el que reciben al inscribirse)<input id="f150GrupoUrl" type="url" required value="${esc(x.link || '')}" placeholder="https://chat.whatsapp.com/..."></label><button class="fe-btn" type="submit">Cambiar link</button></form>
            <div class="fe-acciones"><span>${abiertos == null ? 'Link público: abiertos los 120 cupos' : `Link público: quedan ${Math.max(0, abiertos - equipos().length)} de esta tanda`} · ${equipos().length} / 120 inscritos</span>
            <label>Abrir <input id="f150TandaN" type="number" min="1" max="120" value="15"></label>
            <button type="button" class="fe-btn oro" data-tanda150="abrir">Abrir tanda</button><button type="button" class="fe-btn" data-tanda150="cerrar">Cerrar por ahora</button><button type="button" class="fe-btn" data-tanda150="todos">Abrir todos</button></div>
            <form id="f150Agregar"><label>Equipos asegurados por staff o VIP (uno por línea)<textarea id="f150Nombres" rows="4"></textarea></label><button type="submit" class="fe-btn oro">Anotar equipos</button></form></details>
            <details class="fe-vetos"><summary>Bloqueados por bajo rendimiento (${x.vetos?.length || 0})</summary>
            <p class="fe-nota">No pueden inscribirse con el link público. Si invitas a uno, anótalo desde aquí.</p>
            <ul>${(x.vetos || []).map(v => `<li><b>${esc(v.nombre)}</b> <button type="button" class="fe-btn" data-desvetar="${esc(v.clave)}">Quitar</button></li>`).join('')}</ul>
            <label>Bloquear equipos (uno por línea)<textarea id="f150Vetar" rows="3"></textarea></label>
            <div class="fe-acciones"><button type="button" class="fe-btn oro" data-vetar><i class="fa-solid fa-ban"></i> Bloquear</button><button type="button" class="fe-btn" data-vetar-tabla>Bloquear los que no pasaron la primera fase</button></div></details>`;
    }
    async function vetar(nombres) {
        if (!nombres.length) return aviso('Escribe al menos un equipo.');
        if (!confirm(`Bloquear en los próximos registros a:\n\n${nombres.join('\n')}`)) return;
        await staff('vetar', { nombres }); await cajaInscripciones(); aviso(`${nombres.length} equipos bloqueados.`);
    }

    document.addEventListener('f150:pestana', e => { aviso(''); pintar(e.detail, true); });
    $('beEvento').addEventListener('change', () => { if (V[vista]) setTimeout(() => pintar(vista, true), 0); });
    const zona = $('f150Vistas');
    zona.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        const caja = () => document.querySelector(`[data-vista150="${vista}"]`);
        try {
            if (b.dataset.historial) { verHist = +b.dataset.historial; await V.historial(caja()); }
            else if (b.hasAttribute('data-historial-guardar')) { b.disabled = true; await guardarHistorial(); await V.historial(caja()); }
            else if (b.dataset.historialQuitar) {
                if (!confirm(`¿Quitar «${b.dataset.historialQuitar}» del historial? No se puede deshacer.`)) return;
                await rpc('formato_especial_historial_guardar', { p_token: token(), p_nombre: b.dataset.historialQuitar });
                verHist = null; await V.historial(caja());
            }
            else if (b.hasAttribute('data-copiar')) { await navigator.clipboard.writeText(new URL('bloque.html', location.href).href); aviso('Link copiado.'); }
            else if (b.hasAttribute('data-exportar')) await exportar();
            else if (b.dataset.pend) {
                if (b.dataset.pend === 'negar' && !confirm('¿Negar este equipo?')) return;
                b.disabled = true;
                try { await privado(b.dataset.pend, { id: b.dataset.id }); } finally { b.disabled = false; }
                await releer(); aviso(b.dataset.pend === 'aprobar' ? 'Equipo aprobado.' : 'Solicitud negada.');
            }
            else if (b.dataset.quitar) {
                const q = porId(b.dataset.quitar);
                if (!confirm(`¿Cancelar el cupo de «${q?.nombre}»?${d.datos?.fases?.f1 ? ' Ya hay sorteo: las tablas quedarán con un hueco.' : ''}`)) return;
                await rpc('ent_admin_quitar', { p_token: token(), p_cupo: b.dataset.quitar }); await releer(); aviso('Cupo cancelado.');
            }
            else if (b.dataset.tanda150) {
                const dentro = equipos().length, num = Math.max(1, Math.floor(+$('f150TandaN').value || 15));
                await rpc('bloque_tanda_guardar', { p_token: token(), p_cupo: d.cupo.id, p_abiertos: b.dataset.tanda150 === 'abrir' ? Math.min(120, dentro + num) : b.dataset.tanda150 === 'cerrar' ? dentro : null });
                await cajaInscripciones(); aviso('Tanda guardada.');
            }
            else if (b.dataset.desvetar) { await staff('desvetar', { clave: b.dataset.desvetar }); await cajaInscripciones(); }
            else if (b.hasAttribute('data-vetar')) await vetar($('f150Vetar').value.split('\n').map(x => x.trim()).filter(Boolean));
            else if (b.hasAttribute('data-vetar-tabla')) {
                const pasan = d.datos?.fases?.f1?.oficial?.directos;
                if (!pasan) return aviso('Primero confirma la primera fase en Tablas.');
                const dentro = new Set(pasan.map(String));
                await vetar(equipos().filter(e => !dentro.has(String(e.id))).map(e => e.nombre));
            }
            else if (b.dataset.otro) {
                const q = porId(b.dataset.otro);
                if (!confirm(`¿Quitar el logo de «${q.nombre}» para que suba otro?`)) return;
                await rpc('admin_logos_obs_borrar', { p_token: token(), p_portal: 'entrenamientos', p_nombre: q.nombre });
                delete logos[q.nombre]; await pintar('logos', true); aviso('Logo quitado.');
            }
            else if (b.dataset.cambiar) {
                const q = porId(b.dataset.cambiar), nuevo = (prompt(`«${q.nombre}» cancela. ¿Qué equipo entra? Toma su mismo grupo y puesto.`) || '').trim();
                if (!nuevo) return;
                await staff('reemplazar', { registro: q.id, nombre: nuevo }); await releer(); aviso(`Entró «${nuevo}» en el puesto de «${q.nombre}».`);
            }
            else if (b.dataset.zip) { b.disabled = true; try { await bajarZip(b.dataset.zip); } finally { b.disabled = false; } }
            else if (b.dataset.marcaBien) { localStorage.setItem('feMarca', b.dataset.marcaBien); await V.bienvenidas(caja()); }
            else if (b.dataset.bienTodos !== undefined) { marcados.clear(); if (b.dataset.bienTodos) nombresBien().forEach(x => marcados.add(x)); await V.bienvenidas(caja()); }
            else if (b.hasAttribute('data-bien-bajar')) { b.disabled = true; try { await bajarBien(nombresBien().filter(x => marcados.has(x))); } finally { b.disabled = false; } }
        } catch (err) { aviso(err.message); }
    });
    zona.addEventListener('change', async e => {
        const t = e.target;
        try {
            if (t.dataset.bien !== undefined) { t.checked ? marcados.add(t.dataset.bien) : marcados.delete(t.dataset.bien); await estadoBien(); }
            else if (t.id === 'f150Extra') { extra = t.value; await V.bienvenidas(document.querySelector('[data-vista150="bienvenidas"]')); }
            else if (t.dataset.subir && t.files[0]) {
                const q = porId(t.dataset.subir);
                aviso('Subiendo logo…');
                await window.FormatoLogo.subir(P.db(), { p_token: token(), p_portal: 'entrenamientos', p_equipo: q.nombre }, t.files[0], 'admin_logo_autorizar');
                delete logos[q.nombre]; await pintar('logos', true); aviso(`Logo de ${q.nombre} actualizado.`);
            }
        } catch (err) { aviso(err.message); }
    });
    zona.addEventListener('submit', async e => {
        if (e.target.id === 'f150Abre' || e.target.id === 'f150Grupo') {
            e.preventDefault();
            try {
                if (e.target.id === 'f150Abre') await staff('abre', { abre: $('f150AbreHora').value ? new Date($('f150AbreHora').value).toISOString() : null });
                else await staff('link', { link: $('f150GrupoUrl').value.trim() });
                await cajaInscripciones(); aviso('Guardado.');
            } catch (err) { aviso(err.message); }
            return;
        }
        if (e.target.id !== 'f150Agregar') return;
        e.preventDefault();
        const nombres = $('f150Nombres').value.split('\n').map(x => x.trim()).filter(Boolean);
        if (equipos().length + nombres.length > 120) return aviso(`Solo quedan ${120 - equipos().length} cupos.`);
        const boton = e.target.querySelector('button'); boton.disabled = true;
        const fallos = [];
        for (const x of nombres) {
            try { await rpc('ent_admin_agregar', { p_token: token(), p_id: d.cupo.id, p_equipo: x }); }
            catch (err) { fallos.push(`${x}: ${err.message}`); }
        }
        await releer(); aviso(fallos.join(' · ') || 'Equipos anotados.');
    });
})();
