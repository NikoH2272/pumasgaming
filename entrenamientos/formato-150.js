/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Formato Especial de 150: pestañas y lista de equipos. Grupos y tablas los pinta bloque-tablas.js;
   tandas y aprobaciones, bloque-privado.js; los edits, bloque-edits.js. */
(function () {
    'use strict';
    const P = window.PumasPortal, esc = P.escaparHtml, $ = id => document.getElementById(id);
    const aviso = t => { $('f150Aviso').textContent = t || ''; };
    const rpc = async (n, a) => { const r = await P.db().rpc(n, a); if (r.error) throw Error(r.error.message); return r.data; };
    const admin = !!$('bpStaff');
    let cupo = null, equipos = [], logos = {};

    function ir(tab) {
        const b = document.querySelector(`[data-ir="${tab}"]`) || document.querySelector('[data-ir]');
        tab = b.dataset.ir;
        document.body.dataset.tab = tab;
        document.querySelectorAll('[data-ir]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
        document.querySelectorAll('[data-panel]').forEach(x => { x.hidden = !x.dataset.panel.split(' ').includes(tab); });
    }
    document.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { history.replaceState(null, '', '#' + b.dataset.ir); ir(b.dataset.ir); }));
    ir(location.hash.slice(1));

    // logos.proyectn.com no deja leer el archivo desde otra web: se pide por la ruta de proyectn.com
    const legible = url => {
        const m = /^https:\/\/logos\.proyectn\.com\/((?:equipos|cupos)\/.+\.webp)$/.exec(url || '');
        return m ? 'https://proyectn.com/api/logos-obs/archivo?k=' + encodeURIComponent(m[1]) : url;
    };
    async function cargar() {
        const d = await rpc('bloque_especial_ver', { p_cupo: $('beEvento').value || null });
        cupo = d.cupo; equipos = d.equipos || [];
        $('feBarra').style.setProperty('--lleno', Math.min(1, equipos.length / 150));
        const faltan = equipos.map(e => e.nombre).filter(n => !(n in logos));
        if (faltan.length) {
            const r = await P.db().rpc('salas_logos', { p_seccion: 'crazy', p_nombres: faltan });
            faltan.forEach(n => { logos[n] = r.data?.logos?.[n]?.url || ''; });
        }
        $('f150Equipos').innerHTML = equipos.map((e, i) => `<li>${logos[e.nombre] ? `<img src="${esc(logos[e.nombre])}" alt="" loading="lazy">` : `<i>${esc(e.nombre.slice(0, 2).toUpperCase())}</i>`}<span>${i + 1}. ${esc(e.nombre)}</span>${admin ? `<button type="button" data-quitar="${esc(e.id)}">Quitar</button>` : ''}</li>`).join('') || '<li>Aún no hay equipos inscritos.</li>';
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
    $('f150Agregar').addEventListener('submit', async e => {
        e.preventDefault();
        const nombres = $('f150Nombres').value.split('\n').map(x => x.trim()).filter(Boolean);
        if (!cupo) return aviso('Primero crea el bloque en «Inscripciones y tandas».');
        if (equipos.length + nombres.length > 150) return aviso(`Solo quedan ${150 - equipos.length} cupos.`);
        const boton = e.target.querySelector('button'); boton.disabled = true;
        const fallos = [];
        for (const n of nombres) {
            try { await rpc('ent_admin_agregar', { p_token: P.sesion()?.token, p_id: cupo.id, p_equipo: n }); }
            catch (err) { fallos.push(`${n}: ${err.message}`); }
        }
        $('f150Nombres').value = fallos.map(f => f.split(':')[0]).join('\n');
        await refrescar(); $('beRefrescar').click(); aviso(fallos.join(' · ') || 'Equipos anotados.');
        boton.disabled = false;
    });
    $('f150Equipos').addEventListener('click', async e => {
        const b = e.target.closest('[data-quitar]');
        if (!b || !confirm('¿Quitar este equipo del bloque?')) return;
        try { await rpc('ent_admin_quitar', { p_token: P.sesion()?.token, p_cupo: b.dataset.quitar }); await refrescar(); $('beRefrescar').click(); aviso('Equipo quitado.'); }
        catch (err) { aviso(err.message); }
    });
    $('f150Zip').addEventListener('click', async e => {
        e.target.disabled = true; aviso('Preparando logos…');
        try {
            const archivos = [];
            for (const [i, q] of equipos.entries()) {
                if (!logos[q.nombre]) continue;
                const r = await fetch(legible(logos[q.nombre])).catch(() => null);
                if (r?.ok) archivos.push({ nombre: `${String(i + 1).padStart(3, '0')}-${q.nombre.replace(/[\\/:*?"<>|]/g, '_')}.webp`, datos: new Uint8Array(await r.arrayBuffer()) });
            }
            if (!archivos.length) throw Error('Ningún equipo tiene logo todavía.');
            window.FormatoZip.bajar(archivos, 'logos-formato-especial-150.zip');
            aviso(`${archivos.length} de ${equipos.length} logos descargados.`);
        } catch (err) { aviso(err.message); }
        e.target.disabled = false;
    });
    $('f150Crear').addEventListener('submit', async e => {
        e.preventDefault();
        const boton = e.target.querySelector('button'); boton.disabled = true;
        try {
            const titulo = $('f150Titulo').value.trim(), fecha = new Date(`${$('f150Dia').value}T11:00:00-05:00`).toISOString(), tanda = $('f150Tanda').value.trim();
            const hecho = await rpc('ent_admin_crear', { p_token: P.sesion()?.token, p_staff: [], p_fila: { titulo: /bloque especial/i.test(titulo) ? titulo : 'Bloque Especial ' + titulo, fecha, cupos_totales: 150, tipo: 'PUBLICO', link_grupo: $('f150Link').value.trim(), cierra_en: fecha } });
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
