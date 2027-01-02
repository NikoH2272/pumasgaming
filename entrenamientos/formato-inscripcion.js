/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Inscripción al Formato Especial: sin hora, con logo, letras, Instagram y país obligatorios, y filtro antibot. */
(function () {
    'use strict';
    const P = window.PumasPortal, L = window.FormatoLogo, $ = id => document.getElementById(id), esc = P.escaparHtml;
    const PAISES = ['Colombia', 'México', 'Argentina', 'Perú', 'Chile', 'Venezuela', 'Ecuador', 'Bolivia', 'Paraguay', 'Uruguay', 'Guatemala', 'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Panamá', 'República Dominicana', 'Estados Unidos', 'España', 'Brasil', 'Otro país'];
    const es150 = new URLSearchParams(location.search).get('e') === '150';
    const PAGINA = es150 ? 'formato-especial-150.html' : 'formato-especial.html';
    let cupo = null, captcha = '', widget = null, inscrito = null, vip = null;
    const codigo = new URLSearchParams(location.search).get('vip');     // link VIP que da el staff
    const aviso = (t, ok) => { const a = $('fiAviso'); a.textContent = t || ''; a.className = ok ? 'ok' : ''; };

    $('fiPais').innerHTML = '<option value="">Elige el país…</option>' + PAISES.map(p => `<option>${p}</option>`).join('');

    $('fiLogo').addEventListener('change', async e => {
        const f = e.target.files[0], vista = $('fiVista'), nota = $('fiFondo');
        nota.textContent = ''; vista.innerHTML = '';
        if (!f) return;
        const url = URL.createObjectURL(f);
        vista.innerHTML = `<img src="${url}" alt="Vista previa del logo">`;
        if (await L.tieneFondo(url)) nota.textContent = 'Tu logo tiene fondo. Se ve mejor un PNG sin fondo: el staff puede pedirte otro.';
    });

    async function verificacion() {
        const { data: sitio } = await P.db().rpc('cupo_captcha_sitio');
        if (!sitio) return;                       // sin claves de Turnstile en la base no hay casilla
        await new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
        widget = window.turnstile.render('#fiCaptcha', { sitekey: sitio, theme: 'dark', callback: t => { captcha = t; }, 'expired-callback': () => { captcha = ''; } });
    }

    async function pintarEstado() {
        if (codigo) {
            const { data, error } = await P.db().rpc('formato_especial_vip_ver', { p_codigo: codigo });
            if (error || !data) { $('fiEstado').textContent = 'Este link ya no sirve: pide otro al staff.'; return; }
            vip = data;
            $('fiEstado').textContent = `Cupo VIP reservado para ${data.equipo}`;
            $('fiEquipo').value = data.equipo; $('fiEquipo').readOnly = true;
            $('fiEnviar').textContent = data.listo ? 'Actualizar mis datos' : 'Guardar datos y logo';
            $('fiForm').hidden = false;
            await pintarGrupo();
            return;
        }
        const { data, error } = await P.db().rpc(es150 ? 'bloque_especial_ver' : 'formato_especial_ver', { p_cupo: null });
        if (error) throw new Error(error.message);
        cupo = data.cupo;
        if (es150 && cupo) {                              // la hora, el estado y la tanda del de 150 van aparte
            const [p, t] = await Promise.all([P.db().from('entrenamientos_programados').select('estado,publicar_en').eq('id', cupo.id).single(), P.db().rpc('bloque_tandas')]);
            Object.assign(cupo, p.data || {});
            data.datos = { abiertos: t.data?.[cupo.id] ?? null };
        }
        const n = (data.equipos || []).length, ceja = document.querySelector('.fe-ceja');
        if (ceja && es150) ceja.textContent = 'Bloque especial · 120 equipos';
        else if (ceja && cupo?.cupos_totales === 28) ceja.textContent = 'Bloque especial · A × B × C × D';
        const abre = cupo?.publicar_en ? new Date(cupo.publicar_en) : null;
        if (abre && abre > new Date()) {                 // todavía no es la hora: se avisa y se abre sola
            $('fiEstado').textContent = 'Abren ' + abre.toLocaleString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
            $('fiForm').hidden = true;
            setTimeout(() => pintarEstado().catch(console.error), Math.min(abre - Date.now() + 1000, 60000));
            return;
        }
        const tope = Math.min(cupo?.cupos_totales || 0, data.datos?.abiertos ?? cupo?.cupos_totales ?? 0);   // por tandas
        const abierto = cupo && cupo.estado === 'ABIERTO' && n < tope;
        if (cupo && !abierto && n < cupo.cupos_totales && !inscrito) setTimeout(() => pintarEstado().catch(console.error), 30000);   // se abre sola
        $('fiEstado').textContent = !cupo ? 'Pronto abrimos las inscripciones.' : abierto ? `Quedan ${tope - n} ${tope < cupo.cupos_totales ? 'cupos en esta tanda' : `de ${cupo.cupos_totales} cupos`} · el horario de tu grupo sale después del sorteo` : n < cupo.cupos_totales ? 'Esta tanda ya se llenó. En un rato abrimos más cupos.' : 'Cupos agotados.';
        if (!inscrito) $('fiForm').hidden = !abierto;
    }

    // el equipo VIP marca su grupo; cada opción dice a qué hora juega
    async function pintarGrupo() {
        const { data, error } = await P.db().rpc('formato_especial_vip_grupo', { p_codigo: codigo });
        if (error || !data) return;
        const dia = new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', day: 'numeric', month: 'short' });
        const hora = new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', hour: '2-digit', minute: '2-digit', hour12: false });
        const horarios = g => Object.entries(data.horarios || {}).filter(([k, x]) => k.includes(g) && x?.fecha).map(([, x]) => new Date(x.fecha)).sort((a, b) => a - b);
        const cuando = g => { const h = horarios(g); return h.length ? `${dia.format(h[0])} · COL ${h.map(x => hora.format(x)).join(' / ')}` : 'horario por confirmar'; };
        const nota = $('fiGrupoNota');
        if (data.sorteado || data.cerrado) {
            nota.textContent = data.elegido ? `Tu grupo: ${data.elegido} · ${cuando(data.elegido)}` : data.sorteado ? 'Los grupos ya se sortearon.' : 'La elección de grupo ya cerró: tu grupo sale en el sorteo.';
            nota.hidden = false;
            $('fiGrupoCaja').hidden = true;
            return;
        }
        $('fiGrupo').innerHTML = '<option value="">Sin preferencia (sorteo)</option>' + data.grupos.map(g => {
            const lleno = !data.libres[g] && data.elegido !== g;
            return `<option value="${g}"${data.elegido === g ? ' selected' : ''}${lleno ? ' disabled' : ''}>Grupo ${g} · ${esc(cuando(g))}${lleno ? ' · lleno' : ''}</option>`;
        }).join('');
        $('fiGrupoCaja').hidden = false;
    }

    // el botón del grupo sale en grande aunque el logo falle: el cupo ya quedó guardado
    const botonGrupo = () => inscrito.link ? `<a class="fe-btn oro" style="display:block;width:100%;box-sizing:border-box;margin:16px 0;padding:22px 12px;font-size:1.7rem;text-align:center" href="${esc(inscrito.link)}" target="_blank" rel="noopener">ENTRAR AL GRUPO</a>` : '';

    async function subirLogo() {
        const b = $('fiReintentar'); b.hidden = true;
        aviso('Subiendo tu logo…');
        $('fiListo').innerHTML = `<h2>¡Equipo inscrito!</h2>${botonGrupo()}`;
        try {
            await L.subir(P.db(), inscrito.claves, inscrito.archivo);
            aviso('');
            $('fiListo').innerHTML = `<h2>¡Equipo inscrito!</h2><p><b>${esc(inscrito.claves.p_equipo)}</b> ya está en el bloque, con logo y letras.</p>
                ${botonGrupo()}
                <a class="fe-btn" href="${PAGINA}">Ver grupos y tablas</a>`;
        } catch (e) { aviso('Tu cupo quedó guardado, pero el logo no subió: ' + e.message); b.hidden = false; }
    }
    $('fiReintentar').addEventListener('click', subirLogo);
    $('fiOtroLogo').addEventListener('change', e => { if (inscrito && e.target.files[0]) { inscrito.archivo = e.target.files[0]; subirLogo(); } });

    $('fiForm').addEventListener('submit', async e => {
        e.preventDefault();
        const equipo = $('fiEquipo').value.trim().replace(/\s+/g, ' '), tel = ($('fiIndicativo').value + $('fiTel').value).replace(/[^\d+]/g, '');
        const letras = window.FormatoLetras.valor(), archivo = $('fiLogo').files[0];
        if (letras !== '*' && letras.length !== 2) return aviso('Marca 2 letras de tu equipo o «Tenemos todas».');
        if (!archivo) return aviso('El logo es obligatorio.');
        const boton = $('fiEnviar'); boton.disabled = true; aviso('Inscribiendo…');
        const grupo = vip && !$('fiGrupoCaja').hidden && $('fiGrupo').value;
        if (grupo) {
            const r = await P.db().rpc('formato_especial_vip_grupo', { p_codigo: codigo, p_grupo: grupo });
            if (r.error) { boton.disabled = false; aviso(r.error.message); await pintarGrupo(); return; }
        }
        const { data, error } = vip ? await P.db().rpc('formato_especial_vip_completar', { p_codigo: codigo, p_telefono: tel, p_instagram: $('fiInsta').value.trim(), p_pais: $('fiPais').value, p_letras: letras })
            : await P.db().rpc(es150 ? 'bloque_inscribir' : 'formato_especial_inscribir', {
            p_cupo: cupo.id, p_equipo: equipo, p_telefono: tel, p_instagram: $('fiInsta').value.trim(), p_pais: $('fiPais').value,
            p_letras: letras, p_captcha: captcha || null, p_trampa: $('fiWeb').value });
        if (error) {
            boton.disabled = false; aviso(error.message);
            if (widget !== null) { captcha = ''; window.turnstile.reset(widget); }
            return;
        }
        inscrito = { claves: { p_portal: 'entrenamientos', p_programado: vip ? vip.cupo : cupo.id, p_equipo: vip ? vip.equipo : equipo, p_telefono: tel }, archivo, link: vip ? vip.link : data.link };
        $('fiForm').hidden = true; $('fiListo').hidden = false;
        await subirLogo();
    });

    if (es150) document.querySelectorAll('a[href="formato-especial.html"]').forEach(a => { a.href = PAGINA; });
    (async () => {
        try { await pintarEstado(); if (!codigo) await verificacion(); }
        catch (e) { console.error(e); aviso('No se pudo cargar. Recarga la página.'); }
    })();
})();
