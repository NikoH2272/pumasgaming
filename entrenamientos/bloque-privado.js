/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Registro privado del Bloque Especial. Con #c=CODIGO: formulario del equipo. Sin código: panel de staff.
   El código va en el «#» para que no viaje al servidor ni quede en registros de visitas. */
(function () {
    'use strict';
    const HORARIOS = { A: '11:00 AM', B: '11:40 AM', C: '12:20 PM', D: '1:00 PM', E: '1:40 PM', F: '2:20 PM', G: '3:00 PM', H: '3:40 PM', I: '4:20 PM', J: '5:00 PM' };
    const P = window.PumasPortal, esc = P.escaparHtml, $ = id => document.getElementById(id);
    const ancla = window.bpHash || location.hash;
    const codigo = new URLSearchParams(ancla.slice(1)).get('c');
    // se devuelve a la dirección para que recargar o compartir no pierda el código
    if (codigo) history.replaceState(null, '', location.pathname + location.search + ancla);
    const aviso = t => { $('bpAviso').textContent = t; };
    const rpc = async (n, a) => { const r = await P.db().rpc(n, a); if (r.error) throw Error(r.error.message); return r.data; };
    const fecha = f => new Date(f).toLocaleDateString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long' });

    const PAISES = ['Colombia', 'México', 'Argentina', 'Perú', 'Chile', 'Venezuela', 'Ecuador', 'Bolivia', 'Paraguay', 'Uruguay', 'Guatemala', 'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Panamá', 'República Dominicana', 'Estados Unidos', 'España', 'Brasil', 'Otro país'];
    // link sin escoger horario (&sin=1): el grupo se asigna solo
    const sinHorario = new URLSearchParams(ancla.slice(1)).has('sin');
    // grupo de WhatsApp al que pasa el equipo al registrarse (&g=código). Va en el link, no escrito en la página.
    const codigoGrupo = v => (/(?:chat\.whatsapp\.com\/)?([A-Za-z0-9]{10,40})(?:[/?].*)?$/.exec((v || '').trim()) || [])[1] || '';
    const grupoWa = codigoGrupo(new URLSearchParams(ancla.slice(1)).get('g'));
    if ($('bpPais')) $('bpPais').innerHTML = '<option value="">Elige el país…</option>' + PAISES.map(p => `<option>${p}</option>`).join('');

    const tel = () => `${$('bpInd').value} ${$('bpTel').value.trim()}`;

    async function verPublico() {
        const d = await rpc('bloque_privado_ver', { p_codigo: codigo });
        $('bpInfo').textContent = `${d.titulo} · ${fecha(d.fecha)} · escoge el horario de tu primera fase (hora Colombia).`;
        const elegido = document.querySelector('[name=grupo]:checked')?.value;
        $('bpHorarios').innerHTML = Object.entries(HORARIOS).map(([g, h]) => {
            const quedan = Math.max(0, 15 - (d.ocupados[g] || 0));
            return `<label><input type="radio" name="grupo" value="${g}" required ${quedan ? '' : 'disabled'} ${elegido === g && quedan ? 'checked' : ''}>Grupo ${g}<small>${h} · ${quedan ? quedan + ' libres' : 'lleno'}</small></label>`;
        }).join('');
        if (sinHorario) {
            $('bpHorarios').hidden = true;
            $('bpInfo').textContent = `${d.titulo} · ${fecha(d.fecha)} · registra los datos de tu equipo.`;
            const libres = [...document.querySelectorAll('[name=grupo]:not(:disabled)')];
            if (elegido == null && libres.length) libres[Math.floor(Math.random() * libres.length)].checked = true;
        }
        $('bpForm').hidden = !d.abierto;
        if (!d.abierto) aviso('El registro privado ya cerró.');
    }

    $('bpForm').addEventListener('submit', async e => {
        e.preventDefault();
        const boton = e.target.querySelector('[type=submit]'); boton.disabled = true;
        try {
            const letras = window.FormatoLetras.valor();
            if (letras !== '*' && letras.length !== 2) throw Error('Marca 2 letras o «Tenemos todas».');
            const ig = $('bpInsta').value.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?(instagram\.com\/)?@?|\/.*$|\?.*$/g, '');
            if (!/^[a-z0-9._]{2,30}$/.test(ig)) throw Error('Escribe el usuario de Instagram sin espacios, por ejemplo @tuequipo.');
            const r = await rpc('bloque_privado_inscribir', { p_codigo: codigo, p_equipo: $('bpEquipo').value.trim(), p_telefono: tel(), p_grupo: document.querySelector('[name=grupo]:checked')?.value });
            if (r.estado !== 'negado') await rpc('bloque_privado_datos', { p_codigo: codigo, p_equipo: $('bpEquipo').value.trim(), p_telefono: tel(), p_instagram: $('bpInsta').value.trim(), p_pais: $('bpPais').value, p_letras: letras, p_vip: !sinHorario });
            await verPublico();
            let logo = '';
            const archivo = $('bpLogo').files[0];
            if (archivo && r.estado !== 'negado') {
                try { await window.subirLogoBloque(P.db(), $('bpEquipo').value.trim(), tel(), archivo); logo = ' Tu logo quedó guardado.'; }
                catch (err) { logo = ` El logo no se guardó: ${err.message}`; }
            }
            aviso(sinHorario ? (r.estado === 'negado' ? 'Tu solicitud no fue aprobada. Escribe al staff.' : 'Registro enviado. El staff lo revisa.' + logo) : { aprobado: `Inscrito en el grupo ${r.grupo}, ${HORARIOS[r.grupo]}.`, pendiente: `Solicitud enviada (grupo ${r.grupo}, ${HORARIOS[r.grupo]}). El staff debe aprobarla; el horario no queda reservado hasta entonces.`, negado: 'Tu solicitud no fue aprobada. Escribe al staff.' }[r.estado] + logo);
            if (grupoWa && r.estado !== 'negado') {
                const url = 'https://chat.whatsapp.com/' + grupoWa;
                $('bpAviso').insertAdjacentHTML('beforeend', `<a class="fe-btn oro" style="display:block;width:100%;box-sizing:border-box;margin:16px 0;padding:22px 12px;font-size:1.7rem;text-align:center;background:#D8C395;color:#141414;border-radius:10px;font-weight:800;text-decoration:none" href="${url}" rel="noopener">ENTRAR AL GRUPO</a>`);
                if (!logo.includes('no se guardó')) setTimeout(() => { location.href = url; }, 2500);
            }
        } catch (err) { aviso(err.message); }
        finally { boton.disabled = false; }
    });

    let datos = null;
    document.head.insertAdjacentHTML('beforeend', `<style>
        #bpSolicitudes,#bpNegados ul,#bpVip ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;padding:0;list-style:none}
        :is(#bpSolicitudes,#bpNegados,#bpVip) li{display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:12px;border:1px solid rgba(216,195,149,.25);border-radius:10px;overflow-wrap:anywhere;text-align:center}
        :is(#bpSolicitudes,#bpNegados,#bpVip) li>span{flex:1}
        :is(#bpSolicitudes,#bpNegados,#bpVip) .bp-logo{aspect-ratio:1;border-radius:8px;overflow:hidden;background:repeating-conic-gradient(#8a8a8a 0 25%,#d6d6d6 0 50%) 0 0/20px 20px}
        :is(#bpSolicitudes,#bpNegados,#bpVip) .bp-logo img{display:block;width:100%;height:100%;object-fit:contain}
        :is(#bpSolicitudes,#bpNegados,#bpVip) .bp-fondo{padding:4px;border-radius:6px;font-size:.85rem;background:#2a2a2a}
        :is(#bpSolicitudes,#bpNegados,#bpVip) .bp-fondo.bien{background:#14532d;color:#bbf7d0}
        :is(#bpSolicitudes,#bpNegados,#bpVip) .bp-fondo.mal{background:#7f1d1d;color:#fecaca}
        #bpVip{border:2px solid var(--primary,#D8C395);border-radius:12px;padding:0 12px;margin-bottom:16px}
        #bpNegados summary{cursor:pointer;min-height:44px;line-height:44px}
    </style>`);
    function pintarLinkSin() {
        if (!$('bpLinkSin') || !datos?.link) return;
        const g = codigoGrupo($('bpGrupoWa')?.value);
        $('bpLinkSin').value = `${$('bpLink').value}&sin=1${g ? '&g=' + g : ''}`;
    }
    if ($('bpGrupoWa')) {
        $('bpGrupoWa').value = localStorage.getItem('bpGrupoWa') || '';
        $('bpGrupoWa').addEventListener('input', () => { localStorage.setItem('bpGrupoWa', $('bpGrupoWa').value.trim()); pintarLinkSin(); });
    }
    async function admin(accion = 'ver', payload = {}) {
        const cupo = $('bpEvento').value;
        datos = await rpc('bloque_privado_admin', { p_token: P.sesion()?.token, p_cupo: cupo, p_accion: accion, p_payload: payload });
        const l = datos.link;
        $('bpCrear').textContent = l ? 'Cambiar link (anula el anterior)' : 'Crear link';
        $('bpActivo').hidden = !l; $('bpPanel').hidden = !l;
        if (!l) return;
        $('bpActivo').textContent = l.activo ? 'Cerrar link' : 'Abrir link';
        $('bpLink').value = `${new URL('bloque-privado.html', location.href).href}#c=${l.codigo}`;
        pintarLinkSin();
        // No pisa lo que el staff esté escribiendo al aprobar.
        if (accion === 'ver' || accion === 'lista') $('bpLista').value = (l.lista || []).join('\n');
        const s = datos.solicitudes, n = e => s.filter(x => x.estado === e).length;
        $('bpTotal').textContent = `${n('pendiente')} por revisar · ${n('aprobado')} aprobados · ${n('negado')} negados`;
        $('bpSolicitudes').innerHTML = s.map(x => `<li><span><b>${esc(x.equipo)}</b> · ${esc(x.telefono)}<br>${x.letras ? `Letras ${x.letras === '*' ? 'todas' : esc(x.letras)} · ${esc(x.pais)} · <a href="https://instagram.com/${esc(x.instagram)}" target="_blank" rel="noopener">@${esc(x.instagram)}</a>` : 'Sin letras ni Instagram'}<br>Grupo ${esc(x.grupo)} ${HORARIOS[x.grupo]} · ${esc(x.estado)}${x.nota ? ' · ⚠ ' + esc(x.nota) : ''}</span>${x.estado !== 'aprobado' ? `<button type="button" data-aprobar="${x.id}">Aprobar</button>` : ''}${x.estado !== 'negado' ? `<button type="button" data-negar="${x.id}">${x.estado === 'aprobado' ? 'Quitar' : 'Negar'}</button>` : ''}</li>`).join('') || '<li>Aún no hay registros.</li>';
        // logo grande sobre cuadriculado: si trae fondo, se ve como un cuadro sólido y además lo dice
        const logos = (await P.db().rpc('salas_logos', { p_seccion: 'crazy', p_nombres: s.map(x => x.equipo) })).data?.logos || {};
        [...$('bpSolicitudes').querySelectorAll('li')].forEach(async (li, i) => {
            if (!s[i]) return;
            const url = logos[s[i].equipo]?.url;
            li.insertAdjacentHTML('afterbegin', `<div class="bp-logo">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="Logo de ${esc(s[i].equipo)}" loading="lazy"></a>` : ''}</div><b class="bp-fondo">${url ? 'Revisando fondo…' : 'SIN LOGO'}</b>`);
            const marca = li.querySelector('.bp-fondo');
            if (!url) { marca.className = 'bp-fondo mal'; return; }
            const con = await window.FormatoLogo?.tieneFondo(url).catch(() => null);
            marca.textContent = con == null ? 'Míralo en el cuadro' : con ? 'TIENE FONDO' : 'SIN FONDO';
            if (con != null) marca.className = 'bp-fondo ' + (con ? 'mal' : 'bien');
        });
        // los que entraron por el link VIP van en su propia sección, para no revolver los logos
        if (!$('bpVip')) $('bpSolicitudes').insertAdjacentHTML('beforebegin', '<section id="bpVip"><h3></h3><ul></ul></section><h3 id="bpResto">Registro normal</h3>');
        const vips = [...$('bpSolicitudes').children].filter((li, i) => s[i]?.vip && s[i].estado !== 'negado');
        const todos = [...$('bpSolicitudes').children];
        $('bpVip').querySelector('h3').textContent = `Registro VIP (${vips.length})`;
        // los negados van aparte y cerrados, para que no estorben
        if (!$('bpNegados')) $('bpSolicitudes').insertAdjacentHTML('afterend', '<details id="bpNegados"><summary></summary><ul></ul></details>');
        const negados = todos.filter((li, i) => s[i]?.estado === 'negado');
        $('bpNegados').hidden = !negados.length;
        $('bpNegados').querySelector('summary').textContent = `Negados (${negados.length})`;
        $('bpNegados').querySelector('ul').replaceChildren(...negados);
        $('bpVip').querySelector('ul').replaceChildren(...vips);
        $('bpVip').hidden = $('bpResto').hidden = !vips.length;
    }

    // Link público por tandas: cuántos inscritos admite en total
    let tandas = {}, dentro = 0;
    async function pintarTanda() {
        const cupo = $('bpEvento').value;
        const [t, d] = await Promise.all([rpc('bloque_tandas', {}), rpc('bloque_especial_ver', { p_cupo: cupo })]);
        tandas = t || {}; dentro = (d.equipos || []).length;
        const a = tandas[cupo];
        $('bpTandaEstado').textContent = `${a == null ? 'Abiertos los 150 cupos' : `Quedan ${Math.max(0, a - dentro)} de esta tanda`} · ${dentro} / 150 inscritos`;
    }

    async function accion(fn) {
        try { aviso(''); await fn(); } catch (err) { aviso(err.message); }
    }

    $('bpStaff').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        accion(async () => {
            if (b.id === 'bpCrear') { if (!datos?.link || confirm('El link anterior dejará de funcionar. ¿Crear otro?')) await admin('link'); }
            else if (b.id === 'bpActivo') await admin('activo', { activo: !datos.link.activo });
            else if (b.id === 'bpVer') { await admin(); await pintarTanda(); }
            else if (b.dataset.tanda) {
                await pintarTanda();
                const n = Math.max(1, Math.floor(+$('bpTanda').value || 10));
                const abiertos = b.dataset.tanda === 'abrir' ? Math.min(150, dentro + n) : b.dataset.tanda === 'cerrar' ? dentro : null;
                await rpc('bloque_tanda_guardar', { p_token: P.sesion()?.token, p_cupo: $('bpEvento').value, p_abiertos: abiertos });
                await pintarTanda(); aviso('Tanda actualizada.');
            }
            else if (b.id === 'bpCopiar') { await navigator.clipboard.writeText($('bpLink').value); aviso('Link copiado.'); }
            else if (b.id === 'bpCopiarSin') { await navigator.clipboard.writeText($('bpLinkSin').value); aviso('Link copiado.'); }
            else if (b.id === 'bpGuardar') { await admin('lista', { lista: $('bpLista').value.split('\n').map(x => x.trim()).filter(Boolean) }); aviso('Lista guardada.'); }
            else if (b.dataset.aprobar) await admin('aprobar', { id: b.dataset.aprobar });
            else if (b.dataset.negar && confirm('¿Negar o quitar este equipo?')) await admin('negar', { id: b.dataset.negar });
        });
    });
    $('bpEvento').addEventListener('change', () => accion(async () => { await admin(); await pintarTanda(); }));

    (async () => {
        if (codigo) return accion(verPublico);
        const s = await P.validar().catch(() => null);
        if (!s || !P.puede(s, 'entrenamientos')) { $('bpAviso').innerHTML = 'Necesitas el link completo. ¿Eres del staff? <a href="login.html">Inicia sesión</a>.'; return; }
        $('bpStaff').hidden = false;
        accion(async () => {
            const d = await rpc('bloque_especial_ver', { p_cupo: null });
            if (!d.cupos.length) throw Error('Primero crea el evento «Bloque Especial» con 150 cupos.');
            // La lista viene por fecha, del más nuevo al más viejo: el primero es el que está en inscripción.
            $('bpEvento').innerHTML = d.cupos.map(c => `<option value="${esc(c.id)}">${esc(c.titulo)} · ${esc(fecha(c.fecha))}${c.en_juego ? ' · en juego' : ''}</option>`).join('');
            await admin();
            await pintarTanda();
        });
    })();
})();
