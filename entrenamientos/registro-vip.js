/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
// Registro VIP de Crazy Pumas: canje de código, usuario del equipo, edición y métricas (sql/60 y 61)
(function () {
    const $ = id => document.getElementById(id);
    const CLAVE = 'pumas_crazy_token';
    const ficha = $('ficha'), canjear = $('panelCanjear'), entrar = $('panelEntrar'), tabs = document.querySelector('.rv-tabs');
    const imagenes = { logo: null, escuadra: null, foto0: null, foto1: null, foto2: null, foto3: null };
    // lado mayor inicial y largo máximo del texto base64 (la base revisa los mismos límites)
    const LIMITE = { logo: [500, 160000], escuadra: [1280, 360000], foto: [900, 220000] };
    let codigo = '', token = null, equipo = null, procesando = 0;

    const leerToken = () => { try { return sessionStorage.getItem(CLAVE); } catch (e) { return null; } };
    const guardarToken = t => { token = t; try { t ? sessionStorage.setItem(CLAVE, t) : sessionStorage.removeItem(CLAVE); } catch (e) { } };

    async function rpc(nombre, args) {
        const db = window.PumasPortal && window.PumasPortal.db();
        if (!db) throw new Error('No se pudo conectar. Revisa tu internet y recarga.');
        const { data, error } = await db.rpc(nombre, args);
        if (error) throw new Error(error.code === 'PGRST202' ? 'El registro todavía no está activo. Avisa al staff de Pumas.' : error.message);
        return data;
    }

    function aviso(el, texto, tipo) { el.textContent = texto; el.className = 'rv-msg' + (tipo ? ' ' + tipo : ''); }

    async function conBoton(form, msg, espera, accion) {
        const btn = form.querySelector('.rv-btn');
        btn.disabled = true; aviso(msg, espera);
        try { await accion(); }
        catch (e) { aviso(msg, e.message, 'error'); }
        finally { btn.disabled = false; }
    }

    /* ---------- Roster ---------- */
    function tarjeta(rol, i) {
        const titular = rol === 'titular';
        const div = document.createElement('div');
        div.className = 'rv-jug';
        div.dataset.rol = rol;
        div.innerHTML = `<h3>${titular ? 'Titular' : 'Suplente'} ${i + 1}</h3>
            <label>Nick <input data-c="nick" maxlength="24" autocomplete="off" spellcheck="false"></label>
            <label>ID de Free Fire <input data-c="id" maxlength="14" inputmode="numeric" autocomplete="off"></label>
            ${titular ? `<label class="rv-foto" data-img="foto${i}"><span>Foto (opcional)</span><input type="file" accept="image/png,image/jpeg,image/webp"><img alt="" hidden></label>` : ''}`;
        return div;
    }
    for (let i = 0; i < 4; i++) $('titulares').appendChild(tarjeta('titular', i));
    for (let i = 0; i < 2; i++) $('suplentes').appendChild(tarjeta('suplente', i));

    /* ---------- Imágenes: se achican en el navegador antes de enviarlas ---------- */
    function cargarImagen(src) {
        return new Promise((ok, mal) => {
            const img = new Image();
            img.onload = () => ok(img);
            img.onerror = () => mal(new Error('No se pudo leer esa imagen. Usa PNG, JPG o WebP.'));
            img.src = src;
        });
    }
    async function achicar(archivo, [lado, maximo]) {
        const url = URL.createObjectURL(archivo);
        try {
            const img = await cargarImagen(url);
            for (let l = lado, q = .86; l >= 200; l = Math.round(l * .82), q = Math.max(.7, q - .04)) {
                const k = Math.min(1, l / Math.max(img.width, img.height));
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(img.width * k));
                c.height = Math.max(1, Math.round(img.height * k));
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                // Safari no escribe WebP: devuelve PNG, que también conserva el fondo transparente
                const datos = c.toDataURL('image/webp', q);
                if (datos.length <= maximo) return datos;
            }
            throw new Error('Esa imagen pesa demasiado. Prueba con otra más liviana.');
        } finally { URL.revokeObjectURL(url); }
    }
    function pintarImagen(nombre, datos) {
        imagenes[nombre] = datos || null;
        const img = ficha.querySelector(`[data-img="${nombre}"] img`);
        img.hidden = !datos;
        if (datos) img.src = datos; else img.removeAttribute('src');
    }
    ficha.addEventListener('change', async e => {
        const caja = e.target.closest('[data-img]');
        if (!caja || !e.target.files || !e.target.files[0]) return;
        const nombre = caja.dataset.img;
        procesando++; aviso($('fichaMsg'), 'Preparando imagen...');
        try {
            pintarImagen(nombre, await achicar(e.target.files[0], LIMITE[nombre.startsWith('foto') ? 'foto' : nombre]));
            aviso($('fichaMsg'), '');
        } catch (err) { aviso($('fichaMsg'), err.message, 'error'); e.target.value = ''; }
        finally { procesando--; }
    });

    /* ---------- Datos del formulario ---------- */
    function datos() {
        const f = ficha.elements;
        const d = {};
        ['nombre', 'tag', 'representante', 'telefono', 'pais', 'instagram'].forEach(k => { d[k] = f[k].value.trim(); });
        d.logo = imagenes.logo; d.escuadra = imagenes.escuadra;
        let titular = 0;
        d.jugadores = [...ficha.querySelectorAll('.rv-jug')].map(div => {
            const rol = div.dataset.rol;
            const j = { rol, nick: div.querySelector('[data-c="nick"]').value.trim(), id: div.querySelector('[data-c="id"]').value.trim() };
            if (rol === 'titular') j.foto = imagenes['foto' + titular++];
            return j;
        }).filter(j => j.rol === 'titular' || j.nick || j.id);
        return d;
    }
    function revisar(d) {
        if (!d.nombre || !d.tag || !d.representante) return 'Completa nombre del equipo, tag y representante.';
        if (d.telefono.replace(/\D/g, '').length < 7) return 'Escribe un número de WhatsApp válido.';
        if (d.jugadores.some(j => !j.nick || !/^\d{6,14}$/.test(j.id))) return 'Cada jugador necesita su nick y su ID de Free Fire (solo números).';
        if (new Set(d.jugadores.map(j => j.id)).size !== d.jugadores.length) return 'Hay un ID repetido en el roster.';
        return '';
    }
    function llenar(e) {
        const f = ficha.elements;
        ['nombre', 'tag', 'representante', 'telefono', 'pais', 'instagram'].forEach(k => { f[k].value = e[k] || ''; });
        pintarImagen('logo', e.logo); pintarImagen('escuadra', e.escuadra);
        const cajas = [...ficha.querySelectorAll('.rv-jug')];
        ['titular', 'suplente'].forEach(rol => {
            const lista = e.jugadores.filter(j => j.rol === rol);
            cajas.filter(c => c.dataset.rol === rol).forEach((c, i) => {
                c.querySelector('[data-c="nick"]').value = lista[i] ? lista[i].nick : '';
                c.querySelector('[data-c="id"]').value = lista[i] ? lista[i].id : '';
                if (rol === 'titular') pintarImagen('foto' + i, lista[i] && lista[i].foto);
            });
        });
        f.nombre.readOnly = e.estado === 'APROBADO';
    }

    // Lo que el equipo ya escribió al inscribirse no se vuelve a pedir
    function precargar(p) {
        ['nombre', 'tag', 'telefono', 'instagram'].forEach(k => { ficha.elements[k].value = p[k] || ''; });
        ficha.elements.nombre.readOnly = true;
        if (p.logo) pintarImagen('logo', p.logo);
    }

    /* ---------- Métricas en los entrenamientos ---------- */
    async function metricas() {
        const caja = $('metricas');
        const esc = window.PumasPortal.escaparHtml;
        caja.hidden = false;
        const cuerpo = caja.querySelector('div');
        try {
            const m = await rpc('crazy_mis_metricas', { p_token: token });
            const r = m.resumen;
            if (!r.salas) { cuerpo.innerHTML = '<p class="rv-nota">Todavía no hay resultados con el nombre de tu equipo. Aparecen cuando el staff sube un entrenamiento que jugaste.</p>'; return; }
            const cifra = (v, t) => `<div><b>${Number(v).toLocaleString('es')}</b><span>${t}</span></div>`;
            const tabla = (titulos, filas) => `<div class="rv-scroll"><table><thead><tr>${titulos.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
            cuerpo.innerHTML = `<div class="rv-cifras">${cifra(r.entrenos, 'Entrenos')}${cifra(r.salas, 'Salas')}${cifra(r.booyahs, 'Booyahs')}${cifra(r.kills, 'Kills')}${cifra(r.puntos, 'Puntos')}${cifra(r.top, 'Posición media')}</div>
                <h3>Jugadores</h3>${tabla(['Nick', 'Salas', 'Kills', 'Daño', 'HS'], m.jugadores.map(j => [esc(j.nick), j.salas, j.kills, j.dano, j.headshots]))}
                <h3>Últimos entrenos</h3>${tabla(['Fecha', 'Salas', 'Kills', 'Puntos', 'Booyah'], m.entrenos.map(e => [new Date(e.fecha).toLocaleDateString('es', { day: '2-digit', month: '2-digit' }), e.salas, e.kills, e.puntos, e.booyahs]))}`;
        } catch (err) { cuerpo.innerHTML = `<p class="rv-msg error">${esc(err.message)}</p>`; }
    }

    /* ---------- Pantallas ---------- */
    function modoVip(e) {
        equipo = e; llenar(e);
        tabs.hidden = canjear.hidden = entrar.hidden = true;
        ficha.hidden = false; $('barraVip').hidden = false;
        $('cuenta').hidden = true; $('acepto').hidden = true;
        $('quien').textContent = e.usuario;
        $('estado').textContent = e.estado === 'APROBADO' ? 'equipo aprobado' : e.estado === 'RECHAZADO' ? 'registro rechazado' : 'en revisión';
        $('btnGuardar').textContent = 'Guardar cambios';
        metricas();
    }
    function pestana(cual) {
        ['Canjear', 'Entrar'].forEach(n => {
            $('tab' + n).setAttribute('aria-selected', String(n === cual));
            $('panel' + n).hidden = n !== cual;
        });
        ficha.hidden = true;
    }
    $('tabCanjear').addEventListener('click', () => pestana('Canjear'));
    $('tabEntrar').addEventListener('click', () => pestana('Entrar'));

    canjear.addEventListener('submit', e => {
        e.preventDefault();
        const msg = canjear.querySelector('.rv-msg');
        const valor = canjear.elements.codigo.value.trim().toUpperCase();
        if (!valor) { aviso(msg, 'Escribe tu código.', 'error'); return; }
        conBoton(canjear, msg, 'Revisando código...', async () => {
            const r = await rpc('vip_validar_codigo', { p_codigo: valor });
            if (!r || !r.ok) throw new Error('El código no es válido, ya se usó o venció. Pide uno nuevo al staff de Pumas.');
            codigo = valor;
            const previo = await rpc('vip_mi_registro', { p_codigo: valor });
            if (previo) precargar(previo);
            aviso(msg, '');
            tabs.hidden = canjear.hidden = true;
            ficha.hidden = false;
            ficha.elements.usuario.focus();
        });
    });

    entrar.addEventListener('submit', e => {
        e.preventDefault();
        const msg = entrar.querySelector('.rv-msg');
        conBoton(entrar, msg, 'Entrando...', async () => {
            const r = await rpc('crazy_entrar', { p_usuario: entrar.elements.usuario.value, p_clave: entrar.elements.clave.value });
            if (!r.ok) throw new Error(r.error);
            guardarToken(r.token); entrar.reset(); aviso(msg, ''); modoVip(r.equipo);
        });
    });

    ficha.addEventListener('submit', e => {
        e.preventDefault();
        const msg = $('fichaMsg');
        const d = datos();
        const f = ficha.elements;
        let falta = procesando ? 'Espera a que terminen de cargar las imágenes.' : revisar(d);
        if (!falta && !token) {
            if (!/^[a-z0-9._-]{3,24}$/.test(f.usuario.value.trim().toLowerCase())) falta = 'Usuario: 3 a 24 letras, números, punto o guion.';
            else if (f.clave.value.length < 8) falta = 'La contraseña necesita al menos 8 caracteres.';
            else if (!f.acepto.checked) falta = 'Marca la autorización de fotos y datos.';
        }
        if (falta) { aviso(msg, falta, 'error'); return; }
        conBoton(ficha, msg, 'Guardando...', async () => {
            if (token) {
                const r = await rpc('crazy_guardar', { p_token: token, p_datos: d });
                modoVip(r.equipo);
                aviso(msg, 'Cambios guardados.', 'ok');
            } else {
                const r = await rpc('crazy_activar', { p_codigo: codigo, p_usuario: f.usuario.value, p_clave: f.clave.value, p_datos: d });
                guardarToken(r.token); f.clave.value = ''; modoVip(r.equipo);
                aviso(msg, 'Usuario VIP activado. Guarda tu usuario y contraseña para volver a entrar.', 'ok');
            }
        });
    });

    $('btnSalir').addEventListener('click', async () => {
        try { await rpc('crazy_salir', { p_token: token }); } catch (e) { }
        guardarToken(null);
        location.reload();
    });

    $('btnDescargar').addEventListener('click', async e => {
        const btn = e.currentTarget;
        btn.disabled = true;
        try { await window.RosterVip.descargar(equipo); }
        catch (err) { aviso($('fichaMsg'), err.message, 'error'); }
        finally { btn.disabled = false; }
    });

    // Recién inscrito en vip.html: el código llega guardado en esta pestaña, sin ponerlo en el enlace
    let recien = null;
    try { recien = sessionStorage.getItem('pumas_crazy_codigo'); sessionStorage.removeItem('pumas_crazy_codigo'); } catch (e) { }
    if (leerToken()) {
        token = leerToken();
        rpc('crazy_mi_equipo', { p_token: token }).then(modoVip).catch(() => guardarToken(null));
    } else if (recien) {
        canjear.elements.codigo.value = recien;
        canjear.requestSubmit();
    }
})();
