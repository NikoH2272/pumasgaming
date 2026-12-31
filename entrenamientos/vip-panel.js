/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
// Equipos VIP: una ficha por equipo que junta inscripción, lista VIP y usuario del portal (sql/62)
(function () {
    const P = window.PumasPortal, esc = P.escaparHtml;
    const $ = id => document.getElementById(id);
    const clave = s => String(s || '').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
    const lista = $('lista'), aviso = $('aviso'), buscar = $('buscar'), alta = $('alta');
    let equipos = [], filtro = 'todos';

    async function rpc(nombre, params) {
        const s = P.sesion();
        const { data, error } = await P.db().rpc(nombre, Object.assign({ p_token: s && s.token }, params || {}));
        if (error) throw new Error(error.message);
        return data;
    }
    const guardar = (accion, datos) => rpc('admin_vip_equipo', { p_accion: accion, p_datos: datos });

    // Los logos se guardan reducidos a 256 px
    async function achicar(archivo) {
        const url = URL.createObjectURL(archivo);
        try {
            const img = new Image(); img.src = url; await img.decode();
            for (let lado = 256; lado >= 96; lado -= 40) {
                const k = Math.min(1, lado / Math.max(img.width, img.height));
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(img.width * k));
                c.height = Math.max(1, Math.round(img.height * k));
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                const datos = c.toDataURL('image/webp', .82);
                if (datos.length <= 60000) return datos;
            }
            throw new Error('Esa imagen pesa demasiado.');
        } finally { URL.revokeObjectURL(url); }
    }

    function unir(registros, oficiales, usuarios) {
        const mapa = new Map();
        const de = nombre => {
            const k = clave(nombre);
            if (!mapa.has(k)) mapa.set(k, { k, nombre });
            return mapa.get(k);
        };
        // La inscripción vigente manda sobre una rechazada del mismo nombre
        registros.slice().sort((a, b) => (b.estado === 'RECHAZADO') - (a.estado === 'RECHAZADO'))
            .forEach(r => { de(r.nombre).reg = r; });
        oficiales.forEach(o => { de(o.nombre).oficial = o; });
        usuarios.forEach(u => { de(u.nombre).usuario = u; });
        return [...mapa.values()].map(e => Object.assign(e, {
            estado: e.reg ? e.reg.estado : e.oficial ? 'APROBADO' : 'PENDIENTE',
            tag: (e.usuario || e.reg || e.oficial || {}).tag || '',
            logo: (e.usuario && e.usuario.logo) || (e.oficial && e.oficial.logo_url) || (e.reg && e.reg.logo_url) || '',
            telefono: (e.usuario || e.reg || {}).telefono || ''
        })).sort((a, b) => (b.estado === 'PENDIENTE') - (a.estado === 'PENDIENTE') || a.nombre.localeCompare(b.nombre, 'es'));
    }

    async function recargar() {
        aviso.textContent = 'Cargando equipos...';
        try {
            const [registros, oficiales, usuarios] = await Promise.all([
                P.vip.listar(),
                P.db().from('equipos_registrados').select('*').order('nombre')
                    .then(r => { if (r.error) throw r.error; return r.data; }),
                rpc('admin_crazy_equipos')
            ]);
            equipos = unir(registros, oficiales, usuarios);
            aviso.textContent = '';
            pintar();
        } catch (e) { aviso.textContent = 'No se pudo cargar: ' + e.message; }
    }

    const ESTADOS = { PENDIENTE: 'Pendiente', APROBADO: 'Aprobado', RECHAZADO: 'Rechazado' };
    const boton = (acc, icono, texto, extra) => `<button type="button" class="btn-mini ${extra || ''}" data-acc="${acc}"><i class="fa-solid ${icono}"></i> ${texto}</button>`;

    function ficha(e) {
        const u = e.usuario, r = e.reg, tel = e.telefono.replace(/\D/g, '');
        const horarios = r && r.horarios && r.horarios.length ? r.horarios.join(' · ') : '';
        return `<article class="caja ficha" data-k="${esc(e.k)}">
            <div class="cabeza">
                ${e.logo ? `<img src="${esc(e.logo)}" alt="">` : '<span class="sinlogo"><i class="fa-solid fa-shield-halved"></i></span>'}
                <div><h2>${esc(e.nombre)} <small>${esc(e.tag)}</small></h2>
                <p><span class="estado ${e.estado}">${ESTADOS[e.estado]}</span> ${u ? 'usuario <b>' + esc(u.usuario) + '</b>' : 'sin usuario del portal'}</p></div>
            </div>
            <div class="acciones">
                ${r && e.estado !== 'APROBADO' ? boton('aprobar', 'fa-check', 'Aprobar', 'ok') : ''}
                ${tel ? `<a class="btn-mini" href="https://wa.me/${tel}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>` : ''}
            </div>
            <details><summary>Ver datos y más acciones</summary>
                <ul>
                    ${u ? `<li>Representante: ${esc(u.representante)}</li>` : ''}
                    ${e.telefono ? `<li>Teléfono: ${esc(e.telefono)}</li>` : ''}
                    ${horarios ? `<li>Horarios: ${esc(horarios)}</li>` : ''}
                    ${r && r.codigo ? `<li>Código: <b>${esc(r.codigo)}</b></li>` : ''}
                    ${u ? u.jugadores.map(j => `<li>${esc(j.nick)} · ID ${esc(j.id)}${j.rol === 'suplente' ? ' (suplente)' : ''}</li>`).join('') : ''}
                </ul>
                <div class="acciones">
                    ${r && e.estado !== 'RECHAZADO' ? boton('rechazar', 'fa-xmark', 'Rechazar') : ''}
                    ${u ? boton('roster', 'fa-download', 'Descargar roster') + boton('clave', 'fa-key', 'Nueva contraseña') : ''}
                    ${e.oficial && !r && !u ? boton('nombre', 'fa-pen', 'Editar nombre') : ''}
                    ${e.oficial ? '<label class="btn-mini"><i class="fa-solid fa-image"></i> Cambiar logo<input type="file" data-logo accept="image/png,image/jpeg,image/webp" hidden></label>' : ''}
                    ${boton('borrar', 'fa-trash', 'Eliminar equipo', 'peligro')}
                </div>
            </details>
        </article>`;
    }

    function pintar() {
        const q = clave(buscar.value);
        const vistos = equipos.filter(e => (filtro === 'todos' || e.estado === filtro) && (!q || clave(e.nombre + e.tag).includes(q)));
        lista.innerHTML = vistos.length ? vistos.map(ficha).join('')
            : `<p class="msg">${equipos.length ? 'Ningún equipo coincide.' : 'Todavía no hay equipos VIP.'}</p>`;
        $('total').textContent = equipos.length || '';
        $('pendientes').textContent = equipos.filter(e => e.estado === 'PENDIENTE').length || '';
    }

    // Cada acción devuelve true si hay que volver a leer la lista
    const ACCIONES = {
        aprobar: async e => { await P.vip.estado(e.reg.id, 'APROBADO'); return true; },
        rechazar: async e => {
            if (!confirm(`¿Rechazar a ${e.nombre}? Sale de la lista VIP y su código deja de servir.`)) return false;
            await guardar('rechazar', { nombre: e.nombre });
            return true;
        },
        roster: async e => { await window.RosterVip.descargar(e.usuario); return false; },
        clave: async e => {
            const nueva = prompt(`Nueva contraseña para ${e.usuario.usuario} (8 caracteres o más):`);
            if (nueva) { await rpc('admin_crazy_clave', { p_id: e.usuario.id, p_clave: nueva }); alert('Contraseña cambiada.'); }
            return false;
        },
        nombre: async e => {
            const nombre = prompt('Nombre del equipo:', e.oficial.nombre);
            if (!nombre) return false;
            await guardar('guardar', { id: String(e.oficial.id), nombre });
            return true;
        },
        borrar: async e => {
            if (!confirm(`¿Eliminar ${e.nombre}? Se borran su inscripción, su usuario con fotos y roster y su puesto en la lista VIP. Sus resultados de entrenamientos se conservan.`)) return false;
            await guardar('borrar', { nombre: e.nombre });
            return true;
        }
    };
    const deFicha = nodo => equipos.find(x => x.k === nodo.closest('[data-k]').dataset.k);

    async function intentar(accion) {
        try { if (await accion()) await recargar(); }
        catch (err) { alert(err.message); await recargar(); }
    }
    lista.addEventListener('click', async ev => {
        const b = ev.target.closest('button[data-acc]');
        if (!b) return;
        b.disabled = true;
        await intentar(() => ACCIONES[b.dataset.acc](deFicha(b)));
        b.disabled = false;
    });
    lista.addEventListener('change', ev => {
        const campo = ev.target.closest('[data-logo]');
        if (!campo || !campo.files[0]) return;
        const e = deFicha(campo);
        intentar(async () => { await guardar('guardar', { id: String(e.oficial.id), nombre: e.oficial.nombre, logo: await achicar(campo.files[0]) }); return true; });
    });

    alta.addEventListener('submit', async ev => {
        ev.preventDefault();
        const nombres = alta.elements.nombres.value.split('\n').map(n => n.trim()).filter(Boolean);
        const archivo = nombres.length === 1 && alta.elements.logo.files[0];
        const btn = alta.querySelector('.btn-generar'), fallos = [];
        btn.disabled = true;
        for (const nombre of nombres) {
            try { await guardar('guardar', { nombre, logo: archivo ? await achicar(archivo) : null }); }
            catch (e) { fallos.push(`${nombre}: ${e.message}`); }
        }
        btn.disabled = false;
        if (fallos.length) alert(fallos.join('\n'));
        else { alta.reset(); alta.hidden = true; $('agregar').setAttribute('aria-expanded', 'false'); }
        await recargar();
    });

    $('agregar').addEventListener('click', () => {
        alta.hidden = !alta.hidden;
        $('agregar').setAttribute('aria-expanded', String(!alta.hidden));
        if (!alta.hidden) alta.elements.nombres.focus();
    });
    buscar.addEventListener('input', pintar);
    $('recargar').addEventListener('click', recargar);
    document.querySelectorAll('[data-filtro]').forEach(b => b.addEventListener('click', () => {
        filtro = b.dataset.filtro;
        document.querySelectorAll('[data-filtro]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
        pintar();
    }));
    const tabs = [...document.querySelectorAll('[data-tab]')];
    tabs.forEach(t => t.addEventListener('click', () => {
        tabs.forEach(o => o.setAttribute('aria-selected', String(o === t)));
        document.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== t.dataset.tab; });
    }));
    // Mismos datos que entrega crazy_obs(): sin representante ni teléfono
    $('obs').addEventListener('click', () => {
        const datos = equipos.filter(e => e.usuario && e.estado === 'APROBADO').map(({ usuario: u }) =>
            ({ nombre: u.nombre, tag: u.tag, logo: u.logo, escuadra: u.escuadra, jugadores: u.jugadores }));
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(datos)], { type: 'application/json' }));
        a.download = 'crazy-pumas-obs.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });

    // vip_admin.js (códigos y exportar) llama a esta función cuando cambia la lista
    window.cargarListaEquiposVipAdmin = recargar;

    /* ---------- Acceso ---------- */
    function abrir(sesion) {
        $('acceso').hidden = true; $('panel').hidden = false; $('salir').hidden = false;
        recargar();
        window.dispatchEvent(new CustomEvent('pg:sesion', { detail: sesion }));
    }
    $('acceso').addEventListener('submit', async ev => {
        ev.preventDefault();
        const f = ev.target, msg = f.querySelector('.msg'), btn = f.querySelector('.btn-generar');
        btn.disabled = true; msg.textContent = 'Entrando...';
        try {
            const s = await P.login(f.elements.usuario.value.trim(), f.elements.clave.value);
            if (!s) throw new Error('Usuario o contraseña incorrectos.');
            if (!P.puede(s, 'entrenamientos')) throw new Error('Tu usuario no tiene permiso para Crazy Pumas.');
            f.reset(); msg.textContent = ''; abrir(s);
        } catch (e) { msg.textContent = e.message; }
        btn.disabled = false;
    });
    $('salir').addEventListener('click', () => P.logout(location.pathname));
    // Al final de la carga, cuando los demás scripts ya escuchan la sesión
    window.addEventListener('load', async () => {
        const s = await P.validar();
        if (s && P.puede(s, 'entrenamientos')) abrir(s);
        else $('acceso').hidden = false;
    });
})();
