/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Video del sorteo A×B×C: se dibuja en un lienzo vertical (1080×1920), se ve en la página y se puede descargar. */
(function () {
    'use strict';
    const W = 1080, H = 1920, ORO = '#DCCC9C', INTRO = 3600, PASO = 1500, FINAL = 5600;
    const MARCAS = {
        crazy: { NOMBRE: 'CRAZY PUMAS', SELLO: '../imagenes/crazy-pumas.png', ACENTO: '#E1101A', ORO: '#F2BE2E', NEGRO: '#060505', LUZ: '#3d090d', RGB: '242,190,46', METAL: ['#FFF3B8', '#F7CB45', '#B97F0E', '#FFE184', '#C58B14'] },
        pumas: { NOMBRE: 'PUMAS GAMING', SELLO: '../imagenes/LOGO%20PUMAS%20WEB.png', ACENTO: '#D8C395', ORO: '#D8C395', NEGRO: '#0A0A0A', LUZ: '#2a2519', RGB: '216,195,149', METAL: ['#FFFBEF', '#E8D6A8', '#9C8552', '#F4E7C4', '#AD955C'] }
    };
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
    /* Efectos de sonido hechos en el navegador: nada de música con derechos */
    function sonido(momentos, duracion) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        const a = new AC(), salida = a.createGain(), comp = a.createDynamicsCompressor(), pista = a.createMediaStreamDestination();
        salida.gain.value = .8; salida.connect(comp); comp.connect(a.destination); comp.connect(pista);
        const ruido = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = ruido.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const t0 = a.currentTime + .05;
        const vol = (cuando, sube, pico, cae) => {
            const g = a.createGain(); g.gain.setValueAtTime(.0001, cuando); g.gain.exponentialRampToValueAtTime(pico, cuando + sube);
            g.gain.exponentialRampToValueAtTime(.0001, cuando + sube + cae); g.connect(salida); return g;
        };
        const nota = (cuando, tipo, f0, f1, pico, cae, sube = .008) => {
            const o = a.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f0, cuando); o.frequency.exponentialRampToValueAtTime(f1, cuando + cae);
            o.connect(vol(cuando, sube, pico, cae)); o.start(cuando); o.stop(cuando + sube + cae + .05);
        };
        const soplo = (cuando, f0, f1, pico, sube, cae) => {
            const n = a.createBufferSource(), f = a.createBiquadFilter(); n.buffer = ruido; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.2;
            f.frequency.setValueAtTime(f0, cuando); f.frequency.exponentialRampToValueAtTime(f1, cuando + sube + cae);
            n.connect(f); f.connect(vol(cuando, sube, pico, cae)); n.start(cuando); n.stop(cuando + sube + cae + .05);
        };
        const tipos = {
            sube: q => { soplo(q, 200, 5000, .5, 1.0, .1); nota(q, 'sawtooth', 60, 240, .08, 1.0, .6); },
            golpe: q => { nota(q, 'sine', 150, 36, 1, .7); soplo(q, 900, 120, .45, .005, .3); },
            cae: q => { nota(q, 'sine', 120, 45, .7, .3); soplo(q, 2500, 400, .18, .004, .14); },
            tic: q => nota(q, 'square', 1500, 1100, .09, .035),
            sello: q => { nota(q, 'triangle', 880, 880, .25, .35); nota(q, 'triangle', 1320, 1320, .16, .45); },
            vuela: q => soplo(q, 500, 3800, .28, .18, .16),
            final: q => [262, 330, 392, 523].forEach((f, i) => nota(q + i * .09, 'sawtooth', f, f, .11, 2.6, .05)),
            bombo: q => nota(q, 'sine', 95, 42, .34, .22),
            plato: q => soplo(q, 8000, 6000, .05, .002, .05)
        };
        momentos.forEach(([ms, que]) => tipos[que](t0 + ms / 1000));
        for (let ms = INTRO, n = 0; ms < duracion - FINAL; ms += 500, n++) { tipos.bombo(t0 + ms / 1000); tipos.plato(t0 + (ms + 250) / 1000); }
        a.resume?.().catch(() => { });
        return { pista: pista.stream.getAudioTracks()[0], cerrar: () => a.close().catch(() => { }) };
    }

    /* grupos: {A:[equipo|null]} · orden: ids tal como salen · logos: Map(id → url) · marca: 'crazy' | 'pumas' */
    async function montar(lienzo, { titulo, grupos, orden, logos, marca }) {
        lienzo.width = W; lienzo.height = H;
        const c = lienzo.getContext('2d'), imgs = new Map(), P = MARCAS[marca] || MARCAS.crazy, letras = Object.keys(grupos), ng = letras.length;
        await Promise.all([...logos].map(async ([id, url]) => imgs.set(String(id), await cargarImagen(url))));
        const sello = await cargarImagen(P.SELLO);
        await Promise.all([800, 700].map(p => document.fonts?.load(`italic ${p} 40px "Barlow Condensed"`))).catch(() => { });

        const puestos = [];
        letras.forEach((g, gi) => grupos[g].forEach((e, i) => { if (e) puestos.push({ e, g, gi, i }); }));
        const turno = new Map((orden || []).map((id, n) => [String(id), n]));
        puestos.sort((a, b) => (turno.get(String(a.e.id)) ?? 999) - (turno.get(String(b.e.id)) ?? 999));
        const N = puestos.length, duracion = INTRO + N * PASO + FINAL, filas = Math.max(1, ...letras.map(g => grupos[g].length));

        const limpio = s => String(s ?? '').replace(/[\u3164\uFFA0\u2800]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
        const lienzoDe = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
        const metal = (x, y0, y1) => { const l = x.createLinearGradient(0, y0, 0, y1); P.METAL.forEach((k, i) => l.addColorStop([0, .3, .58, .76, 1][i], k)); return l; };
        const texto = (x, s, px, py, tam, color, max = W - 80, esp = 0) => {
            x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; x.letterSpacing = esp + 'px';
            x.font = `italic 800 ${tam}px ${FUENTE}`; const m = x.measureText(s).width;
            if (m > max) x.font = `italic 800 ${Math.floor(tam * max / m)}px ${FUENTE}`;
            x.fillText(s, px, py); x.restore();
        };
        const dibLogo = (x, img, nombre, cx, cy, lado) => {
            if (img) { const k = Math.min(lado / img.width, lado / img.height); x.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2, img.width * k, img.height * k); return; }
            x.save(); x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; x.lineTo(cx + Math.cos(a) * lado / 2, cy + Math.sin(a) * lado / 2); } x.closePath();
            x.fillStyle = '#0b0a0a'; x.fill(); x.strokeStyle = P.ORO; x.lineWidth = Math.max(2, lado / 36); x.stroke(); x.restore();
            texto(x, nombre.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2), cx, cy, lado * .42, P.ORO, lado * .8);
        };

        /* ——— tablero: una columna por grupo ——— */
        const hueco = 14, cw = (W - 56 - (ng - 1) * hueco) / ng, CAB = 972, paso = Math.min(108, Math.floor(742 / filas));
        const casilla = (gi, i) => ({ x: 28 + gi * (cw + hueco), y: CAB + 92 + i * paso, w: cw, h: paso - 8 });

        let grabando = false, capas = null;
        // lo que no se mueve se dibuja una sola vez: así el video no se traba
        function preparar() {
            const logoDe = id => { const x = imgs.get(String(id)); return x && (x.limpia || !grabando) ? x.img : null; };
            const marcaImg = sello && (sello.limpia || !grabando) ? sello.img : null;
            const fijo = lienzoDe(W, H), f = fijo.getContext('2d');
            f.fillStyle = P.NEGRO; f.fillRect(0, 0, W, H);
            const luz = f.createRadialGradient(W / 2, 600, 40, W / 2, 600, 1200); luz.addColorStop(0, P.LUZ); luz.addColorStop(1, P.NEGRO); f.fillStyle = luz; f.fillRect(0, 0, W, H);
            const zarpas = () => [[0, 330], [66, 392], [132, 440]].forEach(([dx, y]) => { f.fillStyle = P.ACENTO; poli(f, [[-50 + dx, y], [220 + dx, y - 720], [-10 + dx, y - 24]]); f.fill(); });
            f.save(); f.globalAlpha = .85; zarpas(); f.translate(W, H); f.rotate(Math.PI); zarpas(); f.restore();
            if (marcaImg) dibLogo(f, marcaImg, '', W / 2, 92, 140);
            texto(f, 'SORTEO DE GRUPOS', W / 2, 196, 96, metal(f, 160, 232), 900);
            texto(f, limpio(titulo || 'FORMATO ESPECIAL'), W / 2, 266, 34, '#d9d4cc', 820, 8);
            texto(f, P.NOMBRE + '  ·  @pumas_e7_gaming', W / 2, H - 62, 42, P.ORO);
            texto(f, 'IMPULSADO POR PROYECTN', W / 2, H - 24, 22, '#a9a6a3', W, 6);
            letras.forEach((g, gi) => {
                const { x, w } = casilla(gi, 0);
                f.fillStyle = metal(f, CAB, CAB + 76); poli(f, [[x + 24, CAB], [x + w, CAB], [x + w - 24, CAB + 76], [x, CAB + 76]]); f.fill();
                texto(f, 'GRUPO ' + g, x + w / 2, CAB + 40, 48, '#140d02', w - 50);
                for (let i = 0; i < grupos[g].length; i++) {
                    const r = casilla(gi, i);
                    f.fillStyle = 'rgba(14,12,13,.82)'; f.beginPath(); f.roundRect(r.x, r.y, r.w, r.h, 10); f.fill();
                    f.strokeStyle = 'rgba(255,255,255,.08)'; f.lineWidth = 2; f.stroke();
                    texto(f, String(i + 1).padStart(2, '0'), r.x + r.w / 2, r.y + r.h / 2, 34, 'rgba(255,255,255,.14)');
                }
            });
            const chips = puestos.map(p => {
                const r = casilla(p.gi, p.i), k = lienzoDe(Math.ceil(r.w), Math.ceil(r.h)), x = k.getContext('2d'), nombre = limpio(p.e.nombre), lado = Math.min(r.h - 34, 74);
                const l = x.createLinearGradient(0, 0, 0, r.h); l.addColorStop(0, '#2b2123'); l.addColorStop(1, '#131011');
                x.fillStyle = l; x.beginPath(); x.roundRect(0, 0, r.w, r.h, 10); x.fill();
                x.fillStyle = P.ACENTO; x.fillRect(8, 0, r.w - 16, 4);
                dibLogo(x, logoDe(p.e.id), nombre, r.w / 2, 6 + lado / 2 + 2, lado);
                texto(x, nombre, r.w / 2, r.h - 15, 27, '#F7F5F2', r.w - 14);
                return k;
            });
            const grande = puestos.map(p => {
                const k = lienzoDe(520, 520), x = k.getContext('2d');
                x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = 30; x.shadowOffsetY = 12;
                dibLogo(x, logoDe(p.e.id), limpio(p.e.nombre), 260, 260, 430);
                return k;
            });
            capas = { fijo, chips, grande, marcaImg };
        }

        function rayos(cx, cy, r, giro, alfa) {
            c.save(); c.translate(cx, cy); c.rotate(giro);
            const l = c.createRadialGradient(0, 0, 60, 0, 0, r); l.addColorStop(0, `rgba(${P.RGB},${alfa})`); l.addColorStop(1, `rgba(${P.RGB},0)`); c.fillStyle = l;
            for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(r, -r * .07); c.lineTo(r, r * .07); c.fill(); }
            c.restore();
        }
        function chispas(t) {
            for (let k = 0; k < 60; k++) {
                const x = (k * 263 + Math.sin(t / 900 + k) * 40) % W, y = H - ((t * (.05 + (k % 5) * .02) + k * 137) % H);
                c.fillStyle = k % 3 ? `rgba(${P.RGB},${.14 + (k % 4) * .1})` : P.ACENTO; c.fillRect(x, y, 2 + k % 3, 8 + (k % 4) * 4);
            }
        }
        function estallido(cx, cy, k) {                       // k 0..1
            if (k <= 0 || k >= 1) return;
            c.save(); c.globalAlpha = 1 - k; c.strokeStyle = P.ORO; c.lineWidth = 10 * (1 - k) + 1;
            c.beginPath(); c.arc(cx, cy, 120 + k * 420, 0, 7); c.stroke();
            c.fillStyle = P.METAL[0];
            for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 140 + suave(k) * (260 + (i % 5) * 60); c.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 5, 5 + (i % 3) * 5); }
            c.restore();
        }
        function intro(t) {
            c.fillStyle = P.NEGRO; c.fillRect(0, 0, W, H);
            const luz = c.createRadialGradient(W / 2, 820, 20, W / 2, 820, 900); luz.addColorStop(0, P.LUZ); luz.addColorStop(1, P.NEGRO); c.fillStyle = luz; c.fillRect(0, 0, W, H);
            rayos(W / 2, 760, 1150, t / 5000, .2 * suave((t - 900) / 600));
            [0, 1, 2].forEach(i => {                          // zarpazos
                const k = suave((t - 150 - i * 110) / 260); if (!k) return;
                const x0 = 120 + i * 220, y0 = 240, x1 = x0 + 520 * k, y1 = y0 + 1150 * k;
                c.fillStyle = P.ACENTO; c.globalAlpha = 1 - suave((t - 1000) / 500);
                poli(c, [[x0, y0], [(x0 + x1) / 2 + 34, (y0 + y1) / 2 - 20], [x1, y1], [(x0 + x1) / 2 - 20, (y0 + y1) / 2 + 12]]); c.fill(); c.globalAlpha = 1;
            });
            const s = suave((t - 900) / 420);
            if (s && capas.marcaImg) { c.save(); c.globalAlpha = s; dibLogo(c, capas.marcaImg, '', W / 2, 700, 640 * (1 + (1 - s) * 1.4)); c.restore(); }
            estallido(W / 2, 700, (t - 1250) / 700);
            const a = suave((t - 1600) / 300);
            if (a) { c.save(); c.globalAlpha = a; c.translate(W / 2, 1180); c.scale(1 + (1 - a), 1 + (1 - a)); texto(c, 'SORTEO', 0, 0, 220, metal(c, -90, 90), 960); texto(c, 'DE GRUPOS', 0, 180, 130, '#F7F5F2', 960); c.restore(); }
            const b = suave((t - 2300) / 400);
            if (b) { c.globalAlpha = b; texto(c, limpio(titulo || 'FORMATO ESPECIAL'), W / 2, 1500 + (1 - b) * 40, 52, P.ORO, 960, 8); texto(c, `${N} EQUIPOS  ·  ${ng} GRUPOS`, W / 2, 1580 + (1 - b) * 40, 40, '#F7F5F2', 960, 10); c.globalAlpha = 1; }
            chispas(t);
        }

        function dibujar(t) {
            if (t < INTRO) { intro(t); return; }
            const tb = t - INTRO, actual = Math.floor(tb / PASO), fin = tb - N * PASO, local = tb - actual * PASO;
            c.drawImage(capas.fijo, 0, 0);
            rayos(W / 2, 600, 760, t / 6000, fin >= 0 ? .26 : .12);
            // los que ya cayeron en su grupo
            puestos.forEach((p, n) => {
                const desde = n * PASO + 1330; if (tb < desde) return;
                const r = casilla(p.gi, p.i), k = (tb - desde) / 450;
                c.drawImage(capas.chips[n], r.x, r.y);
                if (k < 1) { c.save(); c.globalAlpha = 1 - k; c.strokeStyle = P.ORO; c.lineWidth = 6; c.beginPath(); c.roundRect(r.x - k * 12, r.y - k * 12, r.w + k * 24, r.h + k * 24, 12); c.stroke(); c.restore(); }
            });
            if (fin < 0 && actual < N) {
                const p = puestos[actual], nombre = limpio(p.e.nombre), vuelo = suave((local - 1050) / 300), entra = suave(local / 220);
                const r = casilla(p.gi, p.i), destino = { x: r.x + r.w / 2, y: r.y + r.h / 2 - 14 };
                texto(c, `${actual + 1} / ${N}`, W / 2, 334, 34, '#a9a6a3', 300, 6);
                // el logo entra de golpe y luego vuela a su casilla
                if (vuelo < 1 || local < 1330) {
                    const esc = (1 + (1 - entra) * .9) * (1 - vuelo * .84), cx = W / 2 + (destino.x - W / 2) * vuelo, cy = 560 + (destino.y - 560) * vuelo;
                    const lado = 520 * .74 * esc / .83;
                    c.save(); c.globalAlpha = entra; c.drawImage(capas.grande[actual], cx - lado / 2, cy - lado / 2, lado, lado); c.restore();
                }
                estallido(W / 2, 560, (local - 120) / 520);
                if (local > 130 && local < 1050) {
                    const a = suave((local - 130) / 200);
                    c.save(); c.globalAlpha = a; texto(c, nombre, W / 2, 800 + (1 - a) * 40, 100, '#F7F5F2', 980); c.restore();
                    const listo = local >= 620, letra = listo ? p.g : letras[Math.floor(local / 65) % ng];   // suspenso: la letra gira
                    const s = listo ? 1 + (1 - suave((local - 620) / 180)) * .5 : 1;
                    c.save(); c.translate(W / 2, 908); c.scale(s, s);
                    c.fillStyle = listo ? metal(c, -46, 46) : '#1d181a'; poli(c, [[-190 + 24, -46], [190, -46], [190 - 24, 46], [-190, 46]]); c.fill();
                    if (!listo) { c.strokeStyle = P.ORO; c.lineWidth = 3; c.stroke(); }
                    texto(c, 'GRUPO ' + letra, 0, 3, 68, listo ? '#140d02' : P.ORO, 320);
                    c.restore();
                }
                const golpe = (local - 620) / 180;
                if (golpe > 0 && golpe < 1) { c.fillStyle = `rgba(${P.RGB},${.16 * (1 - golpe)})`; c.fillRect(0, 0, W, H); }
            } else {
                const a = suave(fin / 500);
                if (capas.marcaImg) { c.save(); c.globalAlpha = a; dibLogo(c, capas.marcaImg, '', W / 2, 480, 300 * (1 + (1 - a))); c.restore(); }
                c.save(); c.globalAlpha = a; c.translate(W / 2, 740); c.scale(1 + (1 - a) * .8, 1 + (1 - a) * .8);
                texto(c, 'GRUPOS LISTOS', 0, 0, 150, metal(c, -62, 62), 980); c.restore();
                c.globalAlpha = suave((fin - 900) / 500); texto(c, '¡NOS VEMOS EN LA SALA!', W / 2, 880, 56, '#F7F5F2', 960, 6); c.globalAlpha = 1;
                estallido(W / 2, 480, fin / 900); estallido(W / 2, 740, (fin - 350) / 900);
                letras.forEach((g, gi) => {                       // brillo que recorre las columnas
                    const k = (fin - 1200 - gi * 300) / 700; if (k <= 0 || k >= 1) return;
                    const { x, w } = casilla(gi, 0);
                    c.save(); c.globalAlpha = Math.sin(k * Math.PI); c.strokeStyle = P.ORO; c.lineWidth = 5; c.beginPath(); c.roundRect(x - 5, CAB - 5, w + 10, 92 + grupos[g].length * paso, 14); c.stroke(); c.restore();
                });
            }
            chispas(t);
            const paso0 = 1 - (t - INTRO) / 350; if (paso0 > 0) { c.fillStyle = `rgba(255,245,215,${paso0})`; c.fillRect(0, 0, W, H); }
        }

        const momentos = [[100, 'vuela'], [210, 'vuela'], [320, 'vuela'], [200, 'sube'], [1250, 'golpe'], [1620, 'golpe'], [2300, 'sello'], [2600, 'sube'], [INTRO, 'golpe']];
        puestos.forEach((p, n) => {
            const q = INTRO + n * PASO;
            momentos.push([q + 120, 'cae'], [q + 200, 'tic'], [q + 330, 'tic'], [q + 460, 'tic'], [q + 620, 'sello'], [q + 1050, 'vuela']);
        });
        const q = INTRO + N * PASO;
        momentos.push([q, 'golpe'], [q + 100, 'final'], [q + 350, 'golpe']);

        let raf = 0, audio = null, terminar = null;
        const parar = () => { cancelAnimationFrame(raf); audio?.cerrar(); audio = null; terminar?.(); terminar = null; };
        const animar = () => new Promise(fin => {
            terminar = fin;
            const ini = performance.now();
            const cuadro = ahora => {
                const t = Math.max(0, ahora - ini); dibujar(Math.min(t, duracion));
                if (t < duracion) raf = requestAnimationFrame(cuadro); else { terminar = null; fin(); }
            };
            raf = requestAnimationFrame(cuadro);
        });
        const reproducir = async () => { parar(); audio = sonido(momentos, duracion); await animar(); };
        async function grabar() {
            const tipo = window.MediaRecorder && ['video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
            if (!tipo || !lienzo.captureStream) throw new Error('Este navegador no permite grabar el video. Usa Chrome.');
            parar();
            grabando = true; preparar(); dibujar(0);
            const flujo = lienzo.captureStream(30);
            audio = sonido(momentos, duracion);
            if (audio) flujo.addTrack(audio.pista);
            const rec = new MediaRecorder(flujo, { mimeType: tipo, videoBitsPerSecond: 9e6, audioBitsPerSecond: 192e3 }), trozos = [];
            rec.ondataavailable = e => e.data.size && trozos.push(e.data);
            const parado = new Promise(r => { rec.onstop = r; });
            rec.start(); await animar(); rec.stop(); await parado; grabando = false; preparar(); dibujar(duracion); audio?.cerrar(); audio = null;
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob(trozos, { type: tipo }));
            a.download = 'sorteo-formato-especial.' + (tipo.startsWith('video/mp4') ? 'mp4' : 'webm');
            a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        }
        preparar(); dibujar(duracion);
        return { reproducir, grabar, parar, dibujar, duracion };
    }
    window.FormatoVideo = { montar };
    window.FormatoEstilo = { W, ORO, FUENTE, poli, ajustar, fondo, cargarImagen };
})();
