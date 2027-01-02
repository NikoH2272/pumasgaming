/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Formato Especial de 120: pestañas y lista de equipos. Grupos y tablas los pinta bloque-tablas.js;
   tandas y aprobaciones, bloque-privado.js; los edits, bloque-edits.js. */
(function () {
    'use strict';
    const P = window.PumasPortal, esc = P.escaparHtml, $ = id => document.getElementById(id);
    const aviso = t => { const a = $('f150Aviso') || $('bpAviso'); if (a) a.textContent = t || ''; };
    const rpc = async (n, a) => { const r = await P.db().rpc(n, a); if (r.error) throw Error(r.error.message); return r.data; };
    const admin = !!$('bpStaff');
    let cupo = null, equipos = [], logos = {};

    function ir(tab) {
        const b = document.querySelector(`[data-ir="${tab}"]`) || document.querySelector('[data-ir]');
        tab = b.dataset.ir;
        document.body.dataset.tab = tab;
        document.querySelectorAll('[data-ir]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
        document.querySelectorAll('[data-panel]').forEach(x => { x.hidden = !x.dataset.panel.split(' ').includes(tab); });
        // las vistas se dibujan al abrirlas; se avisa cuando ya cargaron todos los scripts
        setTimeout(() => document.dispatchEvent(new CustomEvent('f150:pestana', { detail: tab })), 0);
    }
    document.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { history.replaceState(null, '', '#' + b.dataset.ir); ir(b.dataset.ir); }));
    ir(location.hash.slice(1));

    async function cargar() {
        const d = await rpc('bloque_especial_ver', { p_cupo: $('beEvento').value || null });
        cupo = d.cupo; equipos = d.equipos || [];
        $('feBarra').style.setProperty('--lleno', Math.min(1, equipos.length / 120));
        const faltan = equipos.map(e => e.nombre).filter(n => !(n in logos));
        if (faltan.length) {
            const r = await P.db().rpc('salas_logos', { p_seccion: 'crazy', p_nombres: faltan });
            faltan.forEach(n => { logos[n] = r.data?.logos?.[n]?.url || ''; });
        }
        if ($('f150Equipos')) $('f150Equipos').innerHTML = equipos.map((e, i) => `<li>${logos[e.nombre] ? `<img src="${esc(logos[e.nombre])}" alt="" loading="lazy">` : `<i>${esc(e.nombre.slice(0, 2).toUpperCase())}</i>`}<span>${i + 1}. ${esc(e.nombre)}</span></li>`).join('') || '<li>Aún no hay equipos inscritos.</li>';
        if (admin && $('bpEvento').options.length && cupo && $('bpEvento').value !== String(cupo.id)) {
            $('bpEvento').value = cupo.id; $('bpEvento').dispatchEvent(new Event('change'));
        }
    }
    const refrescar = () => cargar().catch(e => aviso(e.message));
    // bloque-tablas.js reescribe el resumen cada vez que carga o cambia de bloque
    let turno;
    new MutationObserver(() => { clearTimeout(turno); turno = setTimeout(refrescar, 200); }).observe($('beResumen'), { childList: true });
    refrescar();
    if (!admin) return;

    new MutationObserver(refrescar).observe($('bpEvento'), { childList: true });
    $('f150Revisar').addEventListener('click', () => { history.replaceState(null, '', '#logos'); ir('logos'); });
    $('f150Crear').addEventListener('submit', async e => {
        e.preventDefault();
        const boton = e.target.querySelector('button'); boton.disabled = true;
        try {
            const titulo = $('f150Titulo').value.trim(), fecha = new Date(`${$('f150Dia').value}T11:00:00-05:00`).toISOString(), tanda = $('f150Tanda').value.trim();
            const hecho = await rpc('ent_admin_crear', { p_token: P.sesion()?.token, p_staff: [], p_fila: { titulo: /bloque especial/i.test(titulo) ? titulo : 'Bloque Especial ' + titulo, fecha, cupos_totales: 120, tipo: 'PUBLICO', link_grupo: $('f150Link').value.trim(), cierra_en: fecha } });
            if (tanda !== '') await rpc('bloque_tanda_guardar', { p_token: P.sesion()?.token, p_cupo: hecho.id, p_abiertos: Math.max(0, +tanda || 0) });
            location.reload();
        } catch (err) { $('bpAviso').textContent = err.message; boton.disabled = false; }
    });
    $('f150Borrar').addEventListener('click', async () => {
        if (!cupo) return;
        if (!confirm(`¿Borrar «${cupo.titulo}» con sus ${equipos.length} inscritos y sus tablas? No se puede deshacer.`)) return;
        try { await rpc('ent_admin_borrar', { p_token: P.sesion()?.token, p_id: cupo.id }); location.reload(); }
        catch (err) { $('bpAviso').textContent = err.message; }
    });
})();
