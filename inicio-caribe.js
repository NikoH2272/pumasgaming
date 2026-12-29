/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
// Galería "Estadísticas de la final": aparición al hacer scroll y visor a tamaño completo.
// Sin JS (o sin <dialog>) cada póster sigue siendo un enlace a su imagen.
(function () {
    'use strict';
    const galeria = document.querySelector('.ca-final');
    if (!galeria) return;

    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!quieto && 'IntersectionObserver' in window) {
        const ojo = new IntersectionObserver(entradas => {
            entradas.filter(e => e.isIntersecting).forEach((e, i) => {
                e.target.style.setProperty('--ca-retraso', `${i * 90}ms`);
                e.target.classList.remove('ca-espera');
                ojo.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -8% 0px' });
        galeria.querySelectorAll('.ca-cab, .ca-grid > li').forEach(el => {
            // lo que ya está a la vista (o más arriba) no se esconde: evita el parpadeo
            if (el.getBoundingClientRect().top < window.innerHeight) return;
            el.classList.add('ca-espera');
            ojo.observe(el);
        });
    }

    if (typeof HTMLDialogElement !== 'function') return;

    const visor = document.createElement('dialog');
    visor.className = 'ca-visor';
    visor.setAttribute('aria-labelledby', 'ca-visor-titulo');
    visor.innerHTML = `
        <div class="ca-visor-barra">
            <h2 id="ca-visor-titulo"></h2>
            <button type="button" class="ca-cerrar" aria-label="Cerrar" autofocus>×</button>
        </div>
        <img alt="" width="1080" height="1350" decoding="async">
        <div class="ca-visor-acciones"><a class="c-btn oro" download>Descargar imagen</a></div>`;
    document.body.appendChild(visor);

    const titulo = visor.querySelector('h2');
    const imagen = visor.querySelector('img');
    const descarga = visor.querySelector('a');
    let origen = null;

    galeria.addEventListener('click', e => {
        const poster = e.target.closest('.ca-poster');
        // Ctrl, Cmd, Shift o botón central: se respeta abrir en otra pestaña
        if (!poster || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        origen = poster;
        titulo.textContent = `Estadísticas de la final · ${poster.dataset.nombre}`;
        imagen.removeAttribute('src');
        imagen.alt = poster.querySelector('img').alt;
        imagen.src = poster.getAttribute('href');
        descarga.href = poster.dataset.descarga;
        descarga.download = `pumas-final-ffla-caribe-${poster.dataset.descarga.split('/').pop()}`;
        document.documentElement.classList.add('ca-abierto');
        visor.showModal();
        visor.scrollTop = 0;
    });

    visor.querySelector('.ca-cerrar').addEventListener('click', () => visor.close());
    // clic en el fondo oscuro
    visor.addEventListener('click', e => { if (e.target === visor) visor.close(); });
    // Escape lo cierra el propio <dialog>; aquí se limpia y se devuelve el foco
    visor.addEventListener('close', () => {
        document.documentElement.classList.remove('ca-abierto');
        if (origen) origen.focus({ preventScroll: true });
    });
})();
