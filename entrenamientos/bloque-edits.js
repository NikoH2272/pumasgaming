/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Descargas del Bloque Especial. El Match Day se dibuja con los grupos del sorteo (bloque_especial_ver). */
(function () {
    'use strict';
    const PIEZAS = ["01-formato.png", "02-cronograma-dia-1.png", "03-cronograma-dia-2.png", "04-grupos-fase-1.png", "05-repechaje-dia-1.png", "06-repechaje-dia-2.png", "07-gran-final.png", "08-plantilla-resultados.png", "09-plantilla-campeon.png", "10-repechaje-1-equipos.png", "11-repechaje-1-tabla.png", "12-repechaje-1-clasificados.png", "13-repechaje-final-equipos.png", "14-repechaje-final-tabla.png", "15-repechaje-final-clasificados.png"];
    const TITULOS = ["01-titulo.png", "02-grupo-a.png", "03-grupo-b.png", "04-grupo-c.png", "05-grupo-d.png", "06-tabla-general.png", "07-fase-clasificatoria.png", "08-repechaje.png", "09-gran-final.png", "10-repechaje-1.png", "11-repechaje-2.png", "12-final.png", "13-grupo-e.png", "14-grupo-f.png", "15-grupo-g.png", "16-grupo-h.png", "17-grupo-i.png", "18-grupo-j.png", "19-grupo-k.png", "20-grupo-l.png", "21-grupo-m.png", "22-grupo-n.png", "23-grupo-o.png", "cruce-ab.png", "cruce-ac.png", "cruce-ad.png", "cruce-bc.png", "cruce-bd.png", "cruce-cd.png"];
    const PROMO = [['promo-4x5.png', 'Invitación 4:5'], ['promo-historia-9x16.png', 'Invitación historia'], ['bloque-especial-reel-crazy.mp4', 'Video reel'],
        ['edits-repechaje.zip', 'Repechajes (ZIP)'], ['logos-obs-bloque-especial.zip', 'Logos OBS (ZIP)']];
    const MARCAS = {
        crazy: { carpeta: 'edits-bloque/crazy/', nombre: 'CRAZY PUMAS', sello: '../imagenes/crazy-pumas.png', acento: '#E1101A', claro: '#FF4A52', texto: '#FFFFFF', pie: '@pumas_e7_gaming · Impulsado por PROYECTN' },
        pumas: { carpeta: 'edits-bloque/', nombre: 'PUMAS GAMING', sello: '../imagenes/logo-pumas-80.webp', acento: '#DCCC9C', claro: '#F6E9C3', texto: '#101111', pie: 'pumasgaming.com' } };
    let M = MARCAS[localStorage.getItem('beMarca') === 'pumas' ? 'pumas' : 'crazy'];
    const HORA = { A: '11:00 AM', B: '11:40 AM', C: '12:20 PM', D: '1:00 PM', E: '1:40 PM', F: '2:20 PM', G: '3:00 PM', H: '3:40 PM', I: '4:20 PM', J: '5:00 PM',
        K: '6:00 PM', L: '7:00 PM', M: '8:00 PM', N: '9:00 PM', O: '10:00 PM', AB: '11:35 AM', CD: '12:55 PM', AC: '2:15 PM', BD: '3:35 PM', AD: '4:55 PM', BC: '6:15 PM' };
    const $ = id => document.getElementById(id), P = window.PumasPortal, esc = P.escaparHtml;
    const nombre = f => f.replace(/^\d+-/, '').replace(/\.\w+$/, '').replace(/-/g, ' ');
    const enlace = (ruta, texto, img) => `<a href="${ruta}" download>${img ? `<img src="${ruta}" alt="${esc(texto)}" loading="lazy">` : ''}<span>${esc(texto)}</span></a>`;
    function piezas() {
        $('bdPiezas').innerHTML = PIEZAS.map(f => enlace(M.carpeta + f, nombre(f), true)).join('');
        // La invitación, el video y los logos OBS son los mismos en las dos marcas
        $('bdPromo').innerHTML = PROMO.map(([f, t]) => enlace((f === 'edits-repechaje.zip' ? M.carpeta : 'edits-bloque/') + f, t, f.endsWith('.png'))).join('');
        $('bdTitulos').innerHTML = TITULOS.map(f => enlace(M.carpeta + 'titulos/' + f, nombre(f), true)).join('');
        document.querySelectorAll('[data-marca]').forEach(b => b.setAttribute('aria-pressed', String(MARCAS[b.dataset.marca] === M)));
    }
    piezas();

    // Los cruces del día 2 juntan dos grupos de 7; antes del sorteo los cupos salen vacíos
    function jornadas(fases, equipos) {
        const por = new Map(equipos.map(e => [String(e.id), e.nombre]));
        const de = (f, k) => (fases[f]?.grupos?.[k] || []).map(id => por.get(String(id)) || '');
        const lleno = (l, n) => l.length ? l : Array(n).fill('');
        const lista = [];
        for (const k of 'ABCDEFGHIJ') lista.push({ t: 'GRUPO ' + k, sub: 'DÍA 1 · ' + HORA[k], eq: lleno(de('f1', k), 15) });
        for (const k of 'KLMNO') lista.push({ t: 'GRUPO ' + k, sub: 'DÍA 1 · ' + HORA[k], eq: lleno(de('f2', k), 15) });
        lista.push({ t: 'REPECHAJE 1', sub: 'DÍA 1 · 11:20 PM', eq: lleno(de('r1', 'U'), 15) });
        for (const c of ['AB', 'CD', 'AC', 'BD', 'AD', 'BC']) lista.push({ t: `CRUCE ${c[0]} × ${c[1]}`, sub: 'DÍA 2 · ' + HORA[c], eq: lleno([...de('f4', c[0]), ...de('f4', c[1])], 14) });
        lista.push({ t: 'REPECHAJE FINAL', sub: 'DÍA 2 · 8:00 PM', eq: lleno(de('r2', 'U'), 12) });
        lista.push({ t: 'GRAN FINAL', sub: 'DÍA 2 · 10:00 PM', eq: lleno(de('final', 'U'), 15) });
        return lista;
    }

    const cargarImg = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
    // logos.proyectn.com no deja dibujar en un lienzo: se piden por la ruta de proyectn.com
    const legible = url => {
        const m = /^https:\/\/logos\.proyectn\.com\/((?:equipos|cupos)\/.+\.webp)$/.exec(url || '');
        return m ? 'https://proyectn.com/api/logos-obs/archivo?k=' + encodeURIComponent(m[1]) : url;
    };

    async function pintar(c, j, logos, puma) {
        const g = c.getContext('2d');
        g.fillStyle = '#101111'; g.fillRect(0, 0, 1080, 1350);
        g.fillStyle = M.acento; g.fillRect(60, 51, 620, 38);
        const t = (s, x, y, px, color, fam = '"Barlow Condensed"', ancho, alin = 'left') => {
            g.font = `italic 800 ${px}px ${fam}`; g.fillStyle = color; g.textAlign = alin; g.fillText(s, x, y, ancho);
        };
        t(M.nombre + '  /  BLOQUE ESPECIAL', 76, 80, 28, M.texto);
        if (puma) g.drawImage(puma, 900, 30, 120, 120 * puma.height / puma.width);
        t('MATCH DAY', 60, 195, 100, '#F7F7F2'); t(j.t, 60, 295, 100, M.claro, undefined, 960);
        t(j.sub + ' · HORA COLOMBIA', 60, 350, 34, M.claro);
        const filas = Math.ceil(j.eq.length / 3), alto = Math.floor(860 / filas);
        for (let i = 0; i < j.eq.length; i++) {
            const x = 58 + (i % 3) * 325, y = 385 + Math.floor(i / 3) * alto, n = j.eq[i], img = await cargarImg(legible(logos[n]));
            g.fillStyle = '#1C1E1E'; g.fillRect(x, y, 313, alto - 12);
            g.fillStyle = M.acento; g.fillRect(x, y, 5, alto - 12);
            const lado = Math.min(100, alto - 62), cx = x + 156;
            if (img) { const e = Math.min(lado / img.width, lado / img.height); g.drawImage(img, cx - img.width * e / 2, y + 8 + (lado - img.height * e) / 2, img.width * e, img.height * e); }
            else t(n ? n.slice(0, 2).toUpperCase() : String(i + 1).padStart(2, '0'), cx, y + 8 + lado * .72, lado * .6, '#57564c', undefined, 280, 'center');
            t((n || 'POR DEFINIR').toUpperCase(), cx, y + alto - 24, 28, n ? '#F7F7F2' : '#8b8d88', undefined, 290, 'center');
        }
        t(M.pie, 60, 1305, 28, M.claro, undefined, 620); t('FREE FIRE · ESCUADRAS', 1020, 1305, 28, '#B9BCB7', undefined, 400, 'right');
    }

    (async () => {
        let d = { datos: { fases: {} }, equipos: [] };
        try {
            const r = await P.db().rpc('bloque_especial_ver', { p_cupo: null });
            if (r.error) throw r.error;
            d = r.data;
        } catch (_) { $('bdAviso').textContent = 'No se pudieron leer los grupos: el Match Day sale sin equipos.'; }
        const lista = jornadas(d.datos?.fases || {}, d.equipos || []);
        const logos = {};
        const nombres = [...new Set(lista.flatMap(j => j.eq).filter(Boolean))];
        if (nombres.length) {
            const r = await P.db().rpc('salas_logos', { p_seccion: 'crazy', p_nombres: nombres });
            Object.entries(r.data?.logos || {}).forEach(([n, l]) => { if (l?.url) logos[n] = l.url; });
        }
        await Promise.all(['italic 800 40px "Barlow Condensed"'].map(f => document.fonts.load(f)));
        $('bdMatch').innerHTML = lista.map((j, i) => `<button type="button" data-i="${i}"><canvas width="1080" height="1350"></canvas><span>${esc(j.t)}</span></button>`).join('');
        const lienzos = $('bdMatch').querySelectorAll('canvas');
        const dibujar = async () => {
            const sello = await cargarImg(M.sello);
            for (let i = 0; i < lista.length; i++) await pintar(lienzos[i], lista[i], logos, sello);
        };
        await dibujar();
        $('bdMarca').addEventListener('click', async e => {
            const b = e.target.closest('[data-marca]'); if (!b) return;
            M = MARCAS[b.dataset.marca]; localStorage.setItem('beMarca', b.dataset.marca);
            piezas(); await dibujar();
        });
        $('bdMatch').addEventListener('click', e => {
            const b = e.target.closest('button'); if (!b) return;
            b.querySelector('canvas').toBlob(blob => {
                if (!blob) { $('bdAviso').textContent = 'No se pudo generar la imagen.'; return; }
                const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
                a.download = `${M.nombre.split(' ')[0].toLowerCase()}-match-day-${lista[b.dataset.i].t.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
                a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
            });
        });
    })();
})();
