/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Video del sorteo A×B×C: se dibuja en un lienzo vertical (1080×1920), se ve en la página y se puede descargar. */
(function () {
    'use strict';
    const W = 1080, H = 1920, ORO = '#D8C395', INTRO = 1400, PASO = 520, VUELO = 620, FINAL = 3000;
    const suave = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

    function cargarImagen(url) {
        return new Promise(r => {
            if (!url) return r(null);
            const i = new Image(); i.crossOrigin = 'anonymous';
            i.onload = () => r(i); i.onerror = () => r(null); i.src = url;
        });
    }
    const corto = (c, t, ancho) => {
        const s = String(t);
        if (c.measureText(s).width <= ancho) return s;
        let n = s.length;
        while (n > 1 && c.measureText(s.slice(0, n) + '…').width > ancho) n--;
        return s.slice(0, n) + '…';
    };

    // Casilla i del grupo g (0..2): tres bloques apilados, cada uno de 4 filas × 2 columnas
    const casilla = (g, i) => ({ x: 60 + (i % 2) * 490, y: 330 + g * 505 + Math.floor(i / 2) * 105, w: 470, h: 90 });

    function fondo(c, t) {
        const f = c.createLinearGradient(0, 0, 0, H);
        f.addColorStop(0, '#141722'); f.addColorStop(1, '#05060a');
        c.fillStyle = f; c.fillRect(0, 0, W, H);
        for (let k = 0; k < 46; k++) {                    // chispas
            const x = (k * 263) % W, y = (H - ((t * (0.03 + (k % 5) * 0.012) + k * 137) % H));
            c.fillStyle = `rgba(216,195,149,${0.1 + (k % 4) * 0.07})`;
            c.beginPath(); c.arc(x, y, 1.5 + (k % 3), 0, 7); c.fill();
        }
    }
    function ficha(c, r, equipo, num, logo, alfa, escala, brillo) {
        c.save(); c.globalAlpha = alfa;
        c.translate(r.x + r.w / 2, r.y + r.h / 2); c.scale(escala, escala); c.translate(-r.w / 2, -r.h / 2);
        if (brillo) { c.shadowColor = ORO; c.shadowBlur = 40 * brillo; }
        c.fillStyle = equipo ? '#191c27' : '#0e1017';
        c.strokeStyle = equipo ? ORO : 'rgba(255,255,255,.12)'; c.lineWidth = 2;
        c.beginPath(); c.roundRect(0, 0, r.w, r.h, 14); c.fill(); c.shadowBlur = 0; c.stroke();
        c.textBaseline = 'middle';
        c.fillStyle = ORO; c.font = '800 24px system-ui'; c.fillText(String(num).padStart(2, '0'), 18, r.h / 2);
        if (logo) {
            const k = Math.min(64 / logo.width, 64 / logo.height), lw = logo.width * k, lh = logo.height * k;
            c.drawImage(logo, 62 + (64 - lw) / 2, (r.h - lh) / 2, lw, lh);
        }
        c.fillStyle = equipo ? '#fff' : '#666'; c.font = '700 30px system-ui';
        c.fillText(corto(c, equipo ? equipo.nombre : '—', r.w - 160), 142, r.h / 2 + 1);
        c.restore();
    }

    /* grupos: {A:[equipo|null]} · orden: ids tal como salen · logos: Map(id → url) */
    async function montar(lienzo, { titulo, grupos, orden, logos }) {
        lienzo.width = W; lienzo.height = H;
        const c = lienzo.getContext('2d'), imgs = new Map();
        await Promise.all([...logos].map(async ([id, url]) => imgs.set(String(id), await cargarImagen(url))));
        const puestos = [];
        ['A', 'B', 'C'].forEach((g, gi) => grupos[g].forEach((e, i) => puestos.push({ e, gi, i })));
        const turno = new Map((orden || []).map((id, n) => [String(id), n]));
        let n = turno.size;
        puestos.filter(p => p.e).forEach(p => { p.turno = turno.has(String(p.e.id)) ? turno.get(String(p.e.id)) : n++; });
        const duracion = INTRO + Math.max(0, ...puestos.filter(p => p.e).map(p => p.turno)) * PASO + VUELO + FINAL;

        function dibujar(t) {
            fondo(c, t);
            const entra = suave(t / 900);
            c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.globalAlpha = entra;
            c.fillStyle = ORO; c.font = '800 34px system-ui'; c.fillText('SORTEO DE GRUPOS', W / 2, 110 + (1 - entra) * 30);
            c.fillStyle = '#fff'; c.font = '900 70px system-ui'; c.fillText(corto(c, String(titulo || 'FORMATO ESPECIAL').toUpperCase(), W - 80), W / 2, 195 + (1 - entra) * 30);
            c.fillStyle = '#b9ad8c'; c.font = '700 28px system-ui'; c.fillText('A vs B  ·  B vs C  ·  C vs A', W / 2, 250);
            ['A', 'B', 'C'].forEach((g, gi) => {
                const y = 300 + gi * 505;
                c.textAlign = 'left'; c.fillStyle = ORO; c.font = '900 34px system-ui'; c.fillText('GRUPO ' + g, 62, y + 14);
                c.fillRect(250, y + 2, W - 310, 2);
            });
            c.textAlign = 'left'; c.globalAlpha = 1;
            puestos.forEach(p => {
                const r = casilla(p.gi, p.i), local = t - INTRO - (p.turno || 0) * PASO;
                if (!p.e || local < 0) { ficha(c, r, null, p.i + 1, null, entra * 0.9, 1, 0); return; }
                const k = suave(local / VUELO);
                const desde = { x: (W - r.w) / 2, y: H - 220 };
                const pos = { x: desde.x + (r.x - desde.x) * k, y: desde.y + (r.y - desde.y) * k, w: r.w, h: r.h };
                if (k < 1) ficha(c, r, null, p.i + 1, null, 0.9, 1, 0);
                ficha(c, pos, p.e, p.i + 1, imgs.get(String(p.e.id)), Math.min(1, k * 2), 1 + (1 - k) * 0.35, 1 - k * 0.8);
            });
            c.textAlign = 'center'; c.fillStyle = 'rgba(216,195,149,.7)'; c.font = '800 26px system-ui'; c.fillText('PUMAS GAMING', W / 2, H - 46);
            c.textAlign = 'left';
        }

        let raf = 0;
        const reproducir = () => new Promise(fin => {
            cancelAnimationFrame(raf);
            const ini = performance.now();
            const paso = ahora => {
                const t = ahora - ini; dibujar(Math.min(t, duracion));
                if (t < duracion) raf = requestAnimationFrame(paso); else fin();
            };
            raf = requestAnimationFrame(paso);
        });
        async function grabar() {
            const tipo = window.MediaRecorder && ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
            if (!tipo || !lienzo.captureStream) throw new Error('Este navegador no permite grabar el video. Usa Chrome.');
            dibujar(0);
            const rec = new MediaRecorder(lienzo.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 8e6 }), trozos = [];
            rec.ondataavailable = e => e.data.size && trozos.push(e.data);
            const parado = new Promise(r => { rec.onstop = r; });
            rec.start(); await reproducir(); rec.stop(); await parado;
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob(trozos, { type: tipo }));
            a.download = 'sorteo-formato-especial.' + (tipo.startsWith('video/mp4') ? 'mp4' : 'webm');
            a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        }
        dibujar(duracion);
        return { reproducir, grabar, parar: () => cancelAnimationFrame(raf), duracion };
    }
    window.FormatoVideo = { montar };
})();
