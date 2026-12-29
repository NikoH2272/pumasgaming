/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
// Admin de Entrenamientos: usuarios VIP de Crazy Pumas (sql/60)
(function () {
    const P = window.PumasPortal;
    const esc = P.escaparHtml;
    const cont = () => document.getElementById('crazyEquipos');

    async function rpc(nombre, params) {
        const s = P.sesion();
        const { data, error } = await P.db().rpc(nombre, Object.assign({ p_token: s && s.token }, params || {}));
        if (error) throw new Error(error.code === 'PGRST202' ? 'Falta correr sql/60_crazy_vip_equipos.sql en Supabase.' : error.message);
        return data;
    }

    // Mismos datos que entrega crazy_obs(): sin representante ni teléfono
    function descargarObs(equipos) {
        const datos = equipos.filter(e => e.estado === 'APROBADO')
            .map(e => ({ nombre: e.nombre, tag: e.tag, logo: e.logo, escuadra: e.escuadra, jugadores: e.jugadores }));
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(datos)], { type: 'application/json' }));
        a.download = 'crazy-pumas-obs.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }

    async function montar() {
        const c = cont();
        if (!c) return;
        c.innerHTML = '<p style="color:var(--gray)">Cargando equipos...</p>';
        let equipos;
        try { equipos = await rpc('admin_crazy_equipos'); }
        catch (e) { c.innerHTML = `<p style="color:#ff8a8d">${esc(e.message)}</p>`; return; }
        const link = new URL('registro-vip.html', location.href).href;
        c.innerHTML = `<p style="color:var(--gray);word-break:break-all">Link para los equipos: ${esc(link)}. Se aprueban en “Solicitudes de registro VIP”.</p>
            <button class="btn-mini" data-obs>Descargar datos para OBS (.json)</button>
            ${equipos.length ? '' : '<p style="color:var(--gray)">Todavía no hay usuarios VIP.</p>'}
            ${equipos.map(e => `<details data-id="${Number(e.id)}" style="margin-top:8px;border-bottom:1px solid rgba(255,255,255,.08);padding-bottom:8px">
                <summary style="cursor:pointer;color:#fff"><b>${esc(e.nombre)}</b> (${esc(e.tag)}) · usuario ${esc(e.usuario)} · ${esc(e.estado)}</summary>
                <p style="color:var(--gray)">${esc(e.representante)} · ${esc(e.telefono)}</p>
                <ul>${e.jugadores.map(j => `<li style="color:#fff">${esc(j.nick)} · ID ${esc(j.id)}${j.rol === 'suplente' ? ' (suplente)' : ''}${j.foto ? ' · con foto' : ''}</li>`).join('')}</ul>
                <button class="btn-mini" data-acc="roster">Descargar roster VIP</button>
                <button class="btn-mini" data-acc="clave">Cambiar contraseña</button>
                <button class="btn-mini" data-acc="borrar" style="color:#ff8a8d">Borrar usuario</button>
            </details>`).join('')}`;
        c.querySelector('[data-obs]').onclick = () => descargarObs(equipos);
        c.querySelectorAll('[data-acc]').forEach(b => b.addEventListener('click', async () => {
            const id = Number(b.closest('details').dataset.id);
            const e = equipos.find(x => x.id === id);
            try {
                if (b.dataset.acc === 'roster') await window.RosterVip.descargar(e);
                else if (b.dataset.acc === 'clave') {
                    const clave = prompt(`Nueva contraseña para ${e.usuario} (8 caracteres o más):`);
                    if (clave) { await rpc('admin_crazy_clave', { p_id: id, p_clave: clave }); alert('Contraseña cambiada.'); }
                } else if (confirm(`¿Borrar el usuario VIP de ${e.nombre}? Se pierden sus fotos y su roster.`)) {
                    await rpc('admin_crazy_borrar', { p_id: id });
                    montar();
                }
            } catch (err) { alert(err.message); }
        }));
    }

    window.addEventListener('pg:sesion', montar, { once: true });
    window.CrazyAdmin = { recargar: montar };
})();
