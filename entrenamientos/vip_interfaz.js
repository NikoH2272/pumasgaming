/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
// Sección "Equipos VIP" del admin: pestañas, buscador, total y alta plegada
(function () {
    const raiz = document.querySelector('.vipx');
    if (!raiz) return;
    const tabs = [...raiz.querySelectorAll('[data-vipx]')];
    tabs.forEach(t => t.addEventListener('click', () => {
        tabs.forEach(o => o.setAttribute('aria-selected', String(o === t)));
        raiz.querySelectorAll('[data-vipx-panel]').forEach(p => { p.hidden = p.dataset.vipxPanel !== t.dataset.vipx; });
    }));

    const agregar = document.getElementById('vipxAgregar'), alta = document.getElementById('vipxAlta');
    agregar.addEventListener('click', () => {
        alta.hidden = !alta.hidden;
        agregar.setAttribute('aria-expanded', String(!alta.hidden));
        if (!alta.hidden) document.getElementById('inputNombreVip').focus();
    });

    const tabla = document.getElementById('tablaListaVipAdmin');
    const buscar = document.getElementById('vipxBuscar');
    const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    function filtrar() {
        const q = plano(buscar.value.trim());
        // Las filas de equipos tienen 3 celdas; las de aviso ("Cargando", "No hay") una sola
        const filas = [...tabla.rows].filter(f => f.cells.length === 3);
        let visibles = 0;
        filas.forEach(f => {
            f.hidden = !!q && !plano(f.cells[1].textContent).includes(q);
            if (!f.hidden) visibles++;
        });
        document.getElementById('vipxTotal').textContent = filas.length || '';
        document.getElementById('vipxVacio').hidden = !q || !filas.length || visibles > 0;
    }
    buscar.addEventListener('input', filtrar);
    new MutationObserver(filtrar).observe(tabla, { childList: true });
})();
