/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Registro gratis del Bloque Especial (150 equipos). Muestra los eventos abiertos cuyo título lleve
   «bloque especial». Sin grupos por orden de llegada: salen del sorteo. La inscripción es la de script_cupos.js. */
(function () {
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    async function inscritos() {
        const r = await supabaseClient.rpc('ent_inscritos_publicos');
        if (!r.error) return r.data || [];
        // Mientras sql/287 no esté aplicado, se lee como la página de cupos publicada (sin teléfonos)
        const t = await supabaseClient.from('registro_cupos').select('id,entrenamiento_id,nombre_jugador').order('id');
        if (t.error) throw t.error;
        return t.data || [];
    }

    function tarjeta(ent, equipos, abiertos) {
        const tope = Math.min(ent.cupos_totales, abiertos ?? ent.cupos_totales);   // por tandas
        const quedan = Math.max(0, tope - equipos.length);
        const abre = ent.publicar_en ? new Date(ent.publicar_en).getTime() : 0;
        const boton = abre > Date.now()
            ? `<p>Las inscripciones se abren en <b data-abre="${abre}">${tiempoRestante(abre - Date.now())}</b></p>`
            : quedan ? `<button type="button" class="btn-access c-btn-cupo" data-inscribir="${esc(ent.id)}">Inscribir equipo gratis</button>`
                : `<button type="button" class="c-btn-cupo agotado" disabled>${tope < ent.cupos_totales ? 'Tanda llena: pronto abrimos más' : 'Cupos agotados'}</button>`;
        return `<article class="c-cupo">
            <div class="c-cupo-cab"><div><h2 class="c-disp">${esc(ent.titulo)}</h2>
                <p class="c-cupo-dato"><i class="fa-regular fa-clock"></i> ${esc(new Date(ent.fecha).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long', timeStyle: 'short' }))} (hora Colombia)</p>
                <p class="c-cupo-dato"><i class="fa-solid fa-users"></i> Cupos disponibles <b class="c-cupo-num">${quedan} / ${esc(ent.cupos_totales)}</b></p></div><div class="c-cupo-acc">${boton}</div></div>
            <ol class="be-lista">${equipos.map((e, i) => `<li><b>${String(i + 1).padStart(3, '0')}</b><span>${esc(e.nombre_jugador)}</span></li>`).join('')}</ol>
        </article>`;
    }

    // Sustituye la carga de script_cupos.js (él también la llama después de inscribir)
    // La carga original ya quedó apuntada a DOMContentLoaded: se quita para que no pise esta lista
    window.removeEventListener('DOMContentLoaded', window.cargarEntrenamientosActivos);
    window.cargarEntrenamientosActivos = async function () {
        const caja = document.getElementById('contenedorEntrenamientos');
        const aviso = t => { caja.innerHTML = `<p class="ce-aviso">${t}</p>`; };
        try {
            const { data, error } = await supabaseClient.from('entrenamientos_programados').select('*')
                .eq('estado', 'ABIERTO').ilike('titulo', '%bloque especial%').gte('cupos_totales', 150).order('fecha', { ascending: true });
            if (error) throw error;
            const eventos = (data || []).filter(e => e.tipo !== 'VIP' && (!e.cierra_en || new Date(e.cierra_en) > new Date()));
            if (!eventos.length) return aviso('El registro del Bloque Especial aún no está abierto. Vuelve pronto.');
            const regs = await inscritos();
            const tandas = (await supabaseClient.rpc('bloque_tandas')).data || {};   // sin sql/307, todo abierto
            caja.innerHTML = eventos.map(e => tarjeta(e, regs.filter(r => String(r.entrenamiento_id) === String(e.id)).sort((a, b) => a.id - b.id), tandas[e.id])).join('');
            caja.querySelectorAll('[data-inscribir]').forEach(b => b.addEventListener('click', () => {
                const e = eventos.find(x => String(x.id) === b.dataset.inscribir);
                abrirModalInscripcion(e.id, e.titulo, e.link_grupo, 'PUBLICO');
            }));
            arrancarRelojCupos();
        } catch (err) {
            console.error('Error al cargar cupos:', err);
            aviso('No se pudieron cargar los cupos. Recarga la página.');
        }
    };
    window.addEventListener('DOMContentLoaded', window.cargarEntrenamientosActivos);
})();

// «Subir logo»: para el equipo que ya se anotó; va a la biblioteca de logos
(function () {
    const form = document.getElementById('beLogo'), aviso = document.getElementById('beLogoAviso');
    form?.addEventListener('submit', async e => {
        e.preventDefault();
        const boton = form.querySelector('[type=submit]'); boton.disabled = true; aviso.textContent = 'Guardando…';
        try {
            await window.subirLogoBloque(supabaseClient, form.equipo.value.trim(), form.telefono.value.trim(), form.logo.files[0]);
            form.reset(); aviso.textContent = 'Tu logo quedó guardado.';
        } catch (err) { aviso.textContent = err.message; }
        boton.disabled = false;
    });
})();

// Embudo en Google Analytics (el mismo de pumasgaming.com): ver → abrir formulario → inscrito
(function () {
    const marcar = n => { if (window.gtag) window.gtag('event', n, { evento: 'bloque_especial' }); };
    const envolver = (fn, n) => { const f = window[fn]; if (f) window[fn] = function (...a) { marcar(n); return f.apply(this, a); }; };
    envolver('abrirModalInscripcion', 'bloque_abrir_registro');
    envolver('mostrarIngresoGrupo', 'bloque_inscrito');
    window.addEventListener('load', () => marcar('bloque_ver'));
})();
