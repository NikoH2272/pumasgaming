/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Edits de resultados del Formato Especial (1080×1350), con el mismo estilo del video del sorteo. */
(function () {
    'use strict';
    const W = 1080, H = 1350;

    function lista(E, bloques, grupos, fin, rep) {
        const T = window.FormatoTablas, filas = bloques.flatMap(b => b.filas);
        const general = filas.length ? T.tabla(E.equipos, filas, E.datos.alias).filas : [];
        const grupoDe = new Map();
        T.GRUPOS.forEach(g => grupos[g].forEach(e => e && grupoDe.set(String(e.id), g)));
        const todos = new Map();
        bloques.forEach(b => b.jugadores.forEach(j => {
            const k = T.norm(j.jugador) + '|' + T.norm(j.equipo), r = todos.get(k) || { jugador: j.jugador, equipo: j.equipo, kills: 0, dano: 0, salas: 0 };
            r.kills += j.kills; r.dano += j.dano; r.salas += j.salas; r.foto = r.foto || j.foto; todos.set(k, r);
        }));
        const top = [...todos.values()].sort((a, b) => b.kills - a.kills || b.dano - a.dano);
        const completo = bloques.every(b => b.filas.length);
        const mvp = (nombre, j) => ({ nombre, tipo: 'mvp', listo: !!j, j });
        const deFinal = [
            { nombre: 'Final Booyah de Oro', tipo: 'final', listo: true, fin },
            { nombre: 'Campeón Booyah de Oro', tipo: 'oro', listo: !!fin?.campeon, e: fin?.campeon, meta: fin?.meta },
            { nombre: 'Tabla de la final', tipo: 'tabla', listo: !!fin?.tabla.length, filas: fin?.tabla || [], oro: fin?.campeon?.id }
        ];
        const delGrupo = g => grupos[g].filter(Boolean);
        const antes = [
            ...T.CRUCES.map(c => ({ nombre: 'Match day ' + c.nombre, tipo: 'matchday', listo: c.grupos.some(g => delGrupo(g).length), cruce: c,
                fecha: E.datos.horarios?.[c.k]?.fecha, lados: c.grupos.map(g => ({ g, equipos: delGrupo(g) })) })),
            ...T.GRUPOS.map(g => ({ nombre: 'Grupo ' + g, tipo: 'grupo', listo: delGrupo(g).length > 0, equipos: delGrupo(g) }))
        ];
        // foto de perfil 1:1 de cada grupo de WhatsApp (salen aunque el grupo aún no tenga equipos)
        const perfiles = T.GRUPOS.map(g => ({ nombre: 'Perfil grupo ' + g, tipo: 'perfil', listo: true, grupo: g }));
        const corte = Math.min(Number(E.datos.clasifican) || 0, general.length);
        const pasan = fin?.pasan;
        const clasificados = E.datos.formato !== 'abcd' ? general.slice(0, corte)       // en A×B×C×D son los finalistas: directos + repechaje
            : (pasan?.lados[0].equipos || []).map(e => general.find(f => String(f.id) === String(e.id))).filter(Boolean);
        const diaFinal = { nombre: 'Match day Final', tipo: 'mdfinal', listo: !!pasan, fecha: fin?.fecha, meta: fin?.meta,
            equipos: pasan ? pasan.lados[0].equipos.map(e => ({ nombre: e.nombre, letra: pasan.letra[e.id] })) : [] };
        // escuadras destacadas de todo el formato (cruces y final): la que más mata y la más constante
        const juegos = [...filas, ...(fin?.filas || []).map(f => ({ ...f, final: true }))], de = T.resolver(E.equipos, E.datos.alias);
        const cuadras = new Map();
        juegos.forEach(f => {
            const e = de(f.equipo_nombre);
            if (!e) return;
            const r = cuadras.get(e.nombre) || { equipo: e.nombre, kills: 0, puntos: [] };
            r.kills += f.kill_score || 0; r.puntos.push(f.total_score || 0); cuadras.set(e.nombre, r);
        });
        const mayor = Math.max(0, ...[...cuadras.values()].map(r => r.puntos.length));
        [...cuadras.values()].forEach(r => {
            r.media = r.puntos.reduce((s, p) => s + p, 0) / r.puntos.length;
            const desv = Math.sqrt(r.puntos.reduce((s, p) => s + (p - r.media) ** 2, 0) / r.puntos.length);
            r.firme = r.media * (.5 + .5 * (r.media > 0 ? Math.max(0, 1 - desv / r.media) : 0));
        });
        const letal = [...cuadras.values()].sort((a, b) => b.kills - a.kills || b.firme - a.firme)[0];
        const constante = [...cuadras.values()].filter(r => r.puntos.length >= mayor / 2).sort((a, b) => b.firme - a.firme)[0];
        const gente = new Map();
        [...bloques.flatMap(b => b.jugadores), ...(fin?.jugadores || [])].forEach(j => {
            const nombre = de(j.equipo)?.nombre || j.equipo, k = nombre + '|' + T.norm(j.jugador), r = gente.get(k) || { jugador: j.jugador, equipo: nombre, kills: 0, dano: 0 };
            r.kills += j.kills; r.dano += j.dano; gente.set(k, r);
        });
        const cuadra = (nombre, r, dato) => ({ nombre, tipo: 'escuadra', listo: !!r, equipo: r?.equipo, dato: r ? dato(r) : '',
            jugadores: [...gente.values()].filter(j => j.equipo === r?.equipo).sort((a, b) => b.kills - a.kills || b.dano - a.dano).slice(0, 4) });
        const destacadas = [
            cuadra('Escuadra más letal', letal, r => `${r.kills} KILLS EN ${r.puntos.length} SALAS`),
            cuadra('Escuadra más constante', constante, r => `${r.media.toFixed(1)} PUNTOS POR SALA EN ${r.puntos.length} SALAS`)
        ];
        const letales = [...(fin?.jugadores || [])].sort((a, b) => b.kills - a.kills || b.dano - a.dano).slice(0, 15)
            .map(j => ({ nombre: de(j.equipo)?.nombre || j.equipo, jugador: j.jugador, kills: j.kills, dano: j.dano }));
        const topLetales = { nombre: 'Top 15 letales de la final', tipo: 'letales', listo: letales.length > 0, filas: letales };
        // resultados de cada grupo: puesto en la general, si pasa, jugadores del líder y MVP (solo cruces, sin la final)
        const delCruce = new Map();
        bloques.flatMap(b => b.jugadores).forEach(j => {
            const nombre = de(j.equipo)?.nombre || j.equipo, k = nombre + '|' + T.norm(j.jugador), r = delCruce.get(k) || { jugador: j.jugador, equipo: nombre, kills: 0, dano: 0 };
            r.kills += j.kills; r.dano += j.dano; delCruce.set(k, r);
        });
        const porKills = [...delCruce.values()].sort((a, b) => b.kills - a.kills || b.dano - a.dano);
        const finalistas = E.datos.formato === 'abcd' && pasan ? new Set(pasan.lados[0].equipos.map(e => String(e.id))) : null;
        const cupos = E.datos.formato === 'abcd' ? 10 : corte;
        const resultadoDeGrupo = g => {
            const f = general.map((e, i) => ({ ...e, puesto: i + 1, pasa: finalistas ? finalistas.has(String(e.id)) : i < cupos }))
                .filter(e => grupoDe.get(String(e.id)) === g);
            const suyos = new Set(f.map(e => e.nombre));
            return { nombre: 'Tabla grupo ' + g, tipo: 'resgrupo', listo: f.length > 0, grupo: g, filas: f,
                salas: Math.max(0, ...f.map(e => e.salas || 0)),
                jugadores: porKills.filter(j => j.equipo === f[0]?.nombre).slice(0, 4),
                mvp: porKills.find(j => suyos.has(j.equipo)) };
        };
        const podioFinal = { nombre: 'Podio de la final', tipo: 'podio', listo: (fin?.tabla?.length || 0) > 2, top: (fin?.tabla || []).slice(0, 3), oro: fin?.campeon?.id };
        const horas = [...T.CRUCES.map(c => ({ nombre: c.nombre.replace(' vs ', ' × '), fecha: E.datos.horarios?.[c.k]?.fecha }))
            .sort((a, b) => new Date(a.fecha || '9999') - new Date(b.fecha || '9999')),
            ...(E.f?.repechaje ? [{ nombre: 'REPECHAJE', fecha: E.datos.repechaje?.fecha, clase: 'rep' }] : []),
            { nombre: 'GRAN FINAL', fecha: E.datos.final?.fecha, clase: 'fin' }];
        const formato = { nombre: 'Formato y horarios', tipo: 'formato', listo: horas.some(h => h.fecha), horas, reglas: E.f?.repechaje,
            cuantos: E.cupo?.cupos_totales, ngrupos: T.GRUPOS.length, salas: E.f?.salas };
        // repechaje (A×B×C×D): quiénes lo juegan y cómo queda su tabla
        const juegan = rep?.juegan || [], letraRep = juegan.length ? T.letras(juegan) : {};
        const delRepechaje = !rep ? [] : [
            { nombre: 'Match day Repechaje', tipo: 'mdfinal', listo: juegan.length > 0, fecha: rep.fecha, cabeza: ['REPECHAJE', 'MATCH DAY'],
                chapa: `PASAN ${E.f.repechaje.pasan} A LA FINAL`, equipos: juegan.map(e => ({ nombre: e.nombre, letra: letraRep[e.id] })) },
            { nombre: 'Tabla del repechaje', tipo: 'tabla', listo: !!rep.filas.length, corte: E.f.repechaje.pasan,
                cabeza: ['REPECHAJE', `PASAN LOS PRIMEROS ${E.f.repechaje.pasan}`], rotulo: 'LÍDER DEL REPECHAJE',
                filas: (rep.tabla || []).map((f, i) => ({ ...f, pasa: i < E.f.repechaje.pasan })) }
        ];
        return [...delRepechaje, formato, podioFinal, topLetales, ...destacadas, diaFinal, { nombre: 'Clasificados', tipo: 'clasificados', listo: clasificados.length > 0, filas: clasificados, total: general.length, fin }, ...perfiles, ...antes, ...deFinal,
            { nombre: 'Campeón', tipo: 'campeon', listo: completo && general.length > 0, e: general[0] },
            { nombre: 'Podio', tipo: 'podio', listo: general.length > 2, top: general.slice(0, 3) },
            { nombre: 'Tabla general', tipo: 'tablah', listo: general.length > 0, filas: general },   // horizontal: caben los 28
            ...T.GRUPOS.map(resultadoDeGrupo),
            mvp('MVP general', top[0]),
            ...bloques.map(b => mvp('MVP ' + b.nombre, b.jugadores[0])),
            ...bloques.map(b => {
                const n = b.escuadra && (b.escuadra.nombre || b.escuadra.equipo);
                return { nombre: 'Escuadra ' + b.nombre, tipo: 'escuadra', listo: !!n, equipo: n, jugadores: b.jugadores.filter(j => T.norm(j.equipo) === T.norm(n)).slice(0, 4) };
            })
        ].map(x => {
            const extra = {};
            if (x.tipo === 'campeon' && x.e) extra.jugadores = porKills.filter(j => j.equipo === x.e.nombre).slice(0, 4);
            if (x.tipo === 'oro' && x.e) extra.jugadores = [...gente.values()].filter(j => j.equipo === x.e.nombre).sort((a, b) => b.kills - a.kills || b.dano - a.dano).slice(0, 4);
            if (x.nombre === 'Tabla de la final') extra.deFinal = true;
            if (x.nombre.startsWith('Tabla general')) {
                extra.filas = x.filas.map((f, i) => ({ ...f, pasa: finalistas ? finalistas.has(String(f.id)) : i + (x.desde || 0) < cupos }));
                extra.corte = finalistas ? 0 : cupos;
                extra.mvp = porKills[0];
            }
            return { ...x, ...extra, titulo: E.cupo.titulo };
        });
    }

    /* Un solo diseño para todas las piezas, en dos modelos: Crazy Pumas (rojo y oro) y Pumas Gaming (negro y champaña) */
    const BLANCO = '#F7F5F2', GRIS = '#A9A6A3', TINTA = '#140d02', LINEA = '#2b2527', FILA = 'rgba(22,19,20,.95)';
    const MARCAS = {
        crazy: { NOMBRE: 'CRAZY PUMAS', SELLO: '../imagenes/crazy-pumas.png', COPA: '../imagenes/copa-crazy.webp', ACENTO: '#E1101A', SOBRE: '#F7F5F2', ORO: '#F2BE2E', NEGRO: '#060505', LUZ: '#34080b', LIDER: ['#5a0b10', '#150d0d'], MVP: '#170b0c', RGB: '242,190,46', RGB2: '225,16,26',
            METAL: ['#FFF3B8', '#F7CB45', '#B97F0E', '#FFE184', '#C58B14'] },
        pumas: { NOMBRE: 'PUMAS GAMING', SELLO: '../imagenes/LOGO%20PUMAS%20WEB.png', COPA: '../imagenes/copa-pumas.webp', ACENTO: '#D8C395', SOBRE: '#141210', ORO: '#D8C395', NEGRO: '#0A0A0A', LUZ: '#2a2519', LIDER: ['#3d3522', '#14120e'], MVP: '#17150f', RGB: '216,195,149', RGB2: '216,195,149',
            METAL: ['#FFFBEF', '#E8D6A8', '#9C8552', '#F4E7C4', '#AD955C'] }
    };
    const M = 72, ANCHO = W - M * 2;
    const METAL = {
        plata: ['#FFFFFF', '#D5DAE0', '#858C96', '#EEF1F4', '#9097A1'],
        bronce: ['#FFD9B5', '#D88A4E', '#86461D', '#EFAE78', '#9C5626']
    };
    const LUCES = { plata: '200,210,225', bronce: '216,138,78' };

    async function pintar(lienzo, x, logos) {
        const S = window.FormatoEstilo, c = lienzo.getContext('2d');
        const P = MARCAS[x.marca] || MARCAS.crazy, { ACENTO, SOBRE, ORO, NEGRO, RGB, RGB2 } = P;
        const METALES = { ...METAL, oro: P.METAL }, HALO = { ...LUCES, oro: RGB };
        await Promise.all([`italic 800 40px ${S.FUENTE}`, `700 40px ${S.FUENTE}`].map(f => document.fonts?.load(f))).catch(() => { });
        const imgs = new Map();
        const usa = [...(x.equipos || []).map(e => e.nombre), ...(x.lados || []).flatMap(l => l.equipos.map(e => e.nombre)), x.e?.nombre, x.equipo, x.j?.equipo, x.mvp?.equipo,
            ...(x.top || []).map(e => e.nombre), ...(x.filas || []).map(e => e.nombre)].filter(Boolean);
        await Promise.all(usa.map(async n => imgs.set(n, await S.cargarImagen(logos.get(n)))));
        const sello = await S.cargarImagen(P.SELLO);
        const copa = ['final', 'oro', 'campeon'].includes(x.tipo) ? await S.cargarImagen(P.COPA) : null;
        const foto = x.tipo === 'mvp' && (x.j?.propia || x.j?.foto) ? await S.cargarImagen(x.j.propia || x.j.foto) : null;

        /* ——— herramientas ——— */
        const limpio = s => String(s ?? '').replace(/[\u3164\uFFA0\u2800]/g, ' ').replace(/\s+/g, ' ').trim();
        const num = v => Math.round(v || 0).toLocaleString('es', { useGrouping: 'always' });
        const t = (s, px, py, tam, color = BLANCO, { max = ANCHO, lado = 'center', it = false, esp = 0 } = {}) => {
            c.save(); c.textAlign = lado; c.textBaseline = 'middle'; c.fillStyle = color; c.letterSpacing = esp + 'px';
            const f = n => `${it ? 'italic 800' : '700'} ${n}px ${S.FUENTE}`, v = limpio(s);
            c.font = f(tam); const m = c.measureText(v).width; if (m > max) c.font = f(Math.floor(tam * max / m));
            c.fillText(v, px, py); c.restore();
        };
        const caja = (px, py, w, h, color, r = 8) => { c.beginPath(); c.roundRect(px, py, w, h, r); c.fillStyle = color; c.fill(); };
        const borde = (px, py, w, h, color, g = 2, r = 10) => { c.beginPath(); c.roundRect(px, py, w, h, r); c.strokeStyle = color; c.lineWidth = g; c.stroke(); };
        const poli = (p, color) => { c.fillStyle = color; S.poli(c, p); c.fill(); };
        const metal = (y0, y1, m = 'oro') => { const l = c.createLinearGradient(0, y0, 0, y1); METALES[m].forEach((k, i) => l.addColorStop([0, .3, .58, .76, 1][i], k)); return l; };
        const conSombra = (f, blur = 18, color = 'rgba(0,0,0,.75)', dy = 6) => { c.save(); c.shadowColor = color; c.shadowBlur = blur; c.shadowOffsetY = dy; f(); c.restore(); };
        const titular = (s, px, py, tam, m = 'oro', o = {}) => conSombra(() => t(s, px, py, tam, metal(py - tam * .38, py + tam * .38, m), { it: true, ...o }));
        const panel = (px, py, w, h, { color = LINEA, franja, r = 14 } = {}) => {
            const l = c.createLinearGradient(0, py, 0, py + h); l.addColorStop(0, 'rgba(32,25,27,.96)'); l.addColorStop(1, 'rgba(13,11,12,.96)');
            conSombra(() => caja(px, py, w, h, l, r), 26, 'rgba(0,0,0,.6)', 10);
            if (franja) { c.save(); c.beginPath(); c.roundRect(px, py, w, h, r); c.clip(); c.fillStyle = franja; c.fillRect(px, py, w, 6); c.restore(); }
            borde(px, py, w, h, color, 1.5, r);
        };
        const luzRadial = (cx, cy, r, color = HALO.oro, a = .3) => {
            const l = c.createRadialGradient(cx, cy, 0, cx, cy, r); l.addColorStop(0, `rgba(${color},${a})`); l.addColorStop(1, `rgba(${color},0)`);
            c.fillStyle = l; c.fillRect(cx - r, cy - r, r * 2, r * 2);
        };
        const rayos = (cx, cy, r, a = .16) => {
            c.save(); c.translate(cx, cy);
            const l = c.createRadialGradient(0, 0, r * .2, 0, 0, r); l.addColorStop(0, `rgba(${RGB},${a})`); l.addColorStop(1, `rgba(${RGB},0)`); c.fillStyle = l;
            for (let i = 0; i < 28; i++) { c.rotate(Math.PI / 14); c.beginPath(); c.moveTo(0, 0); c.lineTo(r, -r * .045); c.lineTo(r, r * .045); c.fill(); }
            c.restore();
        };
        const pastilla = (s, cx, cy, tam = 32) => {
            c.save(); c.font = `700 ${tam}px ${S.FUENTE}`; c.letterSpacing = '7px'; const w = Math.min(ANCHO, c.measureText(s).width + 72); c.restore();
            const h = tam + 22, px = cx - w / 2;
            conSombra(() => poli([[px + 16, cy - h / 2], [px + w, cy - h / 2], [px + w - 16, cy + h / 2], [px, cy + h / 2]], metal(cy - h / 2, cy + h / 2)), 30, `rgba(${RGB},.45)`, 0);
            t(s, cx + 3, cy + 1, tam, '#1c1203', { max: w - 40, esp: 7 });
        };
        const dibujar = (i, cx, cy, w, h, alfa = 1) => {
            const k = Math.min(w / i.img.width, h / i.img.height);
            c.save(); c.globalAlpha = alfa; c.drawImage(i.img, cx - i.img.width * k / 2, cy - i.img.height * k / 2, i.img.width * k, i.img.height * k); c.restore();
        };
        const hexagono = (cx, cy, r, color = ORO, g = 5) => {
            c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath();
            c.fillStyle = '#0b0a0a'; c.fill(); c.strokeStyle = color; c.lineWidth = g; c.stroke();
        };
        const logo = (n, cx, cy, lado, brillo = 0) => {
            const i = imgs.get(n);
            if (i && i.limpia) { c.save(); if (brillo) { c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = brillo; } dibujar(i, cx, cy, lado, lado); c.restore(); return; }
            hexagono(cx, cy, lado / 2, ORO, Math.max(2, lado / 40));
            t(limpio(n).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase(), cx, cy, lado * .4, ORO, { max: lado * .8 });
        };
        const fondo = () => {
            const AW = lienzo.width;                                     // la tabla general es horizontal
            c.fillStyle = NEGRO; c.fillRect(0, 0, AW, lienzo.height);
            const l = c.createRadialGradient(AW / 2, 420, 40, AW / 2, 420, 900); l.addColorStop(0, P.LUZ); l.addColorStop(1, NEGRO); c.fillStyle = l; c.fillRect(0, 0, AW, lienzo.height);
            if (sello) dibujar(sello, AW / 2, lienzo.height * .56, 940, 940, .035);
            const zarpas = () => [[0, 300], [56, 352], [112, 396]].forEach(([dx, y]) => poli([[-40 + dx, y], [190 + dx, y - 620], [-6 + dx, y - 20]], ACENTO));
            c.save(); c.globalAlpha = .9; zarpas(); c.translate(AW, lienzo.height); c.rotate(Math.PI); zarpas(); c.restore();
            let s = 31; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
            for (let i = 0; i < 110; i++) { c.save(); c.globalAlpha = .12 + az() * .3; c.fillStyle = i % 3 ? ORO : ACENTO; c.translate(az() * AW, az() * lienzo.height); c.rotate(az() * 6); c.fillRect(-2, -6 - az() * 5, 4, 14); c.restore(); }
        };
        const cabecera = (titulo, sub) => {
            fondo();
            if (sello) dibujar(sello, W / 2, 66, 100, 90);
            t(x.titulo.toUpperCase(), W / 2, 128, 27, GRIS, { max: 720, esp: 6 });
            titular(titulo, W / 2, 206, 118);
            if (sub) t(sub, W / 2, 278, 28, BLANCO, { esp: 7 });
            else poli([[W / 2 - 190, 268], [W / 2 + 196, 268], [W / 2 + 190, 276], [W / 2 - 196, 276]], ACENTO);
        };
        const pie = () => {
            const l = c.createLinearGradient(0, H - 132, 0, H - 84); l.addColorStop(0, 'rgba(6,5,5,0)'); l.addColorStop(1, 'rgba(6,5,5,.97)');
            c.fillStyle = l; c.fillRect(0, H - 132, W, 132); c.fillStyle = LINEA; c.fillRect(M, H - 92, ANCHO, 2);
            t(P.NOMBRE, M, H - 50, 36, BLANCO, { lado: 'left', esp: 4 }); t('@pumas_e7_gaming', W - M, H - 50, 28, GRIS, { lado: 'right' });
            t('IMPULSADO POR PROYECTN', W / 2, H - 17, 20, GRIS, { esp: 5 });
        };
        const barra = (y, cols) => { caja(M, y, ANCHO, 44, ACENTO, 6); cols.forEach(([n, px, lado]) => t(n, px, y + 23, 22, SOBRE, { max: 110, lado: lado || 'center', esp: 1 })); };
        const tiraMvp = (j, y, rotulo) => {
            caja(M, y, ANCHO, 92, P.MVP, 10); caja(M, y, 190, 92, ORO, 10);
            t('MVP', M + 95, y + 35, 50, TINTA, { it: true }); t(rotulo, M + 95, y + 73, 20, TINTA, { max: 170, esp: 3 });
            logo(j.equipo, 316, y + 46, 66);
            t(j.jugador, 364, y + 31, 42, BLANCO, { max: 360, lado: 'left', it: true });
            t(limpio(j.equipo).toUpperCase(), 364, y + 69, 22, GRIS, { max: 360, lado: 'left', esp: 2 });
            t(j.kills, 815, y + 37, 56, ORO, { max: 100, it: true }); t('KILLS', 815, y + 75, 18, GRIS, { esp: 3 });
            t(num(j.dano), 936, y + 37, 44, BLANCO, { max: 130 }); t('DAÑO', 936, y + 75, 18, GRIS, { esp: 3 });
        };
        // tarjeta del líder: logo, nombre, puntos, kills, booyah y (si hay sitio) sus jugadores
        const lider = (l, y, rotulo, jugadores) => {
            const h = jugadores ? 300 : 206, deg = c.createLinearGradient(M, y, W - M, y + h * .65);
            deg.addColorStop(0, P.LIDER[0]); deg.addColorStop(1, P.LIDER[1]);
            conSombra(() => caja(M, y, ANCHO, h, deg, 14), 30, `rgba(${RGB},.45)`, 0);
            borde(M, y, ANCHO, h, ORO, 3, 14);
            const cy = y + (jugadores ? 114 : h / 2), r = jugadores ? 92 : 84;
            hexagono(M + 112, cy, r); logo(l.nombre, M + 112, cy, r * 1.4);
            t(rotulo, M + 226, y + 34, 24, ORO, { max: 500, lado: 'left', esp: 5 });
            t(limpio(l.nombre).toUpperCase(), M + 226, y + (jugadores ? 84 : 82), 66, BLANCO, { max: ANCHO - 250, lado: 'left', it: true });
            [['PUNTOS', l.puntos], ['KILLS', l.kills], ['BOOYAH', l.booyahs]].forEach(([n, v], i) => {
                const px = M + 226 + i * 232, py = y + (jugadores ? 124 : 118); caja(px, py, 216, 72, 'rgba(0,0,0,.45)');
                t(v, px + 74, py + 38, 54, i ? BLANCO : ORO, { max: 120, it: true }); t(n, px + 162, py + 38, 22, GRIS, { max: 92, esp: 2 });
            });
            if (!jugadores) return;
            if (!jugadores.length) t('SIN ESTADÍSTICAS DE JUGADORES', W / 2, y + 255, 26, GRIS, { esp: 4 });
            jugadores.forEach((j, i) => {
                const w = (ANCHO - 60) / 4, px = M + 18 + i * (w + 8);
                caja(px, y + 226, w, 56, 'rgba(255,255,255,.07)', 6);
                t(j.jugador, px + 14, y + 255, 27, BLANCO, { max: w - 88, lado: 'left' }); t(j.kills + ' K', px + w - 14, y + 255, 27, ORO, { max: 60, lado: 'right' });
            });
        };
        const fechaDe = (iso, o) => new Intl.DateTimeFormat('es', o).format(new Date(iso));
        const diaDe = iso => iso ? fechaDe(iso, { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase() : 'FECHA POR CONFIRMAR';
        const ZONAS = [['COLOMBIA', 'America/Bogota'], ['MÉXICO', 'America/Mexico_City'], ['ARGENTINA', 'America/Argentina/Buenos_Aires']];
        // banda dorada con el día y las tres horas
        const cartelFecha = (iso, y) => {
            conSombra(() => poli([[M + 22, y], [W - M, y], [W - M - 22, y + 76], [M, y + 76]], metal(y, y + 76)), 26, `rgba(${RGB},.35)`, 0);
            t(diaDe(iso), W / 2, y + 40, 50, TINTA, { max: ANCHO - 80, it: true });
            ZONAS.forEach(([p, z], i) => {
                const w = (ANCHO - 24) / 3, px = M + i * (w + 12);
                panel(px, y + 90, w, 92, { r: 10 });
                t(iso ? fechaDe(iso, { timeZone: z, hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase() : '—', px + w / 2, y + 124, 44, BLANCO, { max: w - 20, it: true });
                t(p, px + w / 2, y + 162, 20, GRIS, { esp: 4 });
            });
        };

        /* ——— piezas ——— */
        const piezas = {
            perfil() {                                   // WhatsApp la recorta en círculo: todo va al centro
                fondo();
                rayos(W / 2, 590, 480, .2); luzRadial(W / 2, 590, 340, RGB2, .45);
                c.strokeStyle = metal(40, 1040); c.lineWidth = 20; c.beginPath(); c.arc(W / 2, W / 2, 505, 0, Math.PI * 2); c.stroke();
                c.strokeStyle = ACENTO; c.lineWidth = 8; c.beginPath(); c.arc(W / 2, W / 2, 476, 0, Math.PI * 2); c.stroke();
                if (sello) dibujar(sello, W / 2, 188, 240, 200);
                t('GRUPO', W / 2, 352, 104, BLANCO, { max: 560, it: true, esp: 8 });
                titular(x.grupo, W / 2, 600, 470);
                pastilla('FORMATO ESPECIAL', W / 2, 850, 42);
                t(P.NOMBRE, W / 2, 928, 38, ORO, { max: 420, esp: 4 }); t('@pumas_e7_gaming', W / 2, 968, 28, BLANCO, { max: 360 });
                t('IMPULSADO POR PROYECTN', W / 2, 1002, 19, GRIS, { max: 300 });
            },
            bienvenida() {
                fondo();
                if (sello) dibujar(sello, W / 2, 96, 150, 140);
                t(x.titulo.toUpperCase(), W / 2, 196, 30, GRIS, { max: 760, esp: 6 });
                titular('BIENVENIDOS', W / 2, 300, 168);
                poli([[W / 2 - 220, 386], [W / 2 + 226, 386], [W / 2 + 220, 395], [W / 2 - 226, 395]], ACENTO);
                rayos(W / 2, 680, 520, .2); luzRadial(W / 2, 680, 360, RGB2, .5);
                logo(x.equipo, W / 2, 680, 500, 50);
                panel(M, 958, ANCHO, 150, { color: `rgba(${RGB},.6)`, franja: ACENTO });
                conSombra(() => t(limpio(x.equipo).toUpperCase(), W / 2, 1038, 92, BLANCO, { max: ANCHO - 60, it: true }));
                pastilla(x.grupo ? 'GRUPO ' + x.grupo : 'EQUIPO CONFIRMADO', W / 2, 1166, 36);
                pie();
            },
            matchday() {
                cabecera(x.nombre.replace(/^Match day /i, '').toUpperCase(), 'MATCH DAY');
                cartelFecha(x.fecha, 310);
                const cw = (ANCHO - 20) / 2;
                x.lados.forEach((l, i) => {
                    const px = M + i * (cw + 20);
                    caja(px, 512, cw, 62, ACENTO, 8); t('GRUPO ' + l.g, px + cw / 2, 545, 44, SOBRE, { it: true });
                    l.equipos.slice(0, 7).forEach((e, n) => {
                        const y = 586 + n * 92;
                        panel(px, y, cw, 84, { r: 8 }); caja(px, y + 16, 5, 52, ORO, 2);
                        logo(e.nombre, px + 58, y + 42, 68);
                        t(limpio(e.nombre).toUpperCase(), px + 104, y + 43, 36, BLANCO, { max: cw - 118, lado: 'left' });
                    });
                });
                if (x.lados.every(l => l.equipos.length)) {
                    const cy = 586 + Math.max(...x.lados.map(l => Math.min(7, l.equipos.length))) * 46;
                    hexagono(W / 2, cy, 40, ORO, 4); t('VS', W / 2, cy + 2, 36, ORO, { it: true });
                }
                pie();
            },
            grupo() {
                cabecera(x.nombre.toUpperCase(), 'EQUIPOS CONFIRMADOS');
                const lista = x.equipos.slice(0, 7), cw = (ANCHO - 20) / 2, h = 214;
                lista.forEach((e, i) => {
                    const solo = i === lista.length - 1 && lista.length % 2 === 1;
                    const px = solo ? (W - cw) / 2 : M + (i % 2) * (cw + 20), y = 312 + Math.floor(i / 2) * (h + 14);
                    panel(px, y, cw, h, { franja: ACENTO });
                    luzRadial(px + cw / 2, y + 88, 90, HALO.oro, .22);
                    logo(e.nombre, px + cw / 2, y + 90, 138, 22);
                    t(limpio(e.nombre).toUpperCase(), px + cw / 2, y + 184, 40, BLANCO, { max: cw - 28, it: true });
                });
                pie();
            },
            final() {
                cabecera('LA FINAL', 'FORMATO ESPECIAL');
                rayos(W / 2, 500, 480, .2); luzRadial(W / 2, 500, 360, RGB2, .45);
                if (copa) conSombra(() => dibujar(copa, W / 2, 496, 620, 420), 60, `rgba(${RGB2},.6)`, 0);
                titular('BOOYAH DE ORO', W / 2, 782, 156);
                cartelFecha(x.fin?.fecha, 880);
                pastilla(x.fin?.meta ? `META ${x.fin.meta} PUNTOS · DESPUÉS GANA EL BOOYAH` : 'EL BOOYAH DE ORO DECIDE', W / 2, 1135, 30);
                pie();
            },
            resgrupo() {
                cabecera('GRUPO ' + x.grupo, 'RESULTADOS' + (x.salas ? ` · ${x.salas} SALAS` : ''));
                lider(x.filas[0], 304, 'LÍDER DEL GRUPO', x.jugadores);
                const xB = 622, xK = 724, xP = 832, xG = 956;
                barra(620, [['#', 112], ['EQUIPO', 228, 'left'], ['BOOYAH', xB], ['KILLS', xK], ['PUNTOS', xP], ['GENERAL', xG]]);
                x.filas.slice(1, 7).forEach((f, i) => {
                    const y = 672 + i * 76, m = y + 36;
                    caja(M, y, ANCHO, 70, FILA, 6); caja(M, y, 80, 70, i < 2 ? '#2d2a2b' : '#1d1a1b', 6); caja(M, y, 6, 70, f.pasa ? ORO : '#5a5254', 3);
                    t(i + 2, 112, m, 42, i < 2 ? BLANCO : GRIS, { max: 60, it: true });
                    logo(f.nombre, 190, y + 35, 60);
                    t(limpio(f.nombre).toUpperCase(), 232, m, 38, BLANCO, { max: 350, lado: 'left' });
                    t(f.booyahs, xB, m, 36, f.booyahs ? BLANCO : '#77716f'); t(f.kills, xK, m, 36); t(f.puntos, xP, m, 46, ORO, { max: 100, it: true });
                    caja(xG - 40, y + 14, 80, 42, f.pasa ? `rgba(${RGB},.16)` : 'rgba(255,255,255,.05)', 21);
                    t('#' + f.puesto, xG, m, 28, f.pasa ? ORO : GRIS, { max: 70 });
                });
                if (x.mvp) tiraMvp(x.mvp, 1140, 'DEL GRUPO');
                pie();
            },
            tabla() {
                if (x.deFinal) return this.tablaFinal();
                const desde = x.desde || 0, primera = !desde, filas = primera ? x.filas.slice(1) : x.filas;
                if (x.cabeza) cabecera(...x.cabeza);
                else cabecera('TABLA GENERAL', desde ? `PUESTOS ${desde + 1} A ${desde + x.filas.length}` : (x.corte ? `CLASIFICAN LOS PRIMEROS ${x.corte}` : 'ASÍ VA LA TABLA'));
                if (primera) lider(x.filas[0], 304, x.rotulo || 'LÍDER DE LA TABLA');
                const xB = 730, xK = 838, xP = 952, y0 = primera ? 524 : 308;
                barra(y0, [['#', 112], ['EQUIPO', 228, 'left'], ['BOOYAH', xB], ['KILLS', xK], ['PUNTOS', xP]]);
                const conMvp = x.mvp && !primera && filas.length <= 10;
                const paso = Math.min(86, Math.floor(((conMvp ? 1128 : 1238) - y0 - 52) / Math.max(filas.length, 1))), h = paso - Math.max(4, Math.round(paso * .09));
                filas.forEach((f, i) => {
                    const y = y0 + 52 + i * paso, m = y + h / 2 + 1, puesto = desde + i + (primera ? 2 : 1), pasa = !!f.pasa;
                    caja(M, y, ANCHO, h, FILA, 6); caja(M, y, 80, h, pasa ? '#2d2a2b' : '#1d1a1b', 6); caja(M, y, 6, h, pasa ? ORO : '#5a5254', 3);
                    t(puesto, 112, m, Math.min(42, h * .78), pasa ? BLANCO : GRIS, { max: 60, it: true });
                    logo(f.nombre, 190, y + h / 2, h - 6);
                    t(limpio(f.nombre).toUpperCase(), 232, m, Math.min(38, h * .74), BLANCO, { max: 450, lado: 'left' });
                    t(f.booyahs, xB, m, Math.min(36, h * .7), f.booyahs ? BLANCO : '#77716f'); t(f.kills, xK, m, Math.min(36, h * .7));
                    t(f.puntos, xP, m, Math.min(48, h * .88), ORO, { max: 100, it: true });
                });
                if (conMvp) tiraMvp(x.mvp, 1140, 'GENERAL');
                pie();
            },
            tablah() {                                    // 1920×1080: dos columnas, hasta 28 equipos
                const AW = lienzo.width, M2 = 60, cw = (AW - M2 * 2 - 40) / 2, mitad = Math.ceil(x.filas.length / 2);
                fondo();
                if (sello) dibujar(sello, 150, 100, 150, 140);
                t(x.titulo.toUpperCase(), AW / 2, 40, 28, GRIS, { max: 900, esp: 6 });
                titular('TABLA GENERAL', AW / 2, 112, 108, 'oro', { max: 900 });
                t(x.corte ? `CLASIFICAN LOS PRIMEROS ${x.corte}` : 'ASÍ VA LA TABLA', AW / 2, 178, 26, BLANCO, { max: 900, esp: 7 });
                if (x.mvp) {
                    t('MVP GENERAL', AW - M2, 60, 24, ORO, { lado: 'right', esp: 5 });
                    t(x.mvp.jugador, AW - M2, 104, 52, BLANCO, { lado: 'right', max: 420, it: true });
                    t(`${limpio(x.mvp.equipo).toUpperCase()} · ${x.mvp.kills} KILLS`, AW - M2, 148, 24, GRIS, { lado: 'right', max: 420, esp: 2 });
                }
                const y0 = 214, paso = Math.min(74, Math.floor((1000 - y0 - 46) / Math.max(mitad, 1))), h = paso - 5;
                [x.filas.slice(0, mitad), x.filas.slice(mitad)].forEach((col, n) => {
                    const px = M2 + n * (cw + 40), xB = px + cw - 270, xK = px + cw - 170, xP = px + cw - 60;
                    if (!col.length) return;
                    caja(px, y0, cw, 40, ACENTO, 6);
                    [['#', px + 40], ['EQUIPO', px + 152, 'left'], ['BOOYAH', xB], ['KILLS', xK], ['PUNTOS', xP]].forEach(([s, cx, lado]) => t(s, cx, y0 + 21, 21, SOBRE, { max: 100, lado: lado || 'center', esp: 1 }));
                    col.forEach((f, i) => {
                        const y = y0 + 46 + i * paso, m = y + h / 2 + 1, pasa = !!f.pasa;
                        caja(px, y, cw, h, FILA, 6); caja(px, y, 78, h, pasa ? '#2d2a2b' : '#1d1a1b', 6); caja(px, y, 6, h, pasa ? ORO : '#5a5254', 3);
                        t(n * mitad + i + 1, px + 42, m, Math.min(38, h * .78), pasa ? BLANCO : GRIS, { max: 56, it: true });
                        logo(f.nombre, px + 112, y + h / 2, h - 6);
                        t(limpio(f.nombre).toUpperCase(), px + 152, m, Math.min(34, h * .72), BLANCO, { max: xB - px - 220, lado: 'left' });
                        t(f.booyahs, xB, m, Math.min(32, h * .68), f.booyahs ? BLANCO : '#77716f'); t(f.kills, xK, m, Math.min(32, h * .68));
                        t(f.puntos, xP, m, Math.min(42, h * .85), ORO, { max: 100, it: true });
                    });
                });
                c.fillStyle = LINEA; c.fillRect(M2, 1012, AW - M2 * 2, 2);
                t(P.NOMBRE, M2, 1046, 34, BLANCO, { lado: 'left', esp: 4 }); t('@pumas_e7_gaming', AW - M2, 1046, 28, GRIS, { lado: 'right' });
                t('IMPULSADO POR PROYECTN', AW / 2, 1046, 20, GRIS, { esp: 5 });
            },
            formato() {                       // todos los horarios del día: cruces, repechaje y gran final
                const Z = [['COL', 'America/Bogota'], ['MX', 'America/Mexico_City'], ['ARG', 'America/Argentina/Buenos_Aires']];
                const hora = (iso, z) => iso ? new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : '—';
                const dia = x.horas.find(h => h.fecha)?.fecha;
                cabecera('EL FORMATO', `${x.ngrupos} GRUPOS · ${x.cuantos} EQUIPOS`);
                if (dia) pastilla(new Intl.DateTimeFormat('es', { timeZone: Z[0][1], weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(dia)).toUpperCase(), W / 2, 334, 32);
                const xC = 598, xM = 778, xA = 924, y0 = 386;
                barra(y0, [['ENFRENTAMIENTO', M + 30, 'left'], ['COLOMBIA', xC], ['MÉXICO', xM], ['ARGENTINA', xA]]);
                const paso = Math.min(94, Math.floor((x.reglas ? 694 : 760) / x.horas.length)), h = paso - 9;
                x.horas.forEach((f, i) => {
                    const y = y0 + 54 + i * paso, m = y + h / 2 + 2, fin = f.clase === 'fin', rep = f.clase === 'rep';
                    const tinta = fin ? TINTA : BLANCO;
                    if (fin) conSombra(() => caja(M, y, ANCHO, h, metal(y, y + h), 10), 34, `rgba(${P.RGB},.55)`, 0);
                    else { panel(M, y, ANCHO, h, { color: rep ? ORO : LINEA, r: 10 }); caja(M, y, 8, h, rep ? ORO : ACENTO, 3); }
                    t(f.nombre, M + 30, m, fin || rep ? 50 : 56, fin ? TINTA : rep ? ORO : BLANCO, { max: 320, lado: 'left', it: true });
                    t(hora(f.fecha, Z[0][1]), xC, m, 46, fin ? TINTA : ORO, { max: 178, it: true });
                    t(hora(f.fecha, Z[1][1]), xM, m, 30, tinta, { max: 140 });
                    t(hora(f.fecha, Z[2][1]), xA, m, 30, tinta, { max: 140 });
                });
                if (x.reglas) {
                    const r = x.reglas, y = 1172;
                    t(`TOP ${r.directos} DIRECTO A LA FINAL`, W / 2, y, 34, ORO, { esp: 4, it: true });
                    t(`DEL ${r.directos + 1} AL ${r.directos + r.juegan} JUEGAN REPECHAJE Y PASAN ${r.pasan}`, W / 2, y + 44, 28, BLANCO, { esp: 3 });
                }
                pie();
            },
            tablaFinal() {
                cabecera('TABLA DE LA FINAL');
                const xB = 700, xK = 822, xP = 944, [l, ...resto] = x.filas, deOro = x.oro != null && String(l.id) === String(x.oro);
                barra(296, [['#', 112], ['EQUIPO', 216, 'left'], ['BOOYAH', xB], ['KILLS', xK], ['PUNTOS', xP]]);
                const oro = c.createLinearGradient(M, 350, W - M, 468); oro.addColorStop(0, '#FFDF78'); oro.addColorStop(.5, ORO); oro.addColorStop(1, '#D99A12');
                conSombra(() => caja(M, 352, ANCHO, 118, oro, 10), 34, `rgba(${RGB},.55)`, 0);
                t('1', 112, 412, 70, TINTA, { it: true }); caja(154, 365, 92, 92, '#0b0a0a', 12); logo(l.nombre, 200, 411, 78);
                t(limpio(l.nombre).toUpperCase(), 266, deOro ? 392 : 412, 54, TINTA, { max: 370, lado: 'left', it: true });
                if (deOro) { caja(266, 425, 226, 34, TINTA, 5); t('BOOYAH DE ORO', 379, 443, 25, ORO, { max: 208, esp: 2 }); }
                [[l.booyahs, xB], [l.kills, xK], [l.puntos, xP]].forEach(([v, px]) => t(v, px, 412, 54, TINTA));
                const paso = Math.min(66, Math.floor(756 / Math.max(resto.length, 1))), h = paso - 6;
                resto.forEach((f, i) => {
                    const puesto = i + 2, y = 482 + i * paso, m = y + h / 2 + 1, medalla = puesto === 2 ? '#D5DAE1' : puesto === 3 ? '#D58A4B' : null;
                    caja(M, y, ANCHO, h, FILA, 6);
                    if (medalla) { c.save(); c.globalAlpha = .14; caja(M, y, ANCHO, h, medalla, 6); c.restore(); caja(M, y, 80, h, medalla, 6); }
                    t(puesto, 112, m, Math.min(34, h * .8), medalla ? '#0b0a0a' : GRIS, { it: true });
                    logo(f.nombre, 184, y + h / 2, h - 8);
                    t(limpio(f.nombre).toUpperCase(), 220, m, Math.min(32, h * .75), medalla || BLANCO, { max: 410, lado: 'left' });
                    t(f.booyahs, xB, m, Math.min(32, h * .75), f.booyahs ? BLANCO : '#77716f'); t(f.kills, xK, m, Math.min(32, h * .75)); t(f.puntos, xP, m, Math.min(36, h * .85), medalla || BLANCO);
                });
                pie();
            },
            letales() {
                cabecera('TOP 15 LETALES', 'LA FINAL');
                const l = x.filas, w = 296, sep = (ANCHO - w * 3) / 2, base = 668;
                [[0, 1, '#D5DAE1', 320], [1, 0, ORO, 304], [2, 2, '#D58A4B', 320]].forEach(([col, i, color, y]) => {
                    const j = l[i]; if (!j) return;
                    const px = M + col * (w + sep), cx = px + w / 2, h = base - y, primero = !i;
                    const g = c.createLinearGradient(0, y, 0, base); g.addColorStop(0, primero ? '#3a2b08' : '#242022'); g.addColorStop(1, '#100d0e');
                    conSombra(() => caja(px, y, w, h, g, 12), primero ? 30 : 16, primero ? `rgba(${RGB},.4)` : 'rgba(0,0,0,.6)', 0);
                    caja(px, y, w, 7, color, 3);
                    t(i + 1, px + 34, y + 48, 58, color, { it: true });
                    const lado = primero ? 110 : 94; logo(j.nombre, cx, y + 22 + lado / 2, lado);
                    const yn = y + lado + 52;
                    t(j.jugador, cx, yn, primero ? 40 : 36, BLANCO, { max: w - 28 });
                    t(limpio(j.nombre).toUpperCase(), cx, yn + 36, 22, GRIS, { max: w - 28, esp: 2 });
                    t(j.kills, cx, yn + 92, primero ? 80 : 68, color, { it: true });
                    t(`KILLS · ${num(j.dano)} DAÑO`, cx, base - 24, 22, GRIS, { max: w - 20 });
                });
                const cw = (ANCHO - 20) / 2;
                l.slice(3, 15).forEach((j, n) => {
                    const px = M + Math.floor(n / 6) * (cw + 20), y = 690 + (n % 6) * 91, h = 83, m = y + h / 2;
                    panel(px, y, cw, h, { r: 8 }); caja(px, y + 18, 5, h - 36, ACENTO, 2);
                    t(n + 4, px + 32, m + 1, 34, GRIS, { max: 38, it: true });
                    logo(j.nombre, px + 84, m, 54);
                    t(j.jugador, px + 122, m - 15, 30, BLANCO, { max: 232, lado: 'left' });
                    t(limpio(j.nombre).toUpperCase(), px + 122, m + 20, 22, GRIS, { max: 232, lado: 'left' });
                    t(j.kills, px + cw - 16, m - 13, 42, ORO, { lado: 'right', it: true });
                    t(num(j.dano), px + cw - 16, m + 23, 22, GRIS, { lado: 'right' });
                });
                pie();
            },
            // campeón del Booyah de Oro y primero de la general comparten cartel
            oro() { this.campeon(true); },
            campeon(deOro) {
                const e = x.e, jug = (x.jugadores || []).slice(0, 4), hay = e.puntos != null;
                cabecera('CAMPEÓN');
                rayos(W / 2, 505, 470); luzRadial(W / 2, 505, 300);
                if (copa) {                                   // el equipo y la copa, lado a lado
                    logo(e.nombre, W / 2 - 220, 490, 310, 46);
                    conSombra(() => dibujar(copa, W / 2 + 240, 475, 420, 410), 60, `rgba(${RGB2},.6)`, 0);
                } else logo(e.nombre, W / 2, 490, 330, 46);
                titular(limpio(e.nombre).toUpperCase(), W / 2, 724, 108);
                pastilla(deOro ? 'BOOYAH DE ORO' : 'PRIMERO DE LA GENERAL', W / 2, 818);
                const y = jug.length ? 872 : 940;
                if (hay) {
                    panel(M, y, ANCHO, 108, { color: `rgba(${RGB},.45)` });
                    [[e.puntos, 'PUNTOS'], [e.kills, 'KILLS'], [e.booyahs, 'BOOYAH']].forEach(([v, n], i) => {
                        const px = M + 156 + i * 312;
                        titular(v, px, y + 40, 60); t(n, px, y + 84, 24, GRIS, { esp: 6 });
                        if (i) { c.fillStyle = LINEA; c.fillRect(M + i * 312, y + 20, 2, 68); }
                    });
                }
                const w = 222, x0 = (W - (jug.length * w + (jug.length - 1) * 16)) / 2;
                jug.forEach((j, i) => {
                    const px = x0 + i * (w + 16), cx = px + w / 2;
                    panel(px, 1002, w, 214, { franja: ACENTO });
                    t(j.jugador, cx, 1042, 32, BLANCO, { max: w - 30 });
                    titular(j.kills, cx, 1104, 68); t('KILLS', cx, 1147, 24, GRIS, { esp: 4 });
                    t(`${num(j.dano)} DAÑO`, cx, 1184, 26, BLANCO, { max: w - 30 });
                });
                pie();
            },
            podio() {
                cabecera('PODIO', x.oro != null ? 'LA FINAL' : 'TABLA GENERAL');
                rayos(W / 2, 565, 430, .14);
                const base = 1190;
                [{ i: 1, px: M, top: 860, lado: 218, m: 'plata' }, { i: 0, px: M + 320, top: 778, lado: 266, m: 'oro' }, { i: 2, px: M + 640, top: 920, lado: 196, m: 'bronce' }].forEach(k => {
                    const e = x.top[k.i], w = 296, cx = k.px + w / 2, ly = k.top - 82 - k.lado / 2, alto = !k.i;
                    luzRadial(cx, ly, k.lado * .8, HALO[k.m], .26);
                    logo(e.nombre, cx, ly, k.lado, 34);
                    conSombra(() => t(limpio(e.nombre).toUpperCase(), cx, k.top - 40, 46, BLANCO, { max: w - 8, it: true }));
                    panel(k.px, k.top, w, base - k.top, { color: METALES[k.m][1], r: 10 });
                    c.fillStyle = metal(k.top, k.top + 14, k.m); c.fillRect(k.px, k.top, w, 12);
                    titular(`${k.i + 1}.º`, cx, k.top + (alto ? 100 : 72), alto ? 138 : 98, k.m);
                    const y = base - (alto ? 116 : 88);
                    t(`${e.puntos} PTS`, cx, y, alto ? 54 : 46); t(`${e.kills} KILLS`, cx, y + 52, 32, GRIS, { esp: 3 });
                });
                if (x.oro != null && String(x.top[0].id) === String(x.oro)) pastilla('BOOYAH DE ORO', W / 2, 340, 28);
                pie();
            },
            mvp() {
                const j = x.j;
                cabecera('MVP', limpio(x.nombre.replace(/^MVP /i, '')).toUpperCase());
                rayos(W / 2, 520, 430, .18); luzRadial(W / 2, 520, 300, RGB2, .5);
                if (foto?.limpia && j.propia) {                                   // foto subida: llena un marco
                    const w = 470, h = 440, px = (W - w) / 2, py = 306, i = foto.img, k = Math.max(w / i.width, h / i.height);
                    conSombra(() => caja(px, py, w, h, NEGRO, 24), 40);
                    c.save(); c.beginPath(); c.roundRect(px, py, w, h, 24); c.clip();
                    c.drawImage(i, px + (w - i.width * k) / 2, py + (h - i.height * k) / 2, i.width * k, i.height * k); c.restore();
                    borde(px, py, w, h, ORO, 6, 24); logo(j.equipo, px + w, py + h - 60, 150, 30);
                } else if (foto?.limpia) {                                        // personaje de su habilidad activa
                    const h = 452, w = h * foto.img.width / foto.img.height;
                    conSombra(() => c.drawImage(foto.img, (W - w) / 2, 300, w, h), 40);
                    logo(j.equipo, W / 2 + 290, 640, 170, 30);
                } else { hexagono(W / 2, 530, 222, ORO, 8); logo(j.equipo, W / 2, 530, 300, 30); }
                pastilla('EL MÁS LETAL', W / 2, 778, 30);
                panel(M, 826, ANCHO, 176, { color: `rgba(${RGB},.5)` });
                conSombra(() => t(j.jugador, W / 2, 896, 104, BLANCO, { max: ANCHO - 60, it: true }));
                t(limpio(j.equipo).toUpperCase(), W / 2, 968, 34, ORO, { esp: 6 });
                [[j.kills, 'KILLS'], [num(j.dano), 'DAÑO'], [j.salas, 'SALAS']].forEach(([v, n], i) => {
                    const w = (ANCHO - 32) / 3, px = M + i * (w + 16);
                    panel(px, 1022, w, 190, { franja: ACENTO });
                    titular(v, px + w / 2, 1100, 100, 'oro', { max: w - 30 }); t(n, px + w / 2, 1176, 26, GRIS, { esp: 8 });
                });
                pie();
            },
            escuadra() {
                const jug = x.jugadores.slice(0, 4), total = k => jug.reduce((s, j) => s + (j[k] || 0), 0), max = Math.max(1, ...jug.map(j => j.kills));
                cabecera('ESCUADRA', x.nombre.replace(/^Escuadra /i, '').toUpperCase());
                rayos(260, 515, 300, .18); luzRadial(260, 515, 240, RGB2, .5);
                logo(x.equipo, 260, 490, 260, 40);
                conSombra(() => t(limpio(x.equipo).toUpperCase(), 260, 660, 56, BLANCO, { max: 380, it: true }));
                titular(total('kills'), 746, 450, 220);
                t('KILLS DE LA ESCUADRA', 746, 578, 32, BLANCO, { max: 500, esp: 3 });
                t(`${num(total('dano'))} DE DAÑO`, 746, 626, 30, GRIS, { esp: 3 });
                if (x.dato) t(x.dato, 746, 672, 26, ORO, { max: 500, esp: 2 });
                jug.forEach((j, i) => {
                    const y = 720 + i * 126, h = 110;
                    panel(M, y, ANCHO, h, { color: i ? LINEA : `rgba(${RGB},.6)` });
                    poli([[M + 20, y + 20], [M + 90, y + 20], [M + 78, y + h - 20], [M + 8, y + h - 20]], i ? ACENTO : metal(y + 20, y + h - 20));
                    t(i + 1, M + 49, y + h / 2 + 2, 50, i ? SOBRE : '#1c1203', { it: true });
                    t(j.jugador, M + 116, y + 38, 44, BLANCO, { max: 420, lado: 'left' });
                    t(`${num(j.dano)} DAÑO`, M + 116, y + 80, 25, GRIS, { lado: 'left', esp: 2 });
                    c.fillStyle = LINEA; c.fillRect(M + 560, y + h / 2 - 6, 210, 12);
                    c.fillStyle = metal(y + h / 2 - 6, y + h / 2 + 6); c.fillRect(M + 560, y + h / 2 - 6, 210 * j.kills / max, 12);
                    titular(j.kills, M + 850, y + 44, 66); t('KILLS', M + 850, y + 87, 24, GRIS, { esp: 4 });
                });
                pie();
            },
            clasificados() {
                cabecera('CLASIFICADOS', `${x.filas.length} DE ${x.total} EQUIPOS VAN A LA FINAL`);
                const cw = (ANCHO - 32) / 3;
                x.filas.slice(0, 3).forEach((f, i) => {
                    const px = M + i * (cw + 16), m = ['oro', 'plata', 'bronce'][i];
                    panel(px, 310, cw, 280, { color: METALES[m][1] });
                    c.fillStyle = metal(310, 322, m); c.fillRect(px, 310, cw, 10);
                    luzRadial(px + cw / 2, 432, 100, HALO[m], .28);
                    titular(i + 1, px + 34, 362, 60, m);
                    logo(f.nombre, px + cw / 2, 430, 170, 22);
                    t(limpio(f.nombre).toUpperCase(), px + cw / 2, 532, 36, BLANCO, { max: cw - 22, it: true });
                    t(f.puntos + ' PTS', px + cw / 2, 568, 28, METALES[m][1]);
                });
                const resto = x.filas.slice(3), filas = Math.max(1, Math.ceil(resto.length / 3)), alto = Math.min(150, Math.floor(640 / filas));
                resto.forEach((f, i) => {
                    const px = M + (i % 3) * (cw + 16), y = 604 + Math.floor(i / 3) * alto, h = alto - 12, lado = Math.min(84, h - 22);
                    panel(px, y, cw, h, { r: 10 }); caja(px, y + 16, 5, h - 32, ORO, 2);
                    logo(f.nombre, px + 18 + lado / 2, y + h / 2, lado);
                    const ix = px + lado + 30;
                    t(limpio(f.nombre).toUpperCase(), ix, y + h / 2 - 14, 30, BLANCO, { max: cw - lado - 42, lado: 'left' });
                    t(`#${i + 4}  ·  ${f.puntos} PTS`, ix, y + h / 2 + 20, 22, ORO, { max: cw - lado - 42, lado: 'left' });
                });
                pie();
            },
            mdfinal() {
                cabecera(...(x.cabeza || ['BOOYAH DE ORO', 'MATCH DAY FINAL']));
                cartelFecha(x.fecha, 310);
                const cw = (ANCHO - 32) / 3, filas = Math.max(1, Math.ceil(x.equipos.length / 3)), alto = Math.min(150, Math.floor(652 / filas)), h = alto - 10;
                x.equipos.forEach((e, i) => {
                    const px = M + (i % 3) * (cw + 16), y = 510 + Math.floor(i / 3) * alto, lado = Math.min(84, h - 36);
                    panel(px, y, cw, h, { franja: ACENTO, r: 10 });
                    logo(e.nombre, px + cw / 2, y + 12 + lado / 2, lado);
                    caja(px + 10, y + 16, 38, 34, ORO, 5); t(e.letra || '?', px + 29, y + 34, 28, TINTA, { max: 32 });
                    t(limpio(e.nombre).toUpperCase(), px + cw / 2, y + h - 18, 28, BLANCO, { max: cw - 20 });
                });
                pastilla(x.chapa || (x.meta ? `META ${x.meta} PUNTOS + BOOYAH` : 'EL BOOYAH DE ORO DECIDE'), W / 2, 1200, 28);
                pie();
            }
        };
        (piezas[x.tipo] || piezas.escuadra).call(piezas);
    }

    function descargar(lienzo, nombre) {
        lienzo.toBlob(b => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(b); a.download = 'formato-especial-' + window.FormatoTablas.norm(nombre) + '.png';
            a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        }, 'image/png');
    }
    window.FormatoEdits = { lista, pintar, descargar };
})();
