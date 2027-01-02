/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* La portada muestra posters primero; el video se carga después de interactuar. */
(() => {
    const cartel = document.getElementById('cartelDiaHombre');
    if (cartel && typeof cartel.showModal === 'function') {
        const clave = 'pumas:cartel:ano-nuevo-2027:cerrado';
        const acceso = document.querySelector('[data-abrir-cartel]');
        const imagen = cartel.querySelector('[data-src]');
        let volverA = acceso;
        const abrir = origen => {
            if (cartel.open) return;
            volverA = origen || document.querySelector('.hero-actions a') || acceso;
            if (imagen.dataset.src) {
                imagen.src = imagen.dataset.src;
                delete imagen.dataset.src;
            }
            cartel.showModal();
            document.documentElement.classList.add('c-cartel-abierto');
        };
        acceso?.addEventListener('click', () => abrir(acceso));
        cartel.querySelectorAll('[data-cerrar-cartel]').forEach(boton => {
            boton.addEventListener('click', () => cartel.close());
        });
        cartel.addEventListener('close', () => {
            document.documentElement.classList.remove('c-cartel-abierto');
            try { sessionStorage.setItem(clave, '1'); } catch (_) { /* almacenamiento opcional */ }
            volverA?.focus({ preventScroll: true });
        });
        // Fuera de sus fechas (hora de Colombia) no se ve ni el cartel ni su enlace.
        // Revisa cada 30 s: una pestaña abierta lo muestra a medianoche.
        const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' });
        let mostrado = false;
        try { mostrado = sessionStorage.getItem(clave) === '1'; } catch (_) { /* mostrar igualmente */ }
        const revisar = () => {
            const hoy = dia.format(new Date());
            const vigente = hoy >= cartel.dataset.desde && hoy <= cartel.dataset.hasta;
            if (acceso) acceso.style.display = vigente ? '' : 'none';
            if (vigente && !mostrado) { mostrado = true; abrir(); }
            else if (!vigente && cartel.open) cartel.close();
        };
        revisar();
        setInterval(revisar, 30000);
    }

    // Descargar servicios después de dibujar la portada. async=false conserva
    // el orden de ejecución sin serializar las descargas.
    function iniciarServicios() {
        const icons = document.createElement('link');
        icons.rel = 'stylesheet';
        icons.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
        document.head.appendChild(icons);
        const scripts = [
            ['script.js?v=20261117b'],
            ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'],
            ['portal-kit/portal.js?v=20261117c', {portal:'principal', modo:'publico', sinAnimaciones:''}],
            ['portal-kit/descargas.js?v=20261103b'],
            ['entrenamientos.js?v=20261229a'],
            ['portal-kit/dinamicas.js?v=20261226a', {sinDinamica:''},
                () => window.PumasPortal.dinamicas.montarEncuestas('entrenamientos', 'indexEncuestas')]
        ];
        scripts.forEach(([src, data, alCargar]) => {
            const script = document.createElement('script');
            if (alCargar) script.onload = alCargar;
            script.src = src;
            script.async = false;
            if (data) Object.assign(script.dataset, data);
            script.onerror = () => {
                const target = document.querySelector('#trainMain > p');
                if (target) target.textContent = 'No se pudieron cargar los servicios. Recarga la página para volver a intentarlo.';
            };
            document.head.appendChild(script);
        });
        const analytics = document.createElement('script');
        analytics.src = 'https://www.googletagmanager.com/gtag/js?id=G-C79JND219Y';
        analytics.async = true;
        document.head.appendChild(analytics);
    }
    // Un rAF por sí solo puede ejecutarse antes del primer contenido visible.
    // La entrada Paint confirma que la portada ya llegó a pantalla.
    if (window.PerformanceObserver && PerformanceObserver.supportedEntryTypes?.includes('paint')) {
        const painted = new PerformanceObserver(list => {
            if (list.getEntries().some(entry => entry.name === 'first-contentful-paint')) {
                painted.disconnect();
                iniciarServicios();
            }
        });
        painted.observe({ type: 'paint', buffered: true });
    } else {
        const start = () => requestAnimationFrame(() => requestAnimationFrame(iniciarServicios));
        if (document.readyState === 'complete') start();
        else window.addEventListener('load', start, { once: true });
    }

    const videos = [...document.querySelectorAll('video[data-src]')];
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = navigator.connection;
    let interacted = false;
    const automatic = () => !reducedMotion.matches && !connection?.saveData;

    // Los pósters de los jerseys quedan muy abajo: se piden al acercarse.
    const posters = new IntersectionObserver(entries => {
        for (const { target: video, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            video.poster = video.dataset.poster;
            posters.unobserve(video);
        }
    }, { rootMargin: '600px 0px' });
    videos.forEach(video => video.dataset.poster && posters.observe(video));

    function load(video) {
        if (video.dataset.src) {
            video.src = video.dataset.src;
            delete video.dataset.src;
            video.load();
        }
    }

    const observer = new IntersectionObserver(entries => {
        for (const { target: video, isIntersecting } of entries) {
            video.dataset.visible = String(isIntersecting);
            if (!isIntersecting) video.pause();
            else if (interacted && automatic()) {
                load(video);
                video.play().catch(() => {});
            }
        }
    }, { threshold: 0.1 });
    videos.forEach(video => {
        video.addEventListener('playing', () => video.setAttribute('data-playing', ''));
        observer.observe(video);
        // Los controles permiten reproducir manualmente incluso con ahorro de datos.
        video.addEventListener('pointerdown', () => load(video), { once: true });
        video.addEventListener('keydown', () => load(video), { once: true });
    });

    function start() {
        if (interacted) return;
        interacted = true;
        for (const video of videos) {
            if (automatic() && video.dataset.visible === 'true') {
                load(video);
                video.play().catch(() => {});
            }
        }
    }
    ['pointerdown', 'keydown', 'scroll'].forEach(event => {
        window.addEventListener(event, start, { once: true, passive: true });
    });
    reducedMotion.addEventListener('change', () => {
        if (reducedMotion.matches) videos.forEach(video => video.pause());
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) videos.forEach(video => video.pause());
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            const open = document.getElementById('mainNav')?.classList.contains('is-active');
            closeMenu();
            if (open) document.querySelector('.menu-toggle')?.focus();
        }
    });
})();
