/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Video del sorteo A×B×C: se dibuja en un lienzo vertical (1080×1920), se ve en la página y se puede descargar. */
(function () {
    'use strict';
    const W = 1080, H = 1920, ORO = '#DCCC9C', INTRO = 1400, PASO = 520, VUELO = 620, FINAL = 3000;
    const suave = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
    const FUENTE = '"Barlow Condensed", "Arial Narrow", system-ui';

    /* Si el origen no deja leer los píxeles, la imagen se ve en pantalla pero no puede ir al archivo de video */
    function cargarImagen(url, libre) {
        return new Promise(r => {
            if (!url) return r(null);
            const i = new Image(); if (!libre) i.crossOrigin = 'anonymous';
            i.onload = () => r({ img: i, limpia: !libre });
            i.onerror = () => libre ? r(null) : cargarImagen(url, true).then(r);
            i.src = url;
        });
    }
    // Encoge la letra hasta que quepa; solo recorta si ni así
    function ajustar(c, texto, ancho, tam, min, peso) {
        let s = String(texto);
        do { c.font = `italic ${peso || 800} ${tam}px ${FUENTE}`; tam -= 2; } while (c.measureText(s).width > ancho && tam >= min);
        while (s.length > 2 && c.measureText(s).width > ancho) s = s.slice(0, -2) + '…';
        return s;
    }
    const poli = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

    // Tres columnas (A, B, C) de 7 fichas con logo grande
    const casilla = (g, i, n = 3) => { const w = (1020 - (n - 1) * 15) / n; return { x: 30 + g * (w + 15), y: 428 + i * 198, w, h: 188 }; };

    function fondo(c, t) {
        const f = c.createLinearGradient(0, 0, 0, H);
        f.addColorStop(0, '#1b1a17'); f.addColorStop(.45, '#101012'); f.addColorStop(1, '#060607');
        c.fillStyle = f; c.fillRect(0, 0, W, H);
        // Reflectores que se mueven
        [[120, 1], [960, -1]].forEach(([x, s]) => {
            const a = Math.sin(t / 1700) * 160 * s;
            const luz = c.createLinearGradient(x, 0, x + a, 1200);
            luz.addColorStop(0, 'rgba(220,204,156,.20)'); luz.addColorStop(1, 'rgba(220,204,156,0)');
            c.fillStyle = luz; poli(c, [[x - 30, -10], [x + 30, -10], [x + a + 330, 1200], [x + a - 90, 1200]]); c.fill();
        });
        // Cortes diagonales de la marca
        c.save(); c.globalAlpha = .22; c.fillStyle = ORO;
        poli(c, [[900, 0], [990, 0], [860, 330], [770, 330]]); c.fill();
        poli(c, [[1020, 0], [1042, 0], [912, 330], [890, 330]]); c.fill();
        c.globalAlpha = .05;
        for (let x = -H; x < W; x += 90) { poli(c, [[x, H], [x + 3, H], [x + H * .42 + 3, 0], [x + H * .42, 0]]); c.fill(); }
        c.restore();
        for (let k = 0; k < 40; k++) {                    // chispas que suben
            const x = (k * 263) % W, y = H - ((t * (0.04 + (k % 5) * 0.015) + k * 137) % H);
            c.fillStyle = `rgba(220,204,156,${0.12 + (k % 4) * 0.08})`;
            c.fillRect(x, y, 2 + (k % 3), 8 + (k % 4) * 3);
        }
    }
    function ficha(c, r, equipo, num, logo, alfa, escala, brillo) {
        c.save(); c.globalAlpha = alfa;
        c.translate(r.x + r.w / 2, r.y + r.h / 2); c.scale(escala, escala); c.translate(-r.w / 2, -r.h / 2);
        const forma = [[22, 0], [r.w, 0], [r.w, r.h - 22], [r.w - 22, r.h], [0, r.h], [0, 22]];
        if (brillo) { c.shadowColor = ORO; c.shadowBlur = 50 * brillo; }
        const f = c.createLinearGradient(0, 0, 0, r.h);
        f.addColorStop(0, equipo ? '#2a2823' : '#141416'); f.addColorStop(1, equipo ? '#141416' : '#0d0d0f');
        c.fillStyle = f; poli(c, forma); c.fill(); c.shadowBlur = 0;
        c.strokeStyle = equipo ? 'rgba(220,204,156,.55)' : 'rgba(255,255,255,.08)'; c.lineWidth = 2; c.stroke();
        c.textAlign = 'left'; c.textBaseline = 'top';
        c.fillStyle = 'rgba(220,204,156,.75)'; c.font = `italic 800 26px ${FUENTE}`; c.fillText(String(num).padStart(2, '0'), 14, 22);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        if (equipo) {
            if (logo) {
                const k = Math.min(Math.min(230, r.w - 30) / logo.width, 112 / logo.height), lw = logo.width * k, lh = logo.height * k;
                c.drawImage(logo, (r.w - lw) / 2, 12 + (112 - lh) / 2, lw, lh);
            } else {                                      // sin logo: iniciales en escudo
                c.strokeStyle = ORO; c.lineWidth = 3;
                poli(c, [[r.w / 2 - 50, 18], [r.w / 2 + 50, 18], [r.w / 2 + 50, 84], [r.w / 2, 120], [r.w / 2 - 50, 84]]); c.stroke();
                c.fillStyle = ORO; c.font = `italic 800 52px ${FUENTE}`;
                c.fillText(String(equipo.nombre).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase(), r.w / 2, 62);
            }
            c.fillStyle = ORO; c.fillRect(0, r.h - 52, r.w - 22, 52); poli(c, [[r.w - 22, r.h - 52], [r.w, r.h - 52], [r.w, r.h - 22], [r.w - 22, r.h]]); c.fill();
            c.fillStyle = '#141414';
            const nombre = ajustar(c, String(equipo.nombre).replace(/\s+/g, ' ').toUpperCase(), r.w - 26, 40, 24);
            c.fillText(nombre, r.w / 2, r.h - 25);
        }
        c.restore();
    }

    /* grupos: {A:[equipo|null]} · orden: ids tal como salen · logos: Map(id → url) */
    async function montar(lienzo, { titulo, grupos, orden, logos }) {
        lienzo.width = W; lienzo.height = H;
        const c = lienzo.getContext('2d'), imgs = new Map();
        await Promise.all([...logos].map(async ([id, url]) => imgs.set(String(id), await cargarImagen(url))));
        await document.fonts?.load(`italic 800 40px "Barlow Condensed"`).catch(() => { });
        let grabando = false;
        const logoDe = id => { const x = imgs.get(String(id)); return x && (x.limpia || !grabando) ? x.img : null; };
        const puestos = [];
        const letras = Object.keys(grupos), n3 = letras.length;
        letras.forEach((g, gi) => grupos[g].forEach((e, i) => puestos.push({ e, gi, i })));
        const turno = new Map((orden || []).map((id, n) => [String(id), n]));
        let n = turno.size;
        puestos.filter(p => p.e).forEach(p => { p.turno = turno.has(String(p.e.id)) ? turno.get(String(p.e.id)) : n++; });
        const duracion = INTRO + Math.max(0, ...puestos.filter(p => p.e).map(p => p.turno)) * PASO + VUELO + FINAL;

        function dibujar(t) {
            fondo(c, t);
            const entra = suave(t / 900);
            c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.globalAlpha = entra;
            c.fillStyle = ORO; c.font = `italic 800 46px ${FUENTE}`; c.fillText('SORTEO DE GRUPOS', W / 2, 92 + (1 - entra) * 30);
            c.fillStyle = '#F2F2F2'; c.fillText(ajustar(c, String(titulo || 'FORMATO ESPECIAL').toUpperCase(), W - 60, 130, 60), W / 2, 212 + (1 - entra) * 30);
            c.fillStyle = '#c9c4b8'; c.font = `italic 700 38px ${FUENTE}`; c.fillText(n3 === 3 ? 'A vs B   ·   B vs C   ·   C vs A' : 'A × B × C × D   ·   6 CRUCES', W / 2, 272);
            letras.forEach((g, gi) => {
                const { x, w } = casilla(gi, 0, n3), y = 318 - (1 - entra) * 40;
                c.fillStyle = ORO; poli(c, [[x + 30, y], [x + w, y], [x + w - 30, y + 88], [x, y + 88]]); c.fill();
                c.fillStyle = '#141414'; c.font = `italic 800 ${n3 > 3 ? 46 : 62}px ${FUENTE}`; c.fillText('GRUPO ' + g, x + w / 2, y + 66);
            });
            c.textAlign = 'left'; c.globalAlpha = 1;
            puestos.forEach(p => {
                const r = casilla(p.gi, p.i, n3), local = t - INTRO - (p.turno || 0) * PASO;
                if (!p.e || local < 0) { ficha(c, r, null, p.i + 1, null, entra * 0.9, 1, 0); return; }
                const k = suave(local / VUELO);
                const desde = { x: (W - r.w) / 2, y: H - 300 };
                const pos = { x: desde.x + (r.x - desde.x) * k, y: desde.y + (r.y - desde.y) * k, w: r.w, h: r.h };
                if (k < 1) ficha(c, r, null, p.i + 1, null, 0.9, 1, 0);
                ficha(c, pos, p.e, p.i + 1, logoDe(p.e.id), Math.min(1, k * 2), 1 + (1 - k) * 0.35, 1 - k * 0.8);
            });
            c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = ORO; c.font = `italic 800 44px ${FUENTE}`; c.fillText('CRAZY PUMAS  ·  @pumas_e7_gaming', W / 2, H - 52); c.fillStyle = '#c9c4b8'; c.font = `italic 700 24px ${FUENTE}`; c.fillText('IMPULSADO POR PROYECTN', W / 2, H - 18);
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
            grabando = true;
            dibujar(0);
            const rec = new MediaRecorder(lienzo.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 8e6 }), trozos = [];
            rec.ondataavailable = e => e.data.size && trozos.push(e.data);
            const parado = new Promise(r => { rec.onstop = r; });
            rec.start(); await reproducir(); rec.stop(); await parado; grabando = false; dibujar(duracion);
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob(trozos, { type: tipo }));
            a.download = 'sorteo-formato-especial.' + (tipo.startsWith('video/mp4') ? 'mp4' : 'webm');
            a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        }
        dibujar(duracion);
        return { reproducir, grabar, parar: () => cancelAnimationFrame(raf), duracion };
    }
    window.FormatoVideo = { montar };
    window.FormatoEstilo = { W, ORO, FUENTE, poli, ajustar, fondo, cargarImagen };
})();
