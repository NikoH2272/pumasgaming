/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Página del bloque especial A×B×C (Crazy Pumas): sorteo en video, horarios, tablas, MVP,
   escuadra destacada de cada bloque y logos. El staff ve además los controles (sql/291). */
(function () {
    'use strict';
    const P = window.PumasPortal, T = window.FormatoTablas, esc = P.escaparHtml;
    const $ = id => document.getElementById(id);
    const LINK = 'https://pumasgaming.com/entrenamientos/formato-inscripcion.html';
    const L = window.FormatoLogo;
    const ZONAS = [['COL', 'America/Bogota'], ['MX', 'America/Mexico_City'], ['ARG', 'America/Argentina/Buenos_Aires']];
    let E = null, admin = false, video = null, vista = 'sorteo', vipAbierto = false, origen = null, salaViva = null, vivoDesde = null, tipoTabla = null, verHist = null, bienExtra = '';
    const bienSel = new Set();                         // equipos marcados para su bienvenida

    const rpc = async (n, a) => { const { data, error } = await P.db().rpc(n, a); if (error) throw new Error(error.message); return data; };
    const aviso = t => { $('feAviso').textContent = t || ''; };
    const equipos = () => E.equipos;
    const grupos = () => T.repartir(equipos(), E.datos.grupos, E.cupo.cupos_totales);
    const logoUrl = nombre => E.logos[nombre] || '';
    // logos.proyectn.com no deja dibujar en un lienzo: para el video se piden por la ruta propia de proyectn
    const paraVideo = url => {
        const m = /^https:\/\/logos\.proyectn\.com\/((?:equipos|cupos)\/.+\.webp)$/.exec(url);
        return m ? (/(^|\.)proyectn\.com$/.test(location.hostname) ? '' : 'https://proyectn.com') + '/api/logos-obs/archivo?k=' + encodeURIComponent(m[1]) : url;
    };
    const logo = (nombre, grande) => logoUrl(nombre) ? `<img class="fe-logo${grande ? ' gr' : ''}" src="${esc(logoUrl(nombre))}" alt="" loading="lazy">` : `<i class="fe-logo fe-sin${grande ? ' gr' : ''}">${esc(String(nombre || '?').trim().slice(0, 2).toUpperCase())}</i>`;
    const eq = nombre => `<span class="fe-eq">${logo(nombre)}<span>${esc(nombre)}</span></span>`;
    const horas = iso => ZONAS.map(([l, z]) => `<span><b>${new Intl.DateTimeFormat('es', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))}</b> ${l}</span>`).join('');
    const nombreGrupoDe = () => { const m = new Map(), g = grupos(); T.GRUPOS.forEach(k => g[k].forEach(e => e && m.set(String(e.id), k))); return m; };

    /* ---------------- Datos ---------------- */
    async function cargar(cupo) {
        const d = await rpc('formato_especial_ver', { p_cupo: cupo || null });
        E = { cupo: d.cupo, equipos: d.equipos || [], datos: d.datos || {}, cupos: d.cupos || [], logos: {}, bloques: null };
        E.f = T.usar(E.datos.formato || (E.cupo?.cupos_totales === 28 ? 'abcd' : 'abc'));
        if (!E.cupo) return;
        if (E.equipos.length) {
            try {
                const r = await rpc('salas_logos', { p_seccion: 'crazy', p_nombres: E.equipos.map(e => e.nombre) });
                Object.entries(r.logos || {}).forEach(([n, l]) => { if (l && l.url) E.logos[n] = l.url; });
            } catch (_) { /* sin logos se ven las iniciales */ }
        }
    }
    const objeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
    const igual = (a, b) => a === b || (a !== null && b !== null && typeof a === 'object' && typeof b === 'object'
        && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => k in b && igual(a[k], b[k])));
    function mezclar(antes, nuevo, actual) {
        if (igual(antes, nuevo)) return actual;
        if (!objeto(antes) || !objeto(nuevo) || !objeto(actual)) return nuevo;
        const r = {};
        new Set([...Object.keys(actual), ...Object.keys(nuevo)]).forEach(k => {
            if (k in nuevo) { const v = mezclar(antes[k], nuevo[k], actual[k]); if (v !== undefined) r[k] = v; }
            else if (!(k in antes)) r[k] = actual[k];
        });
        return r;
    }
    async function guardar(datos, texto) {
        // solo se guarda lo que se cambió en esta página: lo demás queda como está en la base
        datos = mezclar(E.datos, datos, (await rpc('formato_especial_ver', { p_cupo: E.cupo.id })).datos || {});
        await rpc('formato_especial_guardar', { p_token: P.sesion()?.token, p_cupo: E.cupo.id, p_datos: datos });
        E.datos = datos; E.bloques = null; aviso(texto || 'Guardado.'); pintar();
    }

    // Resultados y estadísticas de cada cruce que ya tenga su entreno elegido
    async function estadisticas(sesion, filas) {
        await P.cargarKit('completos.js');
        const C = window.PumasCompletos, db = P.db(), de = T.resolver(equipos(), E.datos.alias), nombre = n => de(n)?.nombre || n;
        const stats = await C.traerTodo(() => db.from('stats_jugadores').select('*').eq('portal', 'entrenamientos').eq('sesion_id', sesion).order('id'));
        const propias = T.sinRepetir(stats.filter(j => de(j.equipo)).map(j => ({ ...j, equipo: nombre(j.equipo) })), j => [j.sala, j.equipo, j.account_id || j.jugador].join('|'));
        if (!propias.length) return { jugadores: [], escuadra: null };
        const x = C.calcular(C.salasDesdeBD(propias), puntosLog(filas.map(f => ({ ...f, equipo_nombre: nombre(f.equipo_nombre) }))));
        // foto por defecto del jugador: el personaje de la habilidad activa que más llevó
        const HAB_EXTRA = { 4706: 'Maro', 5506: 'Dimitri', 6706: 'Thiva' }, veces = new Map();
        propias.forEach(j => { const h = C.habilidadDe(j); if (!h) return; const k = claveJugador(j), v = veces.get(k) || {}; v[h.activa] = (v[h.activa] || 0) + 1; veces.set(k, v); });
        x.jugadores.forEach(j => {
            const id = Object.entries(veces.get(claveJugador(j)) || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
            j.foto = id ? C.fotoHabilidad(id) || (HAB_EXTRA[id] ? `../imagenes/personajes/${HAB_EXTRA[id]}.png` : '') : '';
        });
        return { jugadores: x.jugadores.sort((a, b) => b.kills - a.kills || b.dano - a.dano || b.headshots - a.headshots), escuadra: x.escuadra };
    }
    const claveJugador = j => T.norm(j.jugador) + '|' + T.norm(j.equipo);
    const claveFoto = j => 'feFotoMvp:' + claveJugador(j);
    // La foto que subes para un MVP queda en este equipo, achicada para que quepa en el navegador
    async function guardarFotoMvp(clave, archivo) {
        const img = await createImageBitmap(archivo), k = Math.min(1, 900 / Math.max(img.width, img.height));
        const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        localStorage.setItem(clave, c.toDataURL('image/webp', .9));
    }
    async function bloques() {
        if (E.bloques) return E.bloques;
        await P.cargarKit('completos.js');
        const C = window.PumasCompletos, db = P.db();
        E.bloques = await Promise.all(T.CRUCES.map(async c => {
            const sesion = E.datos.horarios?.[c.k]?.sesion;
            if (!sesion) return { ...c, filas: [], jugadores: [], escuadra: null };
            const r = await db.from('salas_resultados').select('equipo_nombre,numero_sala,kill_score,rank_score,total_score,es_booyah').eq('sesion_id', sesion).limit(2000);
            if (r.error) throw r.error;
            // todo con el nombre de la inscripción: así alias, logos, MVP y escuadra hablan del mismo equipo
            const de = T.resolver(equipos(), E.datos.alias), nombre = n => de(n)?.nombre || n;
            const filas = T.sinRepetir(r.data, f => f.numero_sala + '|' + T.norm(nombre(f.equipo_nombre)));
            const { jugadores, escuadra } = await estadisticas(sesion, filas);
            const g = grupos(), juegan = new Set(c.grupos.flatMap(k => g[k]).filter(Boolean).map(e => e.nombre));
            const deOtroGrupo = [...new Set(filas.map(f => de(f.equipo_nombre)?.nombre).filter(n => n && !juegan.has(n)))];
            return { ...c, filas, jugadores, escuadra, deOtroGrupo };
        }));
        return E.bloques;
    }
    /* Salas en vivo: mientras un cruce no tenga su resultado guardado, sus tablas y destacados salen de la sala */
    const TABLA_SALAS = 'salas_resultados';
    let creando = false;
    const EN_VIVO = ['tablas', 'destacados'];
    async function leerVivo() {
        try {
            const r = await rpc('salas_vivo_ver', { p_seccion: 'crazy', p_desde: vivoDesde });
            if (r?.igual) return false;
            const antes = vivoDesde;
            salaViva = r?.datos || null; vivoDesde = r?.desde || null;
            return antes !== vivoDesde;
        } catch (_) { return false; }          // sin conexión se deja lo último que llegó
    }
    async function bloquesVivos() {
        const lista = await bloques(), x = salaViva && T.vivo(salaViva, equipos(), grupos(), E.datos.alias);
        return x ? lista.map(b => b.k === x.k && !E.datos.horarios?.[b.k]?.sesion ? { ...b, ...x, nombre: b.nombre, vivo: true } : b) : lista;
    }
    const chapaVivo = bl => bl.filter(b => b.vivo).map(b => `<p class="fe-envivo">En vivo · ${b.nombre} · ${b.salas} sala${b.salas === 1 ? '' : 's'} · se actualiza solo</p>`).join('');
    setInterval(async () => {
        if (document.hidden || !E?.cupo || !EN_VIVO.includes(vista)) return;
        const caja = $('feCaja');
        if (caja.contains(document.activeElement) && /^(SELECT|INPUT)$/.test(document.activeElement.tagName)) return;
        if (!await leerVivo() || !EN_VIVO.includes(vista)) return;
        caja.classList.add('fe-quieto');       // al refrescar no se repiten las animaciones
        await V[vista](caja);
    }, 10000);

    // La final a Booyah de Oro: tabla de la final y el campeón (el que marcó el staff o el que sale del resultado)
    async function filasDe(sesion) {
        const r = await P.db().from(TABLA_SALAS).select('equipo_nombre,numero_sala,kill_score,rank_score,total_score,es_booyah').eq('sesion_id', sesion).limit(2000);
        if (r.error) throw r.error;
        const de = T.resolver(equipos(), E.datos.alias);
        return T.sinRepetir(r.data, f => f.numero_sala + '|' + T.norm(de(f.equipo_nombre)?.nombre || f.equipo_nombre));
    }
    const inscrito = f => equipos().find(e => String(e.id) === String(f.id));
    /* Repechaje (solo A×B×C×D): del 11 al 22 de la general juegan sus salas desde cero y pasan 5 */
    async function repechaje() {
        const R = E.f.repechaje;
        if (!R) return null;
        const x = E.datos.repechaje || {}, bl = await bloquesVivos(), cerrado = bl.every(b => b.filas.length);
        const general = T.tabla(equipos(), bl.flatMap(b => b.filas), E.datos.alias).filas;
        const juegan = cerrado ? general.slice(R.directos, R.directos + R.juegan).map(inscrito) : [];
        let filas = x.sesion ? await filasDe(x.sesion) : [];
        const listo = cerrado && filas.some(f => f.numero_sala >= R.salas);     // solo lo guardado cierra el repechaje
        // mientras no tenga resultado guardado, la tabla sale de la sala en vivo; solo con todos los cruces guardados
        const enSala = !x.sesion && juegan.length && T.CRUCES.every(c => E.datos.horarios?.[c.k]?.sesion)
            ? T.vivoRepechaje(salaViva, juegan, equipos(), E.datos.alias) : null;
        if (enSala) filas = enSala.filas;
        return { ...x, cerrado, juegan, filas, listo, vivo: !!enSala, salas: enSala?.salas, directos: cerrado ? general.slice(0, R.directos).map(inscrito) : [],
            tabla: juegan.length ? T.tabla(juegan, filas, E.datos.alias).filas : [] };
    }
    const letrasDe = lista => { const antes = {}; cruces().forEach(c => Object.entries(c.letra).forEach(([id, l]) => { antes[id] = antes[id] || l; })); return T.letras(lista, antes); };
    async function final() {
        const x = E.datos.final || {};
        let filas = [], sinDatos = true, tablaFinal = [], campeon = null, sala = null;
        if (x.sesion) {
            const r = await P.db().from('salas_resultados').select('equipo_nombre,numero_sala,kill_score,rank_score,total_score,es_booyah').eq('sesion_id', x.sesion).limit(2000);
            if (r.error) throw r.error;
            const de = T.resolver(equipos(), E.datos.alias);
            filas = T.sinRepetir(r.data, f => f.numero_sala + '|' + T.norm(de(f.equipo_nombre)?.nombre || f.equipo_nombre));
            tablaFinal = T.tabla(equipos(), filas, E.datos.alias).filas.filter(f => f.salas);
            const auto = T.booyahOro(equipos(), filas, E.datos.alias, x.meta);
            if (auto) { campeon = auto.equipo.id; sala = auto.sala; }
            sinDatos = !filas.length;
        }
        if (x.campeon) { campeon = x.campeon; sala = null; }
        const primero = f => String(f.id) === String(campeon);
        tablaFinal = [...tablaFinal.filter(primero), ...tablaFinal.filter(f => !primero(f))];
        return { ...x, filas, sinDatos, sala, tabla: tablaFinal, campeon: tablaFinal.find(f => String(f.id) === String(campeon)) || equipos().find(e => String(e.id) === String(campeon)) || null };
    }
    async function finalConJugadores() {
        const f = await final();
        const jugadores = E.datos.final?.sesion ? (await estadisticas(E.datos.final.sesion, f.filas)).jugadores : [];
        return { ...f, jugadores, pasan: await cruceFinal() };
    }
    function puntosLog(filas) {
        const m = new Map();
        filas.forEach(f => {
            const r = m.get(T.norm(f.equipo_nombre)) || { name: f.equipo_nombre, salasPuntos: {} };
            r.salasPuntos[f.numero_sala - 1] = (r.salasPuntos[f.numero_sala - 1] || 0) + f.total_score;
            m.set(T.norm(f.equipo_nombre), r);
        });
        return [...m.values()];
    }

    function tarjetaRepechaje(r, sesiones, local) {
        const R = E.f.repechaje, letra = letrasDe(r.juegan);
        return `<article class="fe-cruce fe-repe"><h3>Repechaje</h3><p class="fe-estado${r.listo ? ' fin' : ''}">${r.listo ? 'Finalizado' : 'Pendiente'}</p>
            <div class="fe-horas">${r.fecha ? `<small>${esc(new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(r.fecha)))}</small>${horas(r.fecha)}` : '<small>Horario por confirmar</small>'}</div>
            <p class="fe-nota">${R.juegan} equipos · ${R.salas} salas · pasan ${R.pasan} a la final.</p>
            ${r.juegan.length ? `<ul>${r.juegan.map(e => `<li>${eq(e.nombre)}<b class="fe-letra" title="Letra que usa">${esc(letra[e.id] || '?')}</b></li>`).join('')}</ul>
                ${admin ? `<button type="button" class="fe-btn oro" data-copiar="${esc(`*LISTA REPECHAJE · ${E.cupo.titulo.toUpperCase()}*\n\n${cuandoDe(r.fecha)}\n\n${r.juegan.map((e, i) => `${i + 1}. ${e.nombre} → ${letra[e.id] ? 'Letra *' + letra[e.id] + '*' : 'letra por confirmar'}`).join('\n')}\n\n🎮 ${R.salas} salas · pasan ${R.pasan} a la final.\n⚠️ Cada equipo usa la letra indicada.\n⏰ Estar en sala antes de la hora.`)}"><i class="fa-solid fa-list-ol"></i> Copiar lista del repechaje</button>` : ''}` : ''}
            ${admin ? `<label>Fecha y hora (tu hora)<input type="datetime-local" id="feRepFecha" value="${local(r.fecha)}"></label>
                <label>Resultado del repechaje<select id="feRepSesion"><option value="">Sin cargar</option>${sesiones.map(s => `<option value="${esc(s.id)}"${String(s.id) === String(r.sesion) ? ' selected' : ''}>${esc(s.titulo)} · ${esc(new Date(s.fecha).toLocaleDateString('es'))}</option>`).join('')}</select></label>` : ''}
        </article>`;
    }
    function tarjetaFinal(f, sesiones, local, pasan) {
        return `<article class="fe-cruce fe-final"><h3><i class="fa-solid fa-trophy"></i> Final · Booyah de Oro</h3>
            <div class="fe-horas">${f.fecha ? `<small>${esc(new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(f.fecha)))}</small>${horas(f.fecha)}` : '<small>Fecha por confirmar</small>'}</div>
            <p class="fe-nota">${f.meta ? `Con ${f.meta} puntos se activa el Booyah de Oro: gana quien haga booyah después de llegar a la meta.` : 'Gana quien haga el Booyah de Oro.'}</p>
            ${pasan ? `<ul>${pasan.lados[0].equipos.map(e => `<li>${eq(e.nombre)}<b class="fe-letra" title="Letra que usa">${esc(pasan.letra[e.id] || '?')}</b></li>`).join('')}</ul>
                ${admin ? `<button type="button" class="fe-btn oro" data-copiar="${esc(`*${E.cupo.titulo.toUpperCase()}*\n\n${textoFinal(pasan, f)}\n\n⚠️ Cada equipo usa la letra indicada.`)}"><i class="fa-solid fa-copy"></i> Copiar texto de la final</button>` : ''}`
                : E.datos.clasifican ? `<p class="fe-nota">Los ${E.datos.clasifican} que pasan salen aquí cuando estén los tres resultados.</p>` : ''}
            ${f.campeon ? `<p class="fe-campeon">Campeón: ${eq(f.campeon.nombre)}</p>` : ''}
            ${admin ? `<label>Fecha y hora (tu hora)<input type="datetime-local" id="feFinalFecha" value="${local(f.fecha)}"></label>
                <label>Meta del Booyah de Oro (puntos)<input type="number" id="feFinalMeta" min="1" max="9999" value="${f.meta || ''}"></label>
                <label>Resultado de la final<select id="feFinalSesion"><option value="">Sin cargar</option>${sesiones.map(s => `<option value="${esc(s.id)}"${s.id === f.sesion ? ' selected' : ''}>${esc(s.titulo)} · ${esc(new Date(s.fecha).toLocaleDateString('es'))}</option>`).join('')}</select></label>
                <label>Campeón<select id="feFinalCampeon"><option value="">Automático, según el resultado</option>${equipos().map(e => `<option value="${e.id}"${String(e.id) === String(E.datos.final?.campeon) ? ' selected' : ''}>${esc(e.nombre)}</option>`).join('')}</select></label>` : ''}
        </article>`;
    }

    /* Los 15 con más kills de la final: del resultado guardado o, mientras, de la sala en vivo */
    let letalesDe = null;
    async function topFinal(f, juegan, enVivo) {
        let lista = [];
        if (f.sesion) {
            if (letalesDe?.sesion !== f.sesion) letalesDe = { sesion: f.sesion, j: (await estadisticas(f.sesion, f.filas)).jugadores };
            lista = letalesDe.j;
        } else if (enVivo) {
            const de = T.resolver(equipos(), E.datos.alias), pasan = new Set(juegan.map(e => String(e.id)));
            lista = (salaViva.jugadores || []).filter(j => pasan.has(String(de(j.equipo)?.id)))
                .map(j => ({ jugador: j.nombre, equipo: de(j.equipo).nombre, kills: j.k || 0, dano: j.dano || 0 }));
        }
        const top = [...lista].sort((a, b) => b.kills - a.kills || b.dano - a.dano).slice(0, 15);
        return top.length ? `<h2>Top ${top.length} letales de la final</h2><div class="fe-scroll"><table class="fe-tabla fe-letales"><thead><tr><th>#</th><th>Jugador</th><th>Kills</th><th>Daño</th></tr></thead><tbody>${top.map((j, i) =>
            `<tr><td>${i + 1}</td><td><b>${esc(j.jugador)}</b><small class="fe-de">${esc(j.equipo)}</small></td><td><b>${j.kills}</b></td><td>${Math.round(j.dano || 0).toLocaleString('es')}</td></tr>`).join('')}</tbody></table></div>` : '';
    }
    /* Tabla de la final: con el resultado elegido en Horarios o, mientras, con la sala en vivo */
    async function tablaDeFinal(gr) {
        const pasan = await cruceFinal();
        if (!pasan) return `<h2>Final · Booyah de Oro</h2><p class="fe-nota">Sale cuando estén ${E.f.repechaje ? 'los resultados de los cruces y del repechaje' : 'los tres resultados y cuántos pasan'}.</p>`;
        const f = await final(), juegan = pasan.lados[0].equipos;
        // una sala en vivo es la final si sigue transmitiendo o llegó desde una hora antes de la cita
        const esFinal = salaViva && (salaViva.enVivo || (f.fecha && Date.parse(vivoDesde) >= Date.parse(f.fecha) - 36e5));
        const x = !f.sesion && esFinal ? T.vivoFinal(salaViva, juegan, equipos(), E.datos.alias) : null;
        const filas = f.sesion ? f.filas : x?.filas || [];
        let lista = T.tabla(juegan, filas, E.datos.alias).filas;
        const gana = f.campeon?.id ?? (filas.length ? T.booyahOro(juegan, filas, E.datos.alias, f.meta)?.equipo.id : null);
        lista = [...lista.filter(e => String(e.id) === String(gana)), ...lista.filter(e => String(e.id) !== String(gana))];
        const antes = filas.length ? sinUltima(filas) : [];
        const chip = e => String(e.id) === String(gana) ? '<span class="fe-oro campeon">Campeón</span>'
            : f.meta && e.puntos >= f.meta ? '<span class="fe-oro">Por Booyah</span>' : '';
        return `${x && salaViva.enVivo ? `<p class="fe-envivo">En vivo · Final · ${x.salas} sala${x.salas === 1 ? '' : 's'} · se actualiza solo</p>` : ''}<h2>Final · ${juegan.length} equipos</h2>
            <p class="fe-nota">${f.meta ? `Meta ${f.meta} puntos: desde ahí, el primer Booyah gana.` : 'Gana el Booyah de Oro.'}${filas.length ? '' : ' Todavía sin salas.'}</p>
            ${tablaHTML(lista, null, antes.length ? T.tabla(juegan, antes, E.datos.alias).filas : null, 0, chip)}${await topFinal(f, juegan, !!x)}`;
    }

    /* ---------------- Vistas ---------------- */
    const vacio = t => `<p class="fe-vacio">${t}</p>`;
    // lo de antes de la última sala jugada: contra eso se marca quién sube o baja
    const sinUltima = filas => { const m = Math.max(...filas.map(f => f.numero_sala)); return filas.filter(f => f.numero_sala < m); };
    const flecha = (antes, i) => {
        if (!antes) return '';
        const d = antes - 1 - i;
        return d > 0 ? `<i class="fe-mov sube" title="Sube ${d}">▲${d}</i>` : d < 0 ? `<i class="fe-mov baja" title="Baja ${-d}">▼${-d}</i>` : '<i class="fe-mov" title="Igual">=</i>';
    };
    // Cómo va cada equipo en la sala que se está jugando: cuántos le quedan vivos
    function estadoSala() {
        if (!salaViva?.enVivo) return new Map();
        const de = T.resolver(equipos(), E.datos.alias);
        return new Map((salaViva.actual?.equipos || []).filter(x => de(x.nombre) && x.vivos != null)
            .map(x => [String(de(x.nombre).id), { vivos: x.vivos, de: Math.max(x.jugadores?.length || 4, x.vivos) }]));
    }
    const vida = x => !x ? '' : x.vivos
        ? `<span class="fe-vida">${Array.from({ length: x.de }, (_, i) => `<i class="${i < x.vivos ? 'on' : ''}"></i>`).join('')} ${x.vivos} vivo${x.vivos === 1 ? '' : 's'}</span>`
        : '<span class="fe-vida fuera">Eliminado</span>';
    function tablaHTML(filas, conGrupo, previas, corte = 0, chip = () => '', vivas = true) {   // corte: cuántos pasan
        const antes = previas && new Map(previas.map((f, i) => [String(f.id), i + 1])), estado = vivas ? estadoSala() : new Map();
        const [pasa, repe] = Array.isArray(corte) ? corte : [corte, corte];      // [directos, hasta dónde va el repechaje]
        return `<div class="fe-scroll"><table class="fe-tabla"><thead><tr><th>#</th><th>Equipo</th>${conGrupo ? '<th class="fe-gr">Grupo</th>' : ''}<th>Salas</th><th>Booyah</th><th>Kills</th><th>Puntos</th></tr></thead><tbody>${filas.map((f, i) =>
            `<tr${pasa ? ` class="${i < pasa ? 'pasa' : i < repe ? 'repe' : 'fuera'}${i === pasa - 1 || i === repe - 1 ? ' corte' : ''}"` : ''} style="animation-delay:${Math.min(i, 20) * 25}ms"><td>${i + 1}${flecha(antes?.get(String(f.id)), i)}</td><td>${eq(f.nombre)}${chip(f)}${vida(estado.get(String(f.id)))}</td>${conGrupo ? `<td class="fe-gr">${conGrupo.get(String(f.id)) || '—'}</td>` : ''}<td>${f.salas}</td><td>${f.booyahs}</td><td>${f.kills}</td><td><b>${f.puntos}</b></td></tr>`).join('')}</tbody></table></div>`;
    }

    const V = {
        async obs(caja) {
            const lista = await crucesObs();
            caja.innerHTML = `<p class="fe-nota">Logos para la transmisión, separados por cruce. Cada ZIP trae <b>codigos</b> (por letra, para el juego), <b>nombres</b> y la lista.</p>
                <div class="fe-acciones"><button type="button" class="fe-btn oro" data-zip="todo"><i class="fa-solid fa-file-zipper"></i> ZIP de todo, por carpetas</button></div>
                <div class="fe-cruces">${lista.map(c => {
                    const eqs = c.lados.flatMap(l => l.equipos), faltan = eqs.filter(e => !logoUrl(e.nombre));
                    return `<article class="fe-cruce"><h3>${c.nombre}</h3>
                        <div class="fe-obs">${eqs.map(e => `<figure title="${esc(e.nombre)}">${logo(e.nombre)}<figcaption><b>${esc(c.letra[e.id] || '?')}</b> ${esc(e.nombre)}</figcaption></figure>`).join('') || '<p class="fe-vacio">Sin equipos</p>'}</div>
                        <p class="fe-nota">${eqs.length - faltan.length} de ${eqs.length} con logo${faltan.length ? '. Falta: ' + esc(faltan.map(e => e.nombre).join(', ')) : ''}</p>
                        <button type="button" class="fe-btn oro" data-zip="${c.k}" ${eqs.length ? '' : 'disabled'}><i class="fa-solid fa-download"></i> ZIP ${c.nombre}</button></article>`;
                }).join('')}</div>`;
        },
        async sorteo(caja) {
            const g = grupos(), hecho = !!E.datos.sorteo;
            origen = null;
            const nombre = e => e ? eq(e.nombre) : '<span class="fe-libre">Libre</span>';
            caja.innerHTML = `<div class="fe-acciones">
                    ${admin ? `<button type="button" class="fe-btn oro" data-sortear ${E.equipos.length < E.cupo.cupos_totales ? 'disabled' : ''}><i class="fa-solid fa-shuffle"></i> ${hecho ? 'Repetir sorteo' : 'Hacer sorteo'}${E.equipos.length < E.cupo.cupos_totales ? ` · faltan ${E.cupo.cupos_totales - E.equipos.length}` : ''}</button>` : ''}
                    ${admin && !hecho ? `<button type="button" class="fe-btn" data-grupo-vip><i class="fa-solid fa-${E.datos.grupo_cerrado ? 'lock' : 'lock-open'}"></i> ${E.datos.grupo_cerrado ? 'Elección VIP cerrada · abrir' : 'Cerrar elección de grupo VIP'}</button>` : ''}
                    ${admin && !hecho && E.datos.elegidos ? `<p class="fe-nota">Marcaron grupo (el sorteo los deja ahí): ${equipos().filter(e => E.datos.elegidos[e.id]).map(e => `${esc(e.nombre)} → ${esc(E.datos.elegidos[e.id])}`).join(' · ')}</p>` : ''}
                    <button type="button" class="fe-btn" data-ver ${hecho ? '' : 'disabled'}><i class="fa-solid fa-play"></i> Ver sorteo</button>
                    <button type="button" class="fe-btn" data-bajar ${hecho ? '' : 'disabled'}><i class="fa-solid fa-download"></i> Descargar video</button></div>
                <p class="fe-nota">${hecho ? 'Grupos sorteados.' : 'Todavía no hay sorteo: mientras tanto los grupos van por orden de inscripción.'}</p>
                ${admin ? '<p class="fe-nota"><i class="fa-solid fa-right-left"></i> Para cambiar de grupo: toca un equipo y luego el equipo o puesto libre con el que se cambia.</p>' : ''}
                <div class="fe-sorteo"><canvas id="feLienzo" aria-label="Animación del sorteo de grupos"></canvas>
                <div class="fe-grupos">${T.GRUPOS.map(k => `<div class="fe-grupo"><h3>Grupo ${k}</h3><ol>${g[k].map((e, i) => `<li>${admin ? `<button type="button" class="fe-mover" data-mover="${k}:${i}" aria-pressed="false">${nombre(e)}</button>` : nombre(e)}</li>`).join('')}</ol>
                    ${admin ? `<div class="fe-acciones"><button type="button" class="fe-btn" data-copiar="${esc(textoDescripcion(k))}"><i class="fa-solid fa-copy"></i> Descripción</button>
                    <button type="button" class="fe-btn oro" data-copiar="${esc(textoLista(k))}"><i class="fa-solid fa-list-ol"></i> Lista</button><button type="button" class="fe-btn" data-copiar="${esc(g[k].filter(Boolean).map((e, i) => `${i + 1}. ${e.nombre}`).join('\n'))}"><i class="fa-solid fa-copy"></i> Solo nombres</button></div>` : ''}</div>`).join('')}</div></div>`;
            video?.parar();
            video = await window.FormatoVideo.montar($('feLienzo'), {
                titulo: E.cupo.titulo, grupos: g, orden: E.datos.sorteo?.orden, marca: localStorage.getItem('feMarca'),
                logos: new Map(E.equipos.filter(e => logoUrl(e.nombre)).map(e => [e.id, paraVideo(logoUrl(e.nombre))]))
            });
        },
        async horarios(caja) {
            const h = E.datos.horarios || {};
            let sesiones = [];
            if (admin) {
                const r = await P.db().from('entrenamientos_sesiones').select('id,titulo,fecha').order('fecha', { ascending: false }).limit(30);
                sesiones = r.data || [];
            }
            const local = iso => { if (!iso) return ''; const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
            const lista = cruces(), fin = await final(), pasan = await cruceFinal(), rep = await repechaje(), bl = await bloquesVivos();
            const estado = k => { const b = bl.find(x => x.k === k); return b?.vivo ? '<p class="fe-estado vivo">En juego</p>' : b?.filas.length ? '<p class="fe-estado fin">Finalizado</p>' : '<p class="fe-estado">Pendiente</p>'; };
            const todo = textoTodo(lista) + (pasan ? '\n\n➖➖➖➖➖\n\n' + textoFinal(pasan, fin) : '');
            caja.innerHTML = `${E.f.salas ? `<p class="fe-nota">${E.f.salas} salas por cruce · 20 minutos de producción entre bloques.</p>` : ''}${admin ? `<div class="fe-acciones"><button type="button" class="fe-btn oro" data-copiar="${esc(todo)}"><i class="fa-solid fa-copy"></i> Copiar texto de todo</button><button type="button" class="fe-btn" data-copiar="${esc(textoHorarios())}"><i class="fa-solid fa-clock"></i> Horarios para el grupo general</button></div>` : ''}<div class="fe-cruces">${lista.map(c => {
                const x = h[c.k] || {};
                return `<article class="fe-cruce"><h3>${c.nombre}</h3>${estado(c.k)}
                    <div class="fe-horas">${x.fecha ? `<small>${esc(new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(x.fecha)))}</small>${horas(x.fecha)}` : '<small>Horario por confirmar</small>'}</div>
                    <ul>${c.lados.flatMap(l => l.equipos).map(e => `<li>${eq(e.nombre)}<b class="fe-letra" title="Letra que usa">${esc(c.letra[e.id] || '?')}</b></li>`).join('')}</ul>
                    ${admin ? `<button type="button" class="fe-btn" data-copiar="${esc(textoTodo([c]))}"><i class="fa-solid fa-copy"></i> Copiar texto</button>` : ''}
                    ${admin ? `<label>Fecha y hora (tu hora)<input type="datetime-local" data-fecha="${c.k}" value="${local(x.fecha)}"></label>
                        <label>Resultado de este bloque<select data-sesion="${c.k}"><option value="">Sin cargar</option>${sesiones.map(s => `<option value="${esc(s.id)}"${s.id === x.sesion ? ' selected' : ''}>${esc(s.titulo)} · ${esc(new Date(s.fecha).toLocaleString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }))}</option>`).join('')}</select></label>` : ''}
                </article>`;
            }).join('')}${rep ? tarjetaRepechaje(rep, sesiones, local) : ''}${tarjetaFinal(fin, sesiones, local, pasan)}</div>${admin ? '<div class="fe-acciones"><button type="button" class="fe-btn oro" data-guardar-horarios><i class="fa-solid fa-floppy-disk"></i> Guardar horarios y resultados</button></div>' : ''}`;
        },
        async tablas(caja) {
            const bl = await bloquesVivos(), filas = bl.flatMap(b => b.filas), gr = nombreGrupoDe(), alias = E.datos.alias || {};
            const r = T.tabla(equipos(), filas, alias), g = grupos();
            // nombres mal escritos: los de los resultados y los de la sala en vivo, aunque aún no se sepa qué cruce es
            const enSala = (salaViva?.equipos || []).map(e => e.nombre), de = T.resolver(equipos(), alias);
            const sueltos = [...new Set([...r.sueltos, ...(enSala.some(n => de(n)) ? enSala.filter(n => T.norm(n) && !de(n)) : [])])];
            const opciones = equipos().map(e => `<option value="${e.id}">${esc(e.nombre)}${gr.get(String(e.id)) ? ' · grupo ' + gr.get(String(e.id)) : ''}</option>`).join('');
            const vinculos = Object.entries(alias).map(([k, id]) => [k, equipos().find(e => String(e.id) === String(id))]).filter(x => x[1]);
            const enlazar = admin && (sueltos.length || vinculos.length) ? `<div class="fe-sueltos">
                ${sueltos.length ? `<h3>Nombres que no coinciden: di de quién son</h3>${sueltos.map(n => `<label>${esc(n)}<select data-alias="${esc(T.norm(n))}"><option value="">Es de…</option>${opciones}</select></label>`).join('')}` : ''}
                ${vinculos.length ? `<details><summary>Nombres enlazados (${vinculos.length})</summary>${vinculos.map(([k, e]) => `<p>${esc(k)} → ${esc(e.nombre)} <button type="button" class="fe-btn" data-quitar-alias="${esc(k)}">Quitar</button></p>`).join('')}</details>` : ''}</div>` : '';
            const ojo = admin ? bl.filter(b => b.deOtroGrupo?.length).map(b => `<p class="fe-nota">Ojo: en ${b.nombre} aparecen equipos de otro grupo (${b.deOtroGrupo.map(esc).join(', ')}). Revisa que el resultado elegido sea el de ese bloque.</p>`).join('') : '';
            const enJuego = bl.find(b => b.vivo) || [...bl].reverse().find(b => b.filas.length);
            // con los tres resultados cargados, general, grupos y versus quedan cerradas: nada de la sala en vivo
            const cerrado = bl.every(b => E.datos.horarios?.[b.k]?.sesion && b.filas.length), vivas = !cerrado;
            const previas = enJuego && vivas ? bl.flatMap(b => b === enJuego ? sinUltima(b.filas) : b.filas) : [];
            const antes = (lista, f) => f.length ? T.tabla(lista, f, alias).filas : null, general = antes(equipos(), previas);
            const R = E.f.repechaje, corte = R ? [R.directos, R.directos + R.juegan] : Math.min(Number(E.datos.clasifican) || 0, r.filas.length);
            const ajuste = R ? `<p class="fe-zonas"><span class="pasa">1 a ${R.directos}: a la final</span><span class="repe">${R.directos + 1} a ${R.directos + R.juegan}: repechaje</span><span class="fuera">${R.directos + R.juegan + 1} a ${E.cupo.cupos_totales}: eliminados</span></p>`
                + (cerrado ? '<p class="fe-nota">Tabla cerrada con todos los resultados.</p>' : '') : (admin ? `<label class="fe-clasifican">Cuántos pasan en la general<input type="number" id="feClasifican" min="0" max="${r.filas.length}" inputmode="numeric" value="${corte || ''}" placeholder="0"></label>` : '')
                + (corte ? `<p class="fe-nota">Pasan los primeros ${corte}.</p>` : '')
                + (cerrado ? '<p class="fe-nota">Tabla cerrada con los tres resultados.</p>' : '');
            const tipo = tipoTabla || (await cruceFinal() ? 'final' : (await repechaje())?.juegan.length ? 'repechaje' : 'general');
            const deFinal = tipo === 'final' ? await tablaDeFinal(gr) : '';
            const rep = tipo === 'repechaje' ? await repechaje() : null;
            const cuerpo = {
                final: () => deFinal,
                repechaje: () => `${rep.vivo ? `<p class="fe-envivo">En vivo · Repechaje · ${rep.salas} sala${rep.salas === 1 ? '' : 's'} · se actualiza solo</p>` : ''}<h2>Repechaje · ${R.juegan} equipos · ${R.salas} salas</h2><p class="fe-nota">${rep.juegan.length ? `Puntos desde cero. Pasan los primeros ${R.pasan} a la final.` : `Juegan del ${R.directos + 1} al ${R.directos + R.juegan} de la general cuando estén todos los cruces.`}</p>${rep.juegan.length ? tablaHTML(rep.tabla, null, null, R.pasan, undefined, false) : ''}`,
                general: () => `<h2>General · ${r.filas.length} equipos</h2>${ajuste}${tablaHTML(r.filas, cerrado ? null : gr, general, corte, undefined, vivas)}`,
                grupo: () => `<div class="fe-por-grupo">${T.GRUPOS.map(k => `<section><h2>Grupo ${k}</h2>${tablaHTML(r.filas.filter(f => gr.get(String(f.id)) === k), null, general?.filter(f => gr.get(String(f.id)) === k), 0, undefined, vivas)}</section>`).join('')}</div>`,
                versus: () => `<div class="fe-por-grupo">${bl.map(b => {
                    const juegan = b.grupos.flatMap(k => g[k]).filter(Boolean);
                    return `<section><h2>${b.nombre}</h2>${b.filas.length ? '' : '<p class="fe-nota">Todavía sin resultado.</p>'}${tablaHTML(T.tabla(juegan, b.filas, alias).filas, cerrado ? null : gr, vivas ? antes(juegan, sinUltima(b.filas)) : null, 0, undefined, vivas)}</section>`;
                }).join('')}</div>`
            };
            caja.innerHTML = `${chapaVivo(bl)}${enlazar}${ojo}<div class="fe-acciones">${[['final', 'Final'], ...(R ? [['repechaje', 'Repechaje']] : []), ['general', 'General'], ['grupo', 'Por grupo'], ['versus', 'Por versus']].map(([k, n]) =>
                `<button type="button" class="fe-btn${tipo === k ? ' oro' : ''}" data-tipo-tabla="${k}" aria-pressed="${tipo === k}">${n}</button>`).join('')}</div>${cuerpo[tipo]()}`;
        },
        async bienvenidas(caja) {
            const nombres = nombresBien();
            caja.innerHTML = `${selectorMarca()}<p class="fe-nota">Marca los equipos: si es uno baja la imagen; si son varios, un ZIP. Si un logo quedó mal, súbelo de nuevo con «Logo».</p>
                <div class="fe-acciones"><button type="button" class="fe-btn" data-bien-todos="1">Marcar todos</button><button type="button" class="fe-btn" data-bien-todos="">Ninguno</button>
                <button type="button" class="fe-btn oro" id="feBienBajar" data-bien-bajar disabled>Descargar</button></div>
                <div class="fe-bien"><ul>${nombres.map(n => { const e = equipos().find(x => x.nombre === n); return `<li><label><input type="checkbox" data-bien="${esc(n)}"${bienSel.has(n) ? ' checked' : ''}>${logo(n)}<span>${esc(n)}</span></label><button type="button" class="fe-btn" data-bien-una="${esc(n)}" aria-label="Descargar la de ${esc(n)}"><i class="fa-solid fa-download"></i></button>${e ? `<label class="fe-btn fe-bien-logo" title="${logoUrl(n) ? 'Cambiar' : 'Subir'} logo de ${esc(n)}"><i class="fa-solid fa-upload"></i> Logo<input type="file" data-subir="${e.id}" accept="image/png,image/jpeg,image/webp" hidden></label>` : ''}</li>`; }).join('') || '<li class="fe-nota">Todavía no hay inscritos: escríbelos abajo.</li>'}</ul>
                <canvas id="feBienMuestra" width="1080" height="1350" hidden></canvas></div>
                <label class="fe-bien-extra">Otros equipos (uno por línea)<textarea id="feBienExtra" rows="3">${esc(bienExtra)}</textarea></label>`;
            await estadoBien();
        },
        async historial(caja) {
            const lista = await rpc('formato_especial_historial', {});
            const guardarlo = admin && E.cupo ? `<div class="fe-acciones"><button type="button" class="fe-btn oro" data-historial-guardar><i class="fa-solid fa-box-archive"></i> Guardar «${esc(E.cupo.titulo)}» en el historial</button></div>` : '';
            if (!lista.length) { caja.innerHTML = guardarlo + vacio('Todavía no hay bloques en el historial.'); return; }
            const x = lista.find(h => h.id === verHist) || lista[0], d = x.datos;
            const usados = [...new Set([...(d.tabla || []), ...(d.general || [])].map(f => f.nombre).concat(Object.values(d.grupos || {}).flat()))];
            const faltan = usados.filter(n => !E.logos[n]);
            if (faltan.length) {
                const r = await rpc('salas_logos', { p_seccion: 'crazy', p_nombres: faltan }).catch(() => ({}));
                Object.entries(r.logos || {}).forEach(([n, l]) => { if (l && l.url) E.logos[n] = l.url; });
            }
            const tabla = (titulo, filas) => filas?.length ? `<h2>${titulo}</h2><div class="fe-scroll"><table class="fe-tabla"><thead><tr><th>#</th><th>Equipo</th><th>Booyah</th><th>Kills</th><th>Puntos</th></tr></thead><tbody>${filas.map((f, i) => `<tr><td>${i + 1}</td><td>${eq(f.nombre)}</td><td>${f.booyahs}</td><td>${f.kills}</td><td><b>${f.puntos}</b></td></tr>`).join('')}</tbody></table></div>` : '';
            caja.innerHTML = `${guardarlo}<div class="fe-acciones">${lista.map(h => `<button type="button" class="fe-btn${h.id === x.id ? ' oro' : ''}" data-historial="${h.id}" aria-pressed="${h.id === x.id}">${esc(h.nombre)}</button>`).join('')}</div>
                ${d.campeon ? `<div class="fe-mvps"><article class="fe-mvp">${logo(d.campeon, true)}<small>CAMPEÓN</small><h3>${esc(d.campeon)}</h3></article></div>` : ''}
                ${tabla('Tabla de la final', d.tabla)}${tabla('Tabla general', d.general)}
                ${d.jugadores?.length ? `<h2>Los más letales</h2><div class="fe-scroll"><table class="fe-tabla"><thead><tr><th>#</th><th>Jugador</th><th>Equipo</th><th>Kills</th><th>Daño</th></tr></thead><tbody>${d.jugadores.map((j, i) => `<tr><td>${i + 1}</td><td>${esc(j.jugador)}</td><td>${eq(j.equipo)}</td><td><b>${j.kills}</b></td><td>${Math.round(j.dano).toLocaleString('es')}</td></tr>`).join('')}</tbody></table></div>` : ''}
                ${d.grupos ? `<h2>Grupos</h2><div class="fe-grupos">${Object.entries(d.grupos).map(([g, l]) => `<div class="fe-grupo"><h3>Grupo ${esc(g)}</h3><ol>${l.map(n => `<li>${eq(n)}</li>`).join('')}</ol></div>`).join('')}</div>` : ''}
                ${admin ? `<div class="fe-acciones"><button type="button" class="fe-btn" data-historial-quitar="${esc(x.nombre)}">Quitar «${esc(x.nombre)}» del historial</button></div>` : ''}`;
        },
        async destacados(caja) {
            const bl = await bloquesVivos(), todos = new Map();
            bl.forEach(b => b.jugadores.forEach(j => {
                const k = T.norm(j.jugador) + '|' + T.norm(j.equipo), r = todos.get(k) || { jugador: j.jugador, equipo: j.equipo, kills: 0, dano: 0, salas: 0 };
                r.kills += j.kills; r.dano += j.dano; r.salas += j.salas; r.headshots = (r.headshots || 0) + (j.headshots || 0); todos.set(k, r);
            }));
            const top = [...todos.values()].sort((a, b) => b.kills - a.kills || b.dano - a.dano || b.headshots - a.headshots).slice(0, 10);
            if (!top.length) { caja.innerHTML = vacio('El MVP y las escuadras salen de las estadísticas de cada bloque. Aún no hay ninguno cargado.'); return; }
            // el logo se pide con el nombre de la inscripción
            const inscrito = n => (equipos().find(e => T.norm(e.nombre) === T.norm(n)) || equipos().find(e => String(e.id) === String((E.datos.alias || {})[T.norm(n)])))?.nombre || n;
            const n = v => Math.round(v || 0).toLocaleString('es');
            const mvp = (j, titulo) => j ? `<article class="fe-mvp">${logo(inscrito(j.equipo), true)}<small>${titulo}</small><h3>${esc(j.jugador)}</h3><p>${esc(j.equipo)}</p><div><span><b>${j.kills}</b>kills</span><span><b>${n(j.dano)}</b>daño</span><span><b>${j.salas}</b>salas</span></div></article>` : '';
            caja.innerHTML = `${chapaVivo(bl)}<div class="fe-mvps">${mvp(top[0], 'MVP GENERAL')}${bl.map(b => mvp(b.jugadores[0], 'MVP · ' + b.nombre)).join('')}</div>
                <h2>Escuadra destacada de cada bloque</h2><div class="fe-mvps">${bl.filter(b => b.escuadra).map(b => `<article class="fe-mvp">${logo(inscrito(b.escuadra.nombre || b.escuadra.equipo), true)}<small>${b.nombre}</small><h3>${esc(b.escuadra.nombre || b.escuadra.equipo)}</h3>
                    <ul>${b.jugadores.filter(j => T.norm(j.equipo) === T.norm(b.escuadra.nombre || b.escuadra.equipo)).map(j => `<li><span>${esc(j.jugador)}</span><em>${j.kills} kills · ${n(j.dano)}</em></li>`).join('')}</ul></article>`).join('')}</div>
                <h2>Top 10 del bloque especial</h2><div class="fe-scroll"><table class="fe-tabla"><thead><tr><th>#</th><th>Jugador</th><th>Equipo</th><th>Kills</th><th>Daño</th><th>Salas</th></tr></thead><tbody>${top.map((j, i) => `<tr><td>${i + 1}</td><td><b>${esc(j.jugador)}</b></td><td>${eq(inscrito(j.equipo))}</td><td>${j.kills}</td><td>${n(j.dano)}</td><td>${j.salas}</td></tr>`).join('')}</tbody></table></div>`;
        },
        async edits(caja) {
            const bl = await bloques();
            const lista = window.FormatoEdits.lista(E, bl, grupos(), await finalConJugadores(), await repechaje());
            const marca = localStorage.getItem('feMarca') === 'pumas' ? 'pumas' : 'crazy';
            lista.forEach(x => { x.marca = marca; if (x.tipo === 'mvp' && x.j) x.j = { ...x.j, propia: localStorage.getItem(claveFoto(x.j)) || '' }; });
            caja.innerHTML = `<div class="fe-acciones">${[['crazy', 'Crazy Pumas'], ['pumas', 'Pumas Gaming']].map(([k, n]) => `<button type="button" class="fe-btn${marca === k ? ' oro' : ''}" data-marca="${k}" aria-pressed="${marca === k}">${n}</button>`).join('')}</div>
                <p class="fe-nota">Elige el modelo y toca una imagen para descargarla.</p>
                <div class="fe-edits">${lista.map((x, i) => { const boton = `<button type="button" data-edit="${i}" ${x.listo ? '' : 'disabled'}><canvas width="${x.tipo === 'tablah' ? 1920 : 1080}" height="${x.tipo === 'perfil' || x.tipo === 'tablah' ? 1080 : 1350}"></canvas><span>${esc(x.nombre)}${x.listo ? '' : x.tipo === 'matchday' || x.tipo === 'grupo' ? ' · sin equipos' : ' · sin resultados'}</span></button>`;
                    if (x.tipo !== 'mvp' || !x.j) return boton;
                    return `<div class="fe-edit-mvp">${boton}<label class="fe-btn"><i class="fa-solid fa-camera"></i> ${x.j.propia ? 'Cambiar foto' : 'Subir foto'}<input type="file" accept="image/*" data-foto-mvp="${esc(claveFoto(x.j))}" hidden></label>${x.j.propia ? `<button type="button" class="fe-btn" data-sin-foto="${esc(claveFoto(x.j))}">Quitar foto</button>` : ''}</div>`; }).join('')}</div>`;
            const logos = new Map(Object.entries(E.logos).map(([n, u]) => [n, L.legible(u)]));
            const lienzos = caja.querySelectorAll('.fe-edits canvas');
            for (let i = 0; i < lista.length; i++) if (lista[i].listo) await window.FormatoEdits.pintar(lienzos[i], lista[i], logos);
        },
        async logos(caja) {
            const faltan = equipos().filter(e => !logoUrl(e.nombre)).length;
            const tel = await rpc('formato_especial_contactos', { p_token: P.sesion()?.token, p_cupo: E.cupo.id }).catch(() => ({}));
            E.contactos = tel;
            caja.innerHTML = `<p class="fe-nota">${equipos().length} inscritos · ${faltan} sin logo. El cuadriculado deja ver si el logo trae fondo.</p>
                <div class="fe-acciones"><button type="button" class="fe-btn" data-copiar="${LINK}"><i class="fa-solid fa-link"></i> Copiar link de inscripción</button>
                <button type="button" class="fe-btn" data-exportar><i class="fa-solid fa-file-export"></i> Datos para Producción (CSV)</button></div>
                <div id="feVetos"></div>
                <div class="fe-logos">${equipos().map(e => `<article class="${logoUrl(e.nombre) ? '' : 'sin'}"><div class="fe-muestra">${logo(e.nombre, true)}</div>
                    <h3>${esc(e.nombre)}</h3><small data-fondo="${e.id}">${logoUrl(e.nombre) ? 'Revisando fondo…' : 'Falta el logo'}</small>
                    <ul><li>Letras <b>${e.letras === '*' ? 'Todas' : esc(e.letras || '—')}</b></li><li>${esc(e.pais || 'Sin país')}</li>
                    ${e.instagram ? `<li><a href="https://instagram.com/${esc(e.instagram)}" target="_blank" rel="noopener">@${esc(e.instagram)}</a></li>` : ''}
                    ${tel[e.id]?.tel ? `<li><a href="https://wa.me/${esc(String(tel[e.id].tel).replace(/\D/g, ''))}" target="_blank" rel="noopener">${esc(tel[e.id].tel)}</a></li>` : ''}</ul>
                    ${tel[e.id]?.codigo ? `<button type="button" class="fe-btn oro" data-copiar="${LINK}?vip=${esc(tel[e.id].codigo)}"><i class="fa-solid fa-crown"></i> Copiar link VIP</button>` : ''}
                    <label class="fe-btn oro fe-subir"><i class="fa-solid fa-upload"></i> ${logoUrl(e.nombre) ? 'Cambiar logo' : 'Subir logo'}<input type="file" data-subir="${e.id}" accept="image/png,image/jpeg,image/webp" hidden></label>
                    <button type="button" class="fe-btn" data-otro="${e.id}" ${logoUrl(e.nombre) ? '' : 'disabled'}>Pedir otro logo</button>
                    <button type="button" class="fe-btn" data-cambiar="${e.id}"><i class="fa-solid fa-right-left"></i> Reemplazar</button>
                    <button type="button" class="fe-btn rojo" data-liberar="${e.id}">Cancelar cupo</button></article>`).join('') || vacio('Aún no hay inscritos.')}</div>`;
            if (admin) pintarVetos().catch(() => { });           // sin el SQL 300 la sección no sale
            equipos().filter(e => logoUrl(e.nombre)).forEach(async e => {
                const con = await L.tieneFondo(logoUrl(e.nombre)), n = caja.querySelector(`[data-fondo="${e.id}"]`);
                if (n) { n.textContent = con === null ? 'No se pudo revisar el fondo' : con ? 'Tiene fondo' : 'Sin fondo'; n.className = con ? 'mal' : 'bien'; }
            });
        }
    };

    /* Bloqueados por bajo rendimiento: no entran por el link público (VIP e invitados sí, porque los anota el staff) */
    async function pintarVetos(cambio) {
        const lista = await rpc('formato_especial_vetos', { p_token: P.sesion()?.token, ...cambio }), caja = $('feVetos');
        if (!caja) return;
        caja.innerHTML = `<details class="fe-vetos"${cambio ? ' open' : ''}><summary>Bloqueados por bajo rendimiento (${lista.length})</summary>
            <p class="fe-nota">No pueden inscribirse con el link público. Si invitas a uno, anótalo como VIP o invitado.</p>
            <ul>${lista.map(v => `<li><b>${esc(v.nombre)}</b> <button type="button" class="fe-btn" data-veto-quitar="${esc(v.clave)}">Quitar</button></li>`).join('')}</ul>
            <div class="fe-acciones"><button type="button" class="fe-btn oro" data-veto-tabla><i class="fa-solid fa-ban"></i> Bloquear los que no clasificaron</button></div></details>`;
    }
    async function noClasificados() {
        const pasan = await cruceFinal();
        if (!pasan) return aviso('Primero tienen que estar todos los resultados y cuántos clasifican.');
        const dentro = new Set(pasan.lados[0].equipos.map(e => String(e.id))), fuera = equipos().filter(e => !dentro.has(String(e.id))).map(e => e.nombre);
        if (!fuera.length || !confirm(`Bloquear en el próximo registro a:\n\n${fuera.join('\n')}`)) return;
        await pintarVetos({ p_agregar: fuera });
        aviso(`${fuera.length} equipos bloqueados.`);
    }

    /* Texto listo para pegar en WhatsApp: horario, grupos y la letra que usa cada equipo en esa partida */
    function cruces() {
        const g = grupos(), general = T.letras(equipos());
        return T.CRUCES.map(c => ({ ...c, lados: c.grupos.map(k => ({ g: k, equipos: g[k].filter(Boolean) })), letra: T.letras(c.grupos.flatMap(k => g[k]).filter(Boolean), general) }));
    }
    function textoCruce(c) {
        const x = E.datos.horarios?.[c.k];
        const cuando = x?.fecha ? `📅 ${new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(x.fecha))}\n🕐 `
            + ZONAS.map(([l, z]) => `${l} ${new Intl.DateTimeFormat('es', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(x.fecha))}`).join(' · ') : '🕐 Horario por confirmar';
        return `*MATCH DAY ${c.nombre}*\n${cuando}\n\n` + c.lados.map(l => `*GRUPO ${l.g}*\n` + (l.equipos.map((e, i) => `${i + 1}. ${e.nombre} → ${c.letra[e.id] ? 'Letra *' + c.letra[e.id] + '*' : 'letra por confirmar'}`).join('\n') || 'Sin equipos')).join('\n\n');
    }
    const textoTodo = lista => `*${E.cupo.titulo.toUpperCase()}*\n\n${lista.map(textoCruce).join('\n\n➖➖➖➖➖\n\n')}\n\n⚠️ Cada equipo usa la letra indicada.`;

    /* Por grupo: descripción del chat (horarios) y lista de equipos con la letra de cada partida */
    function cuandoDe(iso) {
        if (!iso) return '🕐 Horario por confirmar';
        const d = new Date(iso);
        return `📅 ${new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).format(d)}\n🕐 `
            + ZONAS.map(([l, z]) => `${l} ${new Intl.DateTimeFormat('es', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false }).format(d)}`).join(' · ');
    }
    // Cada grupo con sus horarios, para la descripción del grupo general
    function textoHorarios() {
        const h = E.datos.horarios || {};
        const dia = iso => new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));
        const horas = iso => ZONAS.map(([l, z]) => `${l} ${new Intl.DateTimeFormat('es', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))}`).join(' · ');
        const linea = (iso, que) => iso ? `🕐 ${horas(iso)}${que ? ' → ' + que : ''}` : `🕐 Por confirmar${que ? ' → ' + que : ''}`;
        const primera = Object.values(h).map(x => x?.fecha).filter(Boolean).sort()[0] || E.datos.final?.fecha;
        const bloques = T.GRUPOS.map(g => `*GRUPO ${g}*\n` + cruces().filter(c => c.grupos.includes(g))
            .sort((a, b) => new Date(h[a.k]?.fecha || '9999') - new Date(h[b.k]?.fecha || '9999'))
            .map(c => linea(h[c.k]?.fecha, 'vs Grupo ' + c.grupos.find(x => x !== g))).join('\n'));
        const extra = [...(E.f.repechaje ? [`*REPECHAJE*\n${linea(E.datos.repechaje?.fecha)}`] : []), `🏆 *FINAL · BOOYAH DE ORO*\n${linea(E.datos.final?.fecha)}`];
        return `*${(E.cupo.titulo || 'FORMATO ESPECIAL').toUpperCase()}*\n${primera ? '📅 ' + dia(primera) + '\n' : ''}\n${[...bloques, ...extra].join('\n\n')}\n\n⏰ Estar en sala antes de la hora.`;
    }
    function textoDescripcion(k) {
        const partidas = cruces().filter(c => c.grupos.includes(k)).map(c => `🎮 *MATCH DAY ${c.nombre}*\n${cuandoDe(E.datos.horarios?.[c.k]?.fecha)}`);
        const fin = E.datos.final?.fecha ? `\n\n🏆 *FINAL · BOOYAH DE ORO*\n${cuandoDe(E.datos.final.fecha)}` : '';
        return `*${E.cupo.titulo.toUpperCase()}*\n*GRUPO ${k}*\n\n${partidas.join('\n\n')}${fin}\n\n⚠️ Cada equipo usa la letra indicada en la lista.\n⏰ Estar en sala antes de la hora.`;
    }
    function textoLista(k) {
        const partidas = cruces().filter(c => c.grupos.includes(k)).map(c => {
            const eqs = c.lados.find(l => l.g === k).equipos;
            return `*MATCH DAY ${c.nombre}*\n${cuandoDe(E.datos.horarios?.[c.k]?.fecha)}\n` + (eqs.map((e, i) => `${i + 1}. ${e.nombre} → ${c.letra[e.id] ? 'Letra *' + c.letra[e.id] + '*' : 'letra por confirmar'}`).join('\n') || 'Sin equipos');
        });
        return `*LISTA GRUPO ${k} · ${E.cupo.titulo.toUpperCase()}*\n\n${partidas.join('\n\n➖➖➖➖➖\n\n')}`;
    }

    /* La final: con los tres cruces ya con resultado, juegan los que pasan según la general */
    async function cruceFinal() {
        let lista;
        if (E.f.repechaje) {                                    // 10 directos + 5 del repechaje
            const r = await repechaje();
            if (!r.listo) return null;
            lista = [...r.directos, ...r.tabla.slice(0, E.f.repechaje.pasan).map(inscrito)];
        } else {
            const n = Number(E.datos.clasifican) || 0, bl = await bloquesVivos();
            if (!n || !bl.every(b => b.filas.length)) return null;
            lista = T.tabla(equipos(), bl.flatMap(b => b.filas), E.datos.alias).filas.slice(0, n).map(inscrito);
        }
        return { k: 'final', nombre: 'Final', lados: [{ equipos: lista }], letra: letrasDe(lista) };
    }
    function textoFinal(c, f) {
        const d = f?.fecha && new Date(f.fecha);
        const cuando = d ? `📅 ${new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).format(d)}\n🕐 `
            + ZONAS.map(([l, z]) => `${l} ${new Intl.DateTimeFormat('es', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false }).format(d)}`).join(' · ') : '🕐 Horario por confirmar';
        const lista = c.lados[0].equipos;
        return `🏆 *MATCH DAY FINAL · BOOYAH DE ORO*\n${cuando}${f?.meta ? `\n🎯 Meta: ${f.meta} puntos, después gana el que haga Booyah` : ''}\n\n*CLASIFICADOS (${lista.length})*\n`
            + lista.map((e, i) => `${i + 1}. ${e.nombre} → ${c.letra[e.id] ? 'Letra *' + c.letra[e.id] + '*' : 'letra por confirmar'}`).join('\n');
    }

    const isoDe = v => v ? new Date(v).toISOString() : null;
    /* Staff y VIP: igual que en Cupos (uno por línea). Cada equipo recibe su link para subir logo y datos. */
    async function pintarVip() {
        const caja = $('feVipCaja');
        if (!caja) return;
        caja.hidden = !(admin && E.cupo);
        if (caja.hidden) return;
        const datos = await rpc('formato_especial_contactos', { p_token: P.sesion()?.token, p_cupo: E.cupo.id }).catch(() => ({}));
        const lista = E.equipos.filter(e => datos[e.id]?.codigo).map(e => ({ nombre: e.nombre, tipo: datos[e.id].vip ? 'VIP' : 'Staff', listo: !!e.letras, link: LINK + '?vip=' + datos[e.id].codigo }));
        const abre = E.cupo.publicar_en ? new Date(E.cupo.publicar_en) : null, p2 = n => String(n).padStart(2, '0');
        const valor = abre ? `${abre.getFullYear()}-${p2(abre.getMonth() + 1)}-${p2(abre.getDate())}T${p2(abre.getHours())}:${p2(abre.getMinutes())}` : '';
        const grupo = await rpc('formato_especial_link', { p_token: P.sesion()?.token, p_cupo: E.cupo.id }).catch(() => ({}));
        caja.innerHTML = `<details${vipAbierto ? ' open' : ''}><summary><i class="fa-solid fa-crown"></i> Inscripciones, staff y VIP</summary><form id="feAbre"><label>Las inscripciones abren a las (vacío = ya)<input id="feAbreHora" type="datetime-local" value="${valor}"></label><button class="fe-btn" type="submit">Guardar hora</button></form>
            <form id="feLinkGrupo"><label>Link del grupo de WhatsApp (el que reciben al inscribirse)<input id="feLinkUrl" type="url" required value="${esc(grupo.link || '')}" placeholder="https://chat.whatsapp.com/..."></label><button class="fe-btn" type="submit">Cambiar link</button></form>
            <div class="fe-acciones"><span>${E.datos.abiertos == null ? `Link público: abiertos los ${E.cupo.cupos_totales} cupos` : `Link público: quedan ${Math.max(0, E.datos.abiertos - E.equipos.length)} de esta tanda`} · ${E.equipos.length} / ${E.cupo.cupos_totales} inscritos</span>
            <label>Abrir <input id="feTanda" type="number" min="1" max="${E.cupo.cupos_totales}" value="5"></label>
            <button type="button" class="fe-btn oro" data-tanda="abrir">Abrir tanda</button><button type="button" class="fe-btn" data-tanda="cerrar">Cerrar por ahora</button><button type="button" class="fe-btn" data-tanda="todos">Abrir todos</button></div>
            <form id="feVip"><label>Equipos asegurados por staff (uno por línea)<textarea id="feStaffNombres" rows="4" placeholder="Pumas Squad&#10;Team Alpha"></textarea></label>
            <label>Cupos VIP (uno por línea)<textarea id="feVipNombres" rows="4" placeholder="Team Alpha"></textarea></label>
            <button class="fe-btn oro" type="submit">Anotar equipos</button></form>
            <button type="button" class="fe-btn" data-nuevo><i class="fa-solid fa-plus"></i> Crear otro bloque</button>
            ${lista.length ? `<ul>${lista.map(v => `<li><b>${esc(v.nombre)}</b><small>${v.tipo} · ${v.listo ? 'ya cargó logo y datos' : 'falta su logo'}</small><button type="button" class="fe-btn" data-copiar="${esc(v.link)}">Copiar link</button></li>`).join('')}</ul>
            <button type="button" class="fe-btn" data-copiar="${esc(lista.map(v => v.nombre + ': ' + v.link).join('\n'))}">Copiar todos los links</button>` : ''}</details>`;
        caja.querySelector('details').ontoggle = e => { vipAbierto = e.target.open; };
    }
    /* Cancelaciones: se fija dónde está cada uno para que el sorteo no se mueva */
    const puestos = () => { const g = grupos(); return Object.fromEntries(T.GRUPOS.map(k => [k, g[k].map(e => e ? e.id : null)])); };
    // cruces, repechaje y final: lo que se puede bajar en Logos OBS
    async function crucesObs() {
        const rep = await repechaje(), pasan = await cruceFinal();
        const repe = rep?.juegan.length ? { k: 'repechaje', nombre: 'Repechaje', lados: [{ equipos: rep.juegan }], letra: letrasDe(rep.juegan) } : null;
        return [...cruces(), ...(repe ? [repe] : []), ...(pasan ? [pasan] : [])];
    }
    async function bajarZip(b) {
        const todo = b.dataset.zip === 'todo', lista = (await crucesObs()).filter(c => todo || c.k === b.dataset.zip), archivos = [], faltan = new Set();
        b.disabled = true; aviso('Preparando logos…');
        try {
            for (const c of lista) {
                const r = await window.FormatoZip.armar(c.lados.flatMap(l => l.equipos).map(e => ({ nombre: e.nombre, letra: c.letra[e.id], url: logoUrl(e.nombre) && paraVideo(logoUrl(e.nombre)) })), todo ? c.nombre + '/' : '');
                archivos.push(...r.archivos); r.sinLogo.forEach(n => faltan.add(n));
            }
            window.FormatoZip.bajar(archivos, todo ? 'logos-formato-especial.zip' : `logos-${lista[0].nombre.replace(/ /g, '-')}.zip`);
            aviso(faltan.size ? 'ZIP descargado. Sin logo: ' + [...faltan].join(', ') : 'ZIP descargado.');
        } finally { b.disabled = false; }
    }
    async function mover(b) {
        const marcar = si => { b.classList.toggle('on', si); b.setAttribute('aria-pressed', si); };
        if (!origen) { origen = b.dataset.mover; marcar(true); return aviso('Ahora toca con quién se cambia.'); }
        if (origen === b.dataset.mover) { origen = null; marcar(false); return aviso(''); }
        const g = puestos(), [ga, ia] = origen.split(':'), [gb, ib] = b.dataset.mover.split(':');
        [g[ga][ia], g[gb][ib]] = [g[gb][ib], g[ga][ia]];
        const elegidos = { ...E.datos.elegidos };          // si el staff lo mueve, vale su nuevo grupo
        Object.entries(g).forEach(([k, l]) => l.forEach(id => { if (elegidos[id]) elegidos[id] = k; }));
        await guardar({ ...E.datos, grupos: g, elegidos }, 'Cambio guardado. Vuelve a descargar el video, los edits y el texto.');
    }
    async function reemplazar(sale) {
        const nombre = (prompt(`«${sale.nombre}» cancela. ¿Qué equipo entra? Toma su mismo grupo y puesto.`) || '').trim().replace(/\s+/g, ' ');
        if (!nombre) return;
        if (nombre.length < 2 || nombre.length > 40) return aviso('El nombre debe tener de 2 a 40 letras.');
        if (equipos().some(x => T.norm(x.nombre) === T.norm(nombre))) return aviso('Ese equipo ya está en el bloque.');
        const fijos = puestos(), orden = E.datos.sorteo?.orden;
        await rpc('formato_especial_liberar', { p_token: P.sesion()?.token, p_registro: sale.id });
        let link = '';
        try {
            const r = await rpc('formato_especial_vip', { p_token: P.sesion()?.token, p_cupo: E.cupo.id, p_equipo: nombre, p_vip: false });
            link = LINK + '?vip=' + r.codigo;
        } catch (e) {
            await cargar(E.cupo.id); await guardar({ ...E.datos, grupos: fijos });
            return aviso(`«${sale.nombre}» salió, pero «${nombre}» no entró: ${e.message}. El puesto quedó libre.`);
        }
        await cargar(E.cupo.id);
        const entra = E.equipos.find(x => T.norm(x.nombre) === T.norm(nombre));
        const cambia = id => String(id) === String(sale.id) && entra ? entra.id : id;
        const datos = { ...E.datos, grupos: Object.fromEntries(T.GRUPOS.map(k => [k, fijos[k].map(cambia)])) };
        if (orden) datos.sorteo = { ...E.datos.sorteo, orden: orden.map(cambia) };
        await guardar(datos, `Entró «${nombre}» en el puesto de «${sale.nombre}». Mándale su link para que suba logo y datos.`);
        prompt('Link de ' + nombre + ' (cópialo):', link);
    }
    async function anotar(staff, vip) {
        const lineas = t => t.split('\n').map(x => x.trim()).filter(Boolean), fallos = [];
        const todos = [...lineas(staff).map(n => [n, false]), ...lineas(vip).map(n => [n, true])];
        if (!todos.length) return aviso('Escribe al menos un equipo.');
        for (const [nombre, esVip] of todos) {
            try { await rpc('formato_especial_vip', { p_token: P.sesion()?.token, p_cupo: E.cupo.id, p_equipo: nombre, p_vip: esVip }); }
            catch (e) { fallos.push(`${nombre}: ${e.message}`); }
        }
        await cargar(); await pintar();
        aviso(`Equipos anotados: ${todos.length - fallos.length}.${fallos.length ? ' No entraron: ' + fallos.join(' · ') : ''}`);
    }

    // Copia fija de los resultados del bloque: se ve aunque después se borre
    async function guardarHistorial(preguntar) {
        const bl = await bloques(), fin = await finalConJugadores(), g = grupos(), filas = bl.flatMap(b => b.filas);
        if (!filas.length && !fin.tabla.length) { if (preguntar) aviso('Este bloque todavía no tiene resultados.'); return; }
        const fecha = (E.datos.final?.fecha || Object.values(E.datos.horarios || {})[0]?.fecha || new Date().toISOString());
        const dia = new Date(fecha).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
        const sugerido = `Bloque ${new Date(fecha).toLocaleDateString('es', { timeZone: 'America/Bogota', day: 'numeric', month: 'long' })}`;
        const nombre = preguntar ? prompt('¿Con qué nombre lo guardo?', sugerido) : sugerido;
        if (!nombre) return;
        const fila = f => ({ nombre: f.nombre, puntos: f.puntos, kills: f.kills, booyahs: f.booyahs }), jug = new Map();
        [...bl.flatMap(b => b.jugadores), ...fin.jugadores].forEach(j => {
            const k = claveJugador(j), r = jug.get(k) || { jugador: j.jugador, equipo: j.equipo, kills: 0, dano: 0 };
            r.kills += j.kills; r.dano += j.dano; jug.set(k, r);
        });
        await rpc('formato_especial_historial_guardar', { p_token: P.sesion()?.token, p_nombre: nombre, p_fecha: dia, p_datos: {
            formato: E.datos.formato || 'abc', campeon: fin.campeon?.nombre || null,
            grupos: Object.fromEntries(T.GRUPOS.map(k => [k, g[k].filter(Boolean).map(e => e.nombre)])),
            tabla: fin.tabla.map(fila), general: filas.length ? T.tabla(equipos(), filas, E.datos.alias).filas.map(fila) : [],
            jugadores: [...jug.values()].sort((a, b) => b.kills - a.kills || b.dano - a.dano).slice(0, 15)
        } });
        aviso(`«${nombre}» quedó en el historial.`);
    }
    /* ---------------- Bienvenidas ---------------- */
    const marcaEdit = () => localStorage.getItem('feMarca') === 'pumas' ? 'pumas' : 'crazy';
    const selectorMarca = () => `<div class="fe-acciones">${[['crazy', 'Crazy Pumas'], ['pumas', 'Pumas Gaming']].map(([k, n]) => `<button type="button" class="fe-btn${marcaEdit() === k ? ' oro' : ''}" data-marca="${k}" aria-pressed="${marcaEdit() === k}">${n}</button>`).join('')}</div>`;
    // inscritos del bloque y, aparte, los que se escriban a mano
    function nombresBien() {
        const vistos = new Map();
        [...equipos().map(e => e.nombre), ...bienExtra.split('\n').map(s => s.trim())].forEach(n => { if (n && !vistos.has(T.norm(n) || n)) vistos.set(T.norm(n) || n, n); });
        return [...vistos.values()];
    }
    async function lienzoBien(nombre, lienzo = document.createElement('canvas')) {
        if (!(nombre in E.logos)) {
            const r = await rpc('salas_logos', { p_seccion: 'crazy', p_nombres: [nombre] }).catch(() => ({}));
            E.logos[nombre] = r.logos?.[nombre]?.url || '';
        }
        const inscrito = equipos().find(e => e.nombre === nombre);
        lienzo.width = 1080; lienzo.height = 1350;
        await window.FormatoEdits.pintar(lienzo, { tipo: 'bienvenida', equipo: nombre, titulo: E.cupo?.titulo || 'Formato Especial', marca: marcaEdit(),
            grupo: inscrito && E.datos.sorteo ? nombreGrupoDe().get(String(inscrito.id)) : '' }, new Map(E.logos[nombre] ? [[nombre, L.legible(E.logos[nombre])]] : []));
        return lienzo;
    }
    async function estadoBien() {
        const marcados = nombresBien().filter(n => bienSel.has(n)), b = $('feBienBajar');
        b.disabled = !marcados.length;
        b.innerHTML = marcados.length > 1 ? `<i class="fa-solid fa-file-zipper"></i> Descargar ZIP (${marcados.length})` : '<i class="fa-solid fa-download"></i> Descargar imagen';
        const muestra = marcados[0] || nombresBien()[0], lienzo = $('feBienMuestra');
        lienzo.hidden = !muestra;
        if (muestra) await lienzoBien(muestra, lienzo);
    }
    async function bajarBien(nombres, b) {
        if (nombres.length === 1) return window.FormatoEdits.descargar(await lienzoBien(nombres[0]), 'bienvenida ' + nombres[0]);
        b.disabled = true;
        try {
            const archivos = [], usados = new Set();
            for (const [i, n] of nombres.entries()) {
                aviso(`Creando bienvenidas… ${i + 1} de ${nombres.length}`);
                const blob = await new Promise(async r => (await lienzoBien(n)).toBlob(r, 'image/png'));
                let archivo = n.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/, '') || 'equipo';
                while (usados.has(archivo.toLowerCase())) archivo += ' (2)';
                usados.add(archivo.toLowerCase());
                archivos.push({ nombre: archivo + '.png', datos: new Uint8Array(await blob.arrayBuffer()) });
            }
            window.FormatoZip.bajar(archivos, 'bienvenidas-formato-especial.zip');
            aviso('ZIP descargado.');
        } finally { b.disabled = false; }
    }
    async function pintar() {
        const caja = $('feCaja');
        pintarVip();
        if (!E.cupo && (vista === 'historial' || vista === 'bienvenidas') && !creando) {
            $('feTitulo').textContent = 'Formato Especial';
            document.querySelectorAll('[data-vista]').forEach(b => { const on = b.dataset.vista === vista; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
            await V[vista](caja); return;
        }
        if (!E.cupo || creando) {
            caja.innerHTML = admin ? `<form class="fe-crear" id="feCrear"><h2>Crear el bloque</h2><label>Formato<select id="feNuevoFormato"><option value="abc">A × B × C · 21 equipos</option><option value="abcd">A × B × C × D · 28 equipos, con repechaje</option><option value="150">150 equipos · Bloque Especial, 2 días</option></select></label><label>Día del evento (A×B×C×D: deja puestos sus horarios)<input id="feNuevoDia" type="date"></label><label>Título<input id="feNuevoTitulo" maxlength="90" value="Formato Especial" required></label><label>Abrir inscripciones a las (vacío = ya)<input id="feNuevoAbre" type="datetime-local"></label><label>Primera tanda del link público (vacío = todos los cupos)<input id="feNuevoTanda" type="number" min="0" max="28" placeholder="5"></label><label>Link del grupo de WhatsApp<input id="feNuevoLink" type="url" placeholder="https://chat.whatsapp.com/..."></label><label>Equipos asegurados por staff (uno por línea)<textarea id="feNuevoStaff" rows="4" placeholder="Pumas Squad&#10;Team Alpha"></textarea></label><label>Cupos VIP (uno por línea)<textarea id="feNuevoVip" rows="4" placeholder="Team Alpha"></textarea></label><button class="fe-btn oro" type="submit">Abrir inscripciones</button>${creando ? ' <button type="button" class="fe-btn" data-nuevo>Volver</button>' : ''}</form>` : vacio('Pronto abrimos el Formato Especial.');
            $('feTitulo').textContent = 'Formato Especial'; return;
        }
        $('feTitulo').textContent = E.cupo.titulo;
        $('feSub').textContent = `${E.equipos.length} / ${E.cupo.cupos_totales} equipos · ${E.f.nombre}`;
        const duelos = document.querySelector('.fe-duelos');
        if (duelos) duelos.innerHTML = T.CRUCES.map(c => `<span>${c.grupos[0]} <b>vs</b> ${c.grupos[1]}</span>`).join('');
        $('feBarra')?.style.setProperty('--lleno', Math.min(1, E.equipos.length / E.cupo.cupos_totales));
        const sel = $('feCupo');
        sel.hidden = !(admin && E.cupos.length > 1);
        sel.innerHTML = E.cupos.map(c => `<option value="${c.id}"${c.id === E.cupo.id ? ' selected' : ''}>${esc(c.titulo)}</option>`).join('');
        if (vista !== 'sorteo') video?.parar();
        document.querySelectorAll('[data-vista]').forEach(b => { const on = b.dataset.vista === vista; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
        caja.classList.remove('fe-quieto');
        caja.innerHTML = vacio('Cargando…');
        if (EN_VIVO.includes(vista)) await leerVivo();
        try { await V[vista](caja); }
        catch (e) { console.error(e); caja.innerHTML = vacio('No se pudo cargar. Recarga la página.'); }
    }

    /* ---------------- Acciones ---------------- */
    const azar = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
    document.addEventListener('click', async ev => {
        const b = ev.target.closest('button, a.fe-btn');
        if (!b || !E) return;
        try {
            if (b.hasAttribute('data-nuevo')) { creando = !creando; await pintar(); $('feCaja').scrollIntoView({ behavior: 'smooth' }); }
            else if (b.dataset.vista) { creando = false; vista = b.dataset.vista; aviso(''); await pintar(); }
            else if (b.hasAttribute('data-ver')) { $('feLienzo').scrollIntoView({ behavior: 'smooth', block: 'center' }); await video.reproducir(); }
            else if (b.hasAttribute('data-bajar')) { b.disabled = true; aviso('Grabando el video, no cambies de pestaña…'); try { await video.grabar(); aviso('Video descargado.'); } finally { b.disabled = false; } }
            else if (b.hasAttribute('data-sortear')) {
                if (E.datos.sorteo && !confirm('Ya hay un sorteo guardado. ¿Reemplazarlo?')) return;
                await cargar(E.cupo.id);                           // inscritos y grupos marcados al día
                const s = T.sortear(E.equipos, azar, E.datos.elegidos);
                await guardar({ ...E.datos, grupos: s.grupos, sorteo: { orden: s.orden, fecha: new Date().toISOString() } }, 'Sorteo guardado.');
                setTimeout(() => video?.reproducir(), 300);
            }
            else if (b.hasAttribute('data-grupo-vip')) await guardar({ ...E.datos, grupo_cerrado: !E.datos.grupo_cerrado }, E.datos.grupo_cerrado ? 'Los VIP pueden volver a marcar grupo.' : 'Elección de grupo cerrada.');
            else if (b.hasAttribute('data-guardar-horarios')) {
                const horarios = {};
                T.CRUCES.forEach(c => {
                    const f = document.querySelector(`[data-fecha="${c.k}"]`).value, s = document.querySelector(`[data-sesion="${c.k}"]`).value;
                    horarios[c.k] = { fecha: f ? new Date(f).toISOString() : null, sesion: s || null };
                });
                const usadas = Object.values(horarios).map(x => x.sesion).filter(Boolean);
                if (new Set(usadas).size !== usadas.length) { aviso('Cada bloque necesita un resultado distinto.'); return; }
                const finalD = { fecha: $('feFinalFecha').value ? new Date($('feFinalFecha').value).toISOString() : null, meta: Number($('feFinalMeta').value) || null,
                    sesion: $('feFinalSesion').value || null, campeon: $('feFinalCampeon').value || null };
                if (finalD.sesion && usadas.includes(finalD.sesion)) { aviso('La final necesita su propio resultado.'); return; }
                const extra = {};
                if (E.f.repechaje) {
                    const rf = $('feRepFecha').value;
                    extra.repechaje = { fecha: rf ? new Date(rf).toISOString() : null, sesion: $('feRepSesion').value || null };
                    const todas = [...usadas, extra.repechaje.sesion, finalD.sesion].filter(Boolean);
                    if (new Set(todas).size !== todas.length) { aviso('Cada bloque, el repechaje y la final necesitan su propio resultado.'); return; }
                }
                await guardar({ ...E.datos, horarios, final: finalD, ...extra }, 'Horarios guardados.');
            }
            else if (b.dataset.sinFoto) { localStorage.removeItem(b.dataset.sinFoto); await pintar(); }
            else if (b.dataset.edit) { window.FormatoEdits.descargar(b.querySelector('canvas'), b.textContent.trim()); }
            else if (b.hasAttribute('data-exportar')) {
                const celda = v => '"' + String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"', g = nombreGrupoDe();
                const filas = [['Equipo', 'Grupo', 'País', 'Instagram', 'Letras', 'Logo'], ...E.equipos.map(e => [e.nombre, g.get(String(e.id)) || '', e.pais, e.instagram ? '@' + e.instagram : '', e.letras === '*' ? 'Todas' : e.letras, logoUrl(e.nombre)])];
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob(['\ufeff' + filas.map(f => f.map(celda).join(',')).join('\r\n')], { type: 'text/csv' }));
                a.download = 'formato-especial-produccion.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
            }
            else if (b.hasAttribute('data-borrar-bloque')) {
                if (!confirm(`¿Borrar «${E.cupo.titulo}» con sus ${E.equipos.length} equipos? No se puede deshacer.`)) return;
                await guardarHistorial(false);                       // sus resultados no se pierden
                await rpc('formato_especial_borrar', { p_token: P.sesion()?.token, p_cupo: E.cupo.id });
                await cargar(); vista = 'sorteo'; aviso('Bloque borrado.'); await pintar();
            }
            else if (b.dataset.historial) { verHist = +b.dataset.historial; await V.historial($('feCaja')); }
            else if (b.hasAttribute('data-historial-guardar')) { await guardarHistorial(true); await V.historial($('feCaja')); }
            else if (b.dataset.historialQuitar) {
                if (!confirm(`¿Quitar «${b.dataset.historialQuitar}» del historial? No se puede deshacer.`)) return;
                await rpc('formato_especial_historial_guardar', { p_token: P.sesion()?.token, p_nombre: b.dataset.historialQuitar });
                verHist = null; await V.historial($('feCaja'));
            }
            else if (b.dataset.tanda) {
                const dentro = E.equipos.length, total = E.cupo.cupos_totales, n = Math.max(1, Math.floor(+$('feTanda').value || 5));
                const abiertos = b.dataset.tanda === 'abrir' ? Math.min(total, dentro + n) : b.dataset.tanda === 'cerrar' ? dentro : null;
                await guardar({ ...E.datos, abiertos }, abiertos === null ? 'Abiertos todos los cupos.' : abiertos > dentro ? `Abiertos ${abiertos - dentro} cupos.` : 'Link público cerrado por ahora.');
            }
            else if (b.dataset.marca) { localStorage.setItem('feMarca', b.dataset.marca); await V[vista]($('feCaja')); }
            else if (b.dataset.bienTodos !== undefined) { bienSel.clear(); if (b.dataset.bienTodos) nombresBien().forEach(n => bienSel.add(n)); await V.bienvenidas($('feCaja')); }
            else if (b.dataset.bienUna) await bajarBien([b.dataset.bienUna], b);
            else if (b.hasAttribute('data-bien-bajar')) await bajarBien(nombresBien().filter(n => bienSel.has(n)), b);
            else if (b.dataset.vetoQuitar) await pintarVetos({ p_quitar: b.dataset.vetoQuitar });
            else if (b.hasAttribute('data-veto-tabla')) await noClasificados();
            else if (b.dataset.copiar) { await navigator.clipboard.writeText(b.dataset.copiar); aviso('Copiado.'); }
            else if (b.dataset.tipoTabla) { tipoTabla = b.dataset.tipoTabla; await V.tablas($('feCaja')); }
            else if (b.dataset.quitarAlias) { const alias = { ...E.datos.alias }; delete alias[b.dataset.quitarAlias]; await guardar({ ...E.datos, alias }, 'Enlace quitado.'); }
            else if (b.dataset.mover) await mover(b);
            else if (b.dataset.zip) await bajarZip(b);
            else if (b.dataset.cambiar) await reemplazar(E.equipos.find(x => String(x.id) === b.dataset.cambiar));
            else if (b.dataset.otro || b.dataset.liberar) {
                const e = E.equipos.find(x => String(x.id) === (b.dataset.otro || b.dataset.liberar));
                if (b.dataset.otro) {
                    if (!confirm(`¿Quitar el logo de «${e.nombre}» para que suba otro?`)) return;
                    await rpc('admin_logos_obs_borrar', { p_token: P.sesion()?.token, p_portal: 'entrenamientos', p_nombre: e.nombre });
                } else {
                    if (!confirm(`¿Cancelar el cupo de «${e.nombre}»? Su puesto queda libre y los demás no se mueven. No se puede deshacer.`)) return;
                    const fijos = puestos();
                    await rpc('formato_especial_liberar', { p_token: P.sesion()?.token, p_registro: e.id });
                    await guardar({ ...E.datos, grupos: fijos });
                }
                await cargar(E.cupo.id); aviso(b.dataset.otro ? 'Logo quitado. Mándale el link «Sube tu logo».' : 'Cupo liberado.'); await pintar();
            }
        } catch (e) { aviso(e.message || 'No se pudo.'); }
    });
    document.addEventListener('submit', async ev => {
        if (ev.target.id === 'feLinkGrupo') {
            ev.preventDefault();
            try {
                await rpc('formato_especial_link', { p_token: P.sesion()?.token, p_cupo: E.cupo.id, p_link: $('feLinkUrl').value.trim() });
                aviso('Link del grupo actualizado.');
            } catch (e) { aviso(e.message); }
            return;
        }
        if (ev.target.id === 'feAbre') {
            ev.preventDefault();
            try {
                const hora = isoDe($('feAbreHora').value);
                await rpc('formato_especial_abre', { p_token: P.sesion()?.token, p_cupo: E.cupo.id, p_abre: hora });
                await cargar(); await pintar();
                aviso(hora ? 'Hora de apertura guardada.' : 'Inscripciones abiertas ya.');
            } catch (e) { aviso(e.message); }
            return;
        }
        if (ev.target.id === 'feVip') {
            ev.preventDefault();
            const boton = ev.target.querySelector('button'); boton.disabled = true;
            try { await anotar($('feStaffNombres').value, $('feVipNombres').value); } catch (e) { aviso(e.message); }
            boton.disabled = false;
            return;
        }
        if (ev.target.id !== 'feCrear') return;
        ev.preventDefault();
        try {
            const staff = $('feNuevoStaff').value, vips = $('feNuevoVip').value;
            if ($('feNuevoFormato').value === '150') return await crearBloque150(staff);
            const F = T.FORMATOS[$('feNuevoFormato').value], dia = $('feNuevoDia').value;
            const hecho = await rpc('formato_especial_crear', { p_token: P.sesion()?.token, p_titulo: $('feNuevoTitulo').value, p_link: $('feNuevoLink').value, p_abre: isoDe($('feNuevoAbre').value), ...(F.cupos === 28 ? { p_cupos: 28 } : {}) });
            if (F.k === 'abcd') {                      // formato y cronograma quedan guardados desde el principio
                const hora = k => ({ fecha: dia ? new Date(`${dia}T${F.horas[k]}:00-05:00`).toISOString() : null, sesion: null });
                await rpc('formato_especial_guardar', { p_token: P.sesion()?.token, p_cupo: hecho.id, p_datos: { formato: F.k,
                    horarios: Object.fromEntries(F.cruces.map(k => [k, hora(k)])), repechaje: hora('repechaje'), final: { ...hora('final'), meta: null, sesion: null, campeon: null } } });
            }
            const tanda = $('feNuevoTanda').value.trim();
            creando = false; await cargar(hecho.id);
            if (tanda !== '') await guardar({ ...E.datos, abiertos: Math.max(0, +tanda || 0) }, 'Bloque creado.');
            aviso('Bloque creado.'); await pintar();
            if ((staff + vips).trim()) await anotar(staff, vips);
        } catch (e) { aviso(e.message); }
    });
    // El de 150 no usa el motor del Formato Especial: es un cupo normal «Bloque Especial» con sus propias páginas.
    async function crearBloque150(staff) {
        const dia = $('feNuevoDia').value;
        if (!dia) throw new Error('Pon el día del evento: el Bloque Especial abre las salas a las 11:00 AM de ese día.');
        const titulo = $('feNuevoTitulo').value.trim(), fecha = new Date(`${dia}T11:00:00-05:00`).toISOString();
        const tanda = $('feNuevoTanda').value.trim();
        const hecho = await rpc('ent_admin_crear', { p_token: P.sesion()?.token, p_staff: staff.split('\n').map(x => x.trim()).filter(Boolean),
            p_fila: { titulo: /bloque especial/i.test(titulo) ? titulo : 'Bloque Especial', fecha, cupos_totales: 150, tipo: 'PUBLICO',
                link_grupo: $('feNuevoLink').value.trim(), publicar_en: isoDe($('feNuevoAbre').value), cierra_en: fecha } });
        if (tanda !== '') await rpc('bloque_tanda_guardar', { p_token: P.sesion()?.token, p_cupo: hecho.id, p_abiertos: Math.max(0, +tanda || 0) });
        window.location.href = 'formato-especial-150-admin.html#inscripciones';   // ahí se crea el link privado y se revisan solicitudes
    }
    document.addEventListener('change', async ev => {
        if (ev.target.id === 'feNuevoFormato') {
            const grande = ev.target.value === '150';
            // Los VIP del de 150 van en la lista del registro privado; la tanda sí aplica a los dos
            ['feNuevoVip'].forEach(id => { $(id).closest('label').style.display = grande ? 'none' : ''; });
            if (grande || $('feNuevoTitulo').value === 'Bloque Especial') $('feNuevoTitulo').value = grande ? 'Bloque Especial' : 'Formato Especial';
            return;
        }
        const subida = ev.target.closest('input[data-subir]');        // el staff pone o cambia el logo de un equipo
        if (subida) {
            const e = E.equipos.find(x => String(x.id) === subida.dataset.subir), archivo = subida.files[0];
            if (!e || !archivo) return;
            aviso(`Subiendo el logo de ${e.nombre}…`);
            try {
                await L.subir(P.db(), { p_token: P.sesion()?.token, p_portal: 'entrenamientos', p_equipo: e.nombre }, archivo, 'admin_logo_autorizar');
                await cargar(E.cupo.id); await pintar(); aviso(`Logo de ${e.nombre} actualizado.`);
            } catch (err) { aviso(err.message); }
            return;
        }
        const t = ev.target;
        try {
            if (t.dataset.fotoMvp && t.files[0]) { await guardarFotoMvp(t.dataset.fotoMvp, t.files[0]); await pintar(); return; }
            if (t.dataset.bien !== undefined) { bienSel[t.checked ? 'add' : 'delete'](t.dataset.bien); await estadoBien(); return; }
            if (t.id === 'feBienExtra') { bienExtra = t.value; await V.bienvenidas($('feCaja')); return; }
            if (t.id === 'feCupo') { await cargar(+t.value); await pintar(); }
            else if (t.id === 'feClasifican') { const n = Math.max(0, Math.floor(Number(t.value) || 0)); await guardar({ ...E.datos, clasifican: n || null }, n ? `Pasan ${n}.` : 'Sin clasificados.'); }
            else if (t.dataset.alias && t.value) await guardar({ ...E.datos, alias: { ...(E.datos.alias || {}), [t.dataset.alias]: +t.value } }, 'Nombre vinculado.');
        } catch (e) { aviso(e.message); }
    });

    (async function () {
        try {
            const s = await P.validar().catch(() => null);
            admin = document.body.dataset.admin !== undefined && !!(s && P.puede(s, 'entrenamientos'));
            document.querySelectorAll('[data-solo-admin]').forEach(x => { x.hidden = !admin; });
            await cargar();
            await pintar();
        } catch (e) { console.error(e); $('feCaja').innerHTML = vacio('No se pudo cargar. Recarga la página.'); }
    })();
})();
