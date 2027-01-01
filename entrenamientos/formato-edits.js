/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Edits de resultados del Formato Especial (1080×1350), con el mismo estilo del video del sorteo. */
(function () {
    'use strict';
    const W = 1080, H = 1350;

    function lista(E, bloques, grupos, fin) {
        const T = window.FormatoTablas, filas = bloques.flatMap(b => b.filas);
        const general = filas.length ? T.tabla(E.equipos, filas, E.datos.alias).filas : [];
        const grupoDe = new Map();
        T.GRUPOS.forEach(g => grupos[g].forEach(e => e && grupoDe.set(String(e.id), g)));
        const todos = new Map();
        bloques.forEach(b => b.jugadores.forEach(j => {
            const k = T.norm(j.jugador) + '|' + T.norm(j.equipo), r = todos.get(k) || { jugador: j.jugador, equipo: j.equipo, kills: 0, dano: 0, salas: 0 };
            r.kills += j.kills; r.dano += j.dano; r.salas += j.salas; todos.set(k, r);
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
        return [podioFinal, topLetales, ...destacadas, diaFinal, { nombre: 'Clasificados', tipo: 'clasificados', listo: clasificados.length > 0, filas: clasificados, total: general.length, fin }, ...perfiles, ...antes, ...deFinal,
            { nombre: 'Campeón', tipo: 'campeon', listo: completo && general.length > 0, e: general[0] },
            { nombre: 'Podio', tipo: 'podio', listo: general.length > 2, top: general.slice(0, 3) },
            ...(general.length > 18 ? [{ nombre: `Tabla general 1 a 14`, tipo: 'tabla', listo: true, filas: general.slice(0, 14) }, { nombre: `Tabla general 15 a ${general.length}`, tipo: 'tabla', listo: true, filas: general.slice(14), desde: 14 }]
                : [{ nombre: 'Tabla general', tipo: 'tabla', listo: general.length > 0, filas: general }]),
            ...T.GRUPOS.map(resultadoDeGrupo),
            mvp('MVP general', top[0]),
            ...bloques.map(b => mvp('MVP ' + b.nombre, b.jugadores[0])),
            ...bloques.map(b => {
                const n = b.escuadra && (b.escuadra.nombre || b.escuadra.equipo);
                return { nombre: 'Escuadra ' + b.nombre, tipo: 'escuadra', listo: !!n, equipo: n, jugadores: b.jugadores.filter(j => T.norm(j.equipo) === T.norm(n)).slice(0, 4) };
            })
        ].map(x => ({ ...x, titulo: E.cupo.titulo }));
    }

    async function pintar(lienzo, x, logos) {
        const S = window.FormatoEstilo, c = lienzo.getContext('2d');
        const letra = (tam, peso) => `italic ${peso || 800} ${tam}px ${S.FUENTE}`;
        await document.fonts?.load(letra(40)).catch(() => { });
        const imgs = new Map();
        const usa = [...(x.equipos || []).map(e => e.nombre), ...(x.lados || []).flatMap(l => l.equipos.map(e => e.nombre)), x.e?.nombre, x.fin?.campeon?.nombre, x.equipo, x.j?.equipo, ...(x.top || []).map(e => e.nombre), ...(x.filas || []).map(e => e.nombre)].filter(Boolean);
        await Promise.all(usa.map(async n => imgs.set(n, await S.cargarImagen(logos.get(n)))));
        const logo = (n, cx, cy, w, h) => {
            const i = imgs.get(n);
            if (i && i.limpia) { const k = Math.min(w / i.img.width, h / i.img.height); c.drawImage(i.img, cx - i.img.width * k / 2, cy - i.img.height * k / 2, i.img.width * k, i.img.height * k); return; }
            c.save(); c.strokeStyle = S.ORO; c.lineWidth = 3;
            const r = Math.min(w, h) / 2;
            S.poli(c, [[cx - r, cy - r], [cx + r, cy - r], [cx + r, cy + r * .4], [cx, cy + r], [cx - r, cy + r * .4]]); c.stroke();
            c.fillStyle = S.ORO; c.font = letra(r); c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText(String(n).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase(), cx, cy); c.restore();
        };
        const texto = (t, px, py, tam, color, ancho, lado) => {
            c.textAlign = lado || 'center'; c.textBaseline = 'middle'; c.fillStyle = color || '#F2F2F2';
            const s = S.ajustar(c, String(t).replace(/\s+/g, ' '), ancho || W - 80, tam, Math.min(24, tam)); c.fillText(s, px, py);
        };
        const placa = (px, py, w, h, color) => { c.fillStyle = color; S.poli(c, [[px + h * .3, py], [px + w, py], [px + w - h * .3, py + h], [px, py + h]]); c.fill(); };
        const num = v => Math.round(v || 0).toLocaleString('es');

        if (x.tipo === 'clasificados') return cartel();
        if (x.tipo === 'mdfinal') return diaDeFinal();
        if (x.tipo === 'resgrupo') return resultadoGrupo();
        S.fondo(c, 2400);
        if (x.tipo === 'perfil') {                                    // WhatsApp la recorta en círculo: todo va al centro
            c.strokeStyle = S.ORO; c.lineWidth = 18; c.beginPath(); c.arc(W / 2, W / 2, 506, 0, Math.PI * 2); c.stroke();
            c.lineWidth = 3; c.beginPath(); c.arc(W / 2, W / 2, 478, 0, Math.PI * 2); c.stroke();
            const sello = await S.cargarImagen('../imagenes/crazy-pumas.png');
            if (sello) { const k = Math.min(230 / sello.img.width, 190 / sello.img.height); c.drawImage(sello.img, W / 2 - sello.img.width * k / 2, 185 - sello.img.height * k / 2, sello.img.width * k, sello.img.height * k); }
            texto('GRUPO', W / 2, 340, 110, '#FFFFFF', 560);
            c.save(); c.shadowColor = S.ORO; c.shadowBlur = 60; texto(x.grupo, W / 2, 605, 500, S.ORO, 640); c.restore();
            placa(200, 815, W - 400, 80, S.ORO); texto('FORMATO ESPECIAL', W / 2, 857, 52, '#07100b', W - 470);
            texto('CRAZY PUMAS', W / 2, 938, 40, S.ORO, 420); texto('@pumas_e7_gaming', W / 2, 978, 28, '#F2F2F2', 360); texto('IMPULSADO POR PROYECTN', W / 2, 1010, 20, '#c9c4b8', 300);
            return;
        }
        texto(x.titulo.toUpperCase(), W / 2, 66, 46, S.ORO, W - 260);
        texto(x.nombre.toUpperCase(), W / 2, 168, 130, '#F2F2F2', W - 100);

        const horasDe = iso => [['COL', 'America/Bogota'], ['MEX', 'America/Mexico_City'], ['ARG', 'America/Argentina/Buenos_Aires']]
            .map(([p, z]) => p + ' ' + new Intl.DateTimeFormat('es', { timeZone: z, hour: 'numeric', minute: '2-digit' }).format(new Date(iso))).join('   ·   ').toUpperCase();
        const fila = (e, px, y, w, h, tam) => {
            c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(px, y, w, h); c.fillStyle = S.ORO; c.fillRect(px, y, 8, h);
            logo(e.nombre, px + 20 + h * .65, y + h / 2, h * 1.15, h - 12);
            texto(e.nombre.toUpperCase(), px + 34 + h * 1.3, y + h / 2, tam, '#F2F2F2', w - h * 1.3 - 46, 'left');
        };

        if (x.tipo === 'matchday') {
            const d = x.fecha && new Date(x.fecha);
            placa(60, 248, W - 120, 92, S.ORO);
            texto(d ? new Intl.DateTimeFormat('es', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).format(d).toUpperCase() : 'FECHA POR CONFIRMAR', W / 2, 296, 58, '#141414', W - 200);
            if (d) texto(horasDe(x.fecha), W / 2, 376, 44);
            x.lados.forEach((l, i) => {
                const px = 30 + i * 520;
                texto('GRUPO ' + l.g, px + 250, 448, 66, S.ORO, 480);
                l.equipos.slice(0, 7).forEach((e, n) => fila(e, px, 492 + n * 108, 500, 98, 48));
            });
        } else if (x.tipo === 'grupo') {
            x.equipos.slice(0, 7).forEach((e, n) => fila(e, 60, 262 + n * 140, W - 120, 126, 72));
        } else if (x.tipo === 'final') {                              // anuncio de la final
            const d = x.fin?.fecha ? new Date(x.fin.fecha) : null, f = o => new Intl.DateTimeFormat('es', o).format(d);
            c.save(); c.shadowColor = S.ORO; c.shadowBlur = 60; texto('BOOYAH', W / 2, 500, 280); texto('DE ORO', W / 2, 740, 280, S.ORO); c.restore();
            placa(60, 900, W - 120, 140, S.ORO);
            texto(d ? f({ timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase() : 'FECHA POR CONFIRMAR', W / 2, 972, 80, '#141414', W - 220);
            if (d) texto([['COL', 'America/Bogota'], ['MEX', 'America/Mexico_City'], ['ARG', 'America/Argentina/Buenos_Aires']]
                .map(([p, z]) => p + ' ' + f({ timeZone: z, hour: 'numeric', minute: '2-digit' })).join('   ·   ').toUpperCase(), W / 2, 1110, 52);
            texto(x.fin?.meta ? `META ${x.fin.meta} PUNTOS · DESPUÉS GANA EL BOOYAH` : 'EL BOOYAH DE ORO DECIDE AL CAMPEÓN', W / 2, 1200, 46, '#c9c4b8');
        } else if (x.tipo === 'oro') {
            c.save(); c.shadowColor = S.ORO; c.shadowBlur = 70; logo(x.e.nombre, W / 2, 520, 600, 460); c.restore();
            texto('CAMPEÓN', W / 2, 830, 90, S.ORO);
            placa(60, 900, W - 120, 170, S.ORO); texto(x.e.nombre.toUpperCase(), W / 2, 989, 130, '#141414', W - 220);
            if (x.e.salas) [['PUNTOS', x.e.puntos], ['KILLS', x.e.kills], ['BOOYAH', x.e.booyahs]].forEach(([t, v], i) => { texto(v, 220 + i * 320, 1145, 100, S.ORO, 280); texto(t, 220 + i * 320, 1212, 34, '#c9c4b8'); });
        } else if (x.tipo === 'tabla') {
            const n = x.filas.length, alto = Math.min(116, Math.floor(975 / Math.max(n, 1))), aire = Math.max(10, Math.round(alto * .18));
            texto('EQUIPO', 215, 262, 28, '#959595', 300, 'left'); texto('BOOYAH', 725, 262, 28, '#959595'); texto('KILLS', 855, 262, 28, '#959595'); texto('PTS', 978, 262, 28, '#959595');
            x.filas.forEach((f, i) => {
                const y = 288 + i * alto, h = alto - aire;
                const deOro = x.oro != null && String(f.id) === String(x.oro), tinta = deOro ? '#141414' : '#F2F2F2';
                c.fillStyle = deOro ? S.ORO : i === 0 ? 'rgba(220,204,156,.28)' : 'rgba(255,255,255,.055)'; c.fillRect(30, y, W - 60, h);
                c.fillStyle = S.ORO; c.fillRect(30, y, 68, h);
                texto(i + 1 + (x.desde || 0), 64, y + h / 2, Math.min(40, h * .7), '#141414');
                logo(f.nombre, 156, y + h / 2, 72, h - 8);
                const rotulo = deOro && h >= 50;
                texto(f.nombre.toUpperCase(), 215, y + h * (rotulo ? .34 : .5), Math.min(40, h * (rotulo ? .56 : .66)), tinta, 440, 'left');
                if (rotulo) texto('BOOYAH DE ORO', 215, y + h * .77, Math.min(24, h * .36), tinta, 440, 'left');
                texto(f.booyahs, 725, y + h / 2, Math.min(36, h * .62), tinta); texto(f.kills, 855, y + h / 2, Math.min(36, h * .62), tinta);
                texto(f.puntos, 978, y + h / 2, Math.min(46, h * .76), deOro ? tinta : S.ORO);
            });
        } else if (x.tipo === 'letales') {
            const gris = '#959595', n = x.filas.length, alto = Math.min(86, Math.floor(975 / Math.max(n, 1)));
            texto('JUGADOR', 215, 262, 28, gris, 300, 'left'); texto('KILLS', 830, 262, 28, gris); texto('DAÑO', 968, 262, 28, gris);
            x.filas.forEach((f, i) => {
                const y = 288 + i * alto, h = alto - 10;
                c.fillStyle = 'rgba(255,255,255,.055)'; c.fillRect(30, y, W - 60, h);
                c.fillStyle = S.ORO; c.fillRect(30, y, 68, h);
                texto(i + 1, 64, y + h / 2, Math.min(40, h * .7), '#141414');
                logo(f.nombre, 156, y + h / 2, 68, h - 8);
                texto(f.jugador, 215, y + h * .36, Math.min(38, h * .55), '#F2F2F2', 540, 'left');
                texto(f.nombre.toUpperCase(), 215, y + h * .76, 24, gris, 540, 'left');
                texto(f.kills, 830, y + h / 2, Math.min(52, h * .8), S.ORO);
                texto(num(f.dano), 968, y + h / 2, 32, '#F2F2F2', 140);
            });
        } else if (x.tipo === 'campeon') {
            logo(x.e.nombre, W / 2, 560, 620, 500);
            placa(60, 860, W - 120, 160, S.ORO); texto(x.e.nombre.toUpperCase(), W / 2, 944, 120, '#141414', W - 220);
            [['PUNTOS', x.e.puntos], ['KILLS', x.e.kills], ['BOOYAH', x.e.booyahs]].forEach(([t, v], i) => { texto(v, 220 + i * 320, 1120, 130, S.ORO, 280); texto(t, 220 + i * 320, 1200, 36, '#c9c4b8'); });
        } else if (x.tipo === 'podio') {
            [[1, 175, 640, 320], [0, 540, 520, 440], [2, 905, 720, 240]].forEach(([k, cx, base, alto]) => {
                const e = x.top[k];
                logo(e.nombre, cx, base - 130, 270, 220);
                c.fillStyle = k === 0 ? S.ORO : '#2a2823'; c.fillRect(cx - 170, base, 340, alto + 180);
                texto(k + 1, cx, base + 90, 140, k === 0 ? '#141414' : S.ORO);
                texto(e.nombre.toUpperCase(), cx, base + 200, 46, k === 0 ? '#141414' : '#F2F2F2', 320);
                texto(e.puntos + ' PTS', cx, base + 260, 44, k === 0 ? '#141414' : S.ORO, 320);
                if (x.oro != null && String(e.id) === String(x.oro)) texto('BOOYAH DE ORO', cx, base + 312, 36, '#141414', 320);
            });
        } else if (x.tipo === 'mvp') {
            logo(x.j.equipo, W / 2, 520, 460, 400);
            placa(60, 770, W - 120, 160, S.ORO); texto(x.j.jugador, W / 2, 852, 120, '#141414', W - 220);
            texto(x.j.equipo.toUpperCase(), W / 2, 990, 56, '#c9c4b8');
            [['KILLS', x.j.kills], ['DAÑO', num(x.j.dano)], ['SALAS', x.j.salas]].forEach(([t, v], i) => { texto(v, 220 + i * 320, 1120, 120, S.ORO, 290); texto(t, 220 + i * 320, 1200, 36, '#c9c4b8'); });
        } else {
            logo(x.equipo, W / 2, 440, 380, 320);
            texto(x.equipo.toUpperCase(), W / 2, 660, 100, S.ORO, W - 100);
            if (x.dato) texto(x.dato, W / 2, 722, 34, '#c9c4b8', W - 100);
            x.jugadores.forEach((j, i) => {
                const y = 748 + i * 130;
                placa(50, y, W - 100, 112, 'rgba(255,255,255,.08)'); c.fillStyle = S.ORO; c.fillRect(50, y + 108, W - 140, 4);
                texto(j.jugador, 110, y + 56, 60, '#F2F2F2', 500, 'left');
                texto(j.kills + ' KILLS', 718, y + 56, 52, S.ORO, 200); texto(num(j.dano) + ' DAÑO', 940, y + 56, 40, '#c9c4b8', 180);
            });
        }
        texto('CRAZY PUMAS  ·  @pumas_e7_gaming', W / 2, H - 56, 36, S.ORO);
        texto('IMPULSADO POR PROYECTN', W / 2, H - 22, 22, '#c9c4b8');

        /* Resultados de un grupo: líder destacado, tabla con puesto en la general y MVP */
        async function resultadoGrupo() {
            const ROJO = '#E1101A', ORO = '#F2BE2E', BLANCO = '#F7F5F2', GRIS = '#A9A6A3', NEGRO = '#060505', TINTA = '#140d02', M = 72, ancho = W - M * 2;
            const sello = await S.cargarImagen('../imagenes/crazy-pumas.png');
            const t = (s, px, py, tam, color, max, o = {}) => {
                c.save(); c.textAlign = o.lado || 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.letterSpacing = (o.espacio || 0) + 'px';
                const f = n => `${o.italica ? 'italic 800' : '700'} ${n}px ${S.FUENTE}`, v = String(s).replace(/[\u3164\uFFA0\u2800]/g, ' ').replace(/\s+/g, ' ').trim();
                c.font = f(tam); const m = c.measureText(v).width; if (m > max) c.font = f(Math.floor(tam * max / m));
                c.fillText(v, px, py); c.restore();
            };
            const izq = { lado: 'left' }, cur = { italica: true };
            const caja = (px, py, w, h, color, r = 8) => { c.beginPath(); c.roundRect(px, py, w, h, r); c.fillStyle = color; c.fill(); };
            const imagen = (i, cx, cy, lado, alfa) => {
                if (!i) return;
                const k = Math.min(lado / i.img.width, lado / i.img.height);
                c.save(); c.globalAlpha = alfa ?? 1; c.drawImage(i.img, cx - i.img.width * k / 2, cy - i.img.height * k / 2, i.img.width * k, i.img.height * k); c.restore();
            };

            // fondo: negro con resplandor rojo, sello de agua y zarpazos
            c.fillStyle = NEGRO; c.fillRect(0, 0, W, H);
            const luz = c.createRadialGradient(W / 2, 420, 40, W / 2, 420, 900); luz.addColorStop(0, '#34080b'); luz.addColorStop(1, NEGRO); c.fillStyle = luz; c.fillRect(0, 0, W, H);
            imagen(sello, W / 2, 760, 940, .035);
            const zarpazos = () => [[0, 300], [56, 352], [112, 396]].forEach(([dx, y]) => { c.fillStyle = ROJO; S.poli(c, [[-40 + dx, y], [190 + dx, y - 620], [-6 + dx, y - 20]]); c.fill(); });
            c.save(); c.globalAlpha = .9; zarpazos(); c.translate(W, H); c.rotate(Math.PI); zarpazos(); c.restore();

            imagen(sello, W / 2, 66, 96);
            t(x.titulo.toUpperCase(), W / 2, 128, 26, GRIS, 700, { espacio: 6 });
            t('GRUPO ' + x.grupo, W / 2, 202, 128, ORO, ancho, cur);
            t('RESULTADOS' + (x.salas ? ` · ${x.salas} SALAS` : ''), W / 2, 276, 28, BLANCO, ancho, { espacio: 8 });

            // líder del grupo
            const l = x.filas[0], deg = c.createLinearGradient(M, 304, W - M, 500);
            deg.addColorStop(0, '#5a0b10'); deg.addColorStop(1, '#150d0d');
            c.save(); c.shadowColor = 'rgba(242,190,46,.45)'; c.shadowBlur = 30; caja(M, 304, ancho, 300, deg, 14); c.restore();
            c.strokeStyle = ORO; c.lineWidth = 3; c.beginPath(); c.roundRect(M, 304, ancho, 300, 14); c.stroke();
            c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; c.lineTo(M + 112 + Math.cos(a) * 92, 418 + Math.sin(a) * 92); } c.closePath();
            c.fillStyle = '#0b0a0a'; c.fill(); c.lineWidth = 5; c.stroke();
            logo(l.nombre, M + 112, 418, 128, 128);
            t('LÍDER DEL GRUPO', M + 226, 340, 24, ORO, 400, { lado: 'left', espacio: 5 });
            t(l.nombre.toUpperCase(), M + 226, 388, 66, BLANCO, ancho - 250, { lado: 'left', italica: true });
            [['PUNTOS', l.puntos], ['KILLS', l.kills], ['BOOYAH', l.booyahs]].forEach(([n, v], i) => {
                const px = M + 226 + i * 232; caja(px, 428, 216, 82, 'rgba(0,0,0,.45)');
                t(v, px + 74, 470, 58, i ? BLANCO : ORO, 120, cur); t(n, px + 162, 470, 22, GRIS, 92, { espacio: 2 });
            });
            if (!x.jugadores.length) t('SIN ESTADÍSTICAS DE JUGADORES', W / 2, 559, 26, GRIS, ancho - 40, { espacio: 4 });
            x.jugadores.forEach((j, i) => {
                const w = (ancho - 60) / 4, px = M + 18 + i * (w + 8);
                caja(px, 530, w, 56, 'rgba(255,255,255,.07)', 6);
                t(j.jugador, px + 14, 559, 27, BLANCO, w - 88, izq); t(j.kills + ' K', px + w - 14, 559, 27, ORO, 60, { lado: 'right' });
            });

            // tabla del resto del grupo
            const xB = 622, xK = 724, xP = 832, xG = 956;
            caja(M, 620, ancho, 44, ROJO, 6);
            [['#', 112], ['EQUIPO', 228, 'left'], ['BOOYAH', xB], ['KILLS', xK], ['PUNTOS', xP], ['GENERAL', xG]]
                .forEach(([n, px, lado]) => t(n, px, 643, 22, BLANCO, 96, { lado, espacio: 1 }));
            x.filas.slice(1, 7).forEach((f, i) => {
                const y = 672 + i * 76, h = 70, m = y + h / 2;
                caja(M, y, ancho, h, 'rgba(22,19,20,.95)', 6);
                caja(M, y, 80, h, i < 2 ? '#2d2a2b' : '#1d1a1b', 6);
                caja(M, y, 6, h, f.pasa ? ORO : '#5a5254', 3);
                t(i + 2, 112, m + 1, 42, i < 2 ? BLANCO : GRIS, 60, cur);
                logo(f.nombre, 190, m, 60, 60);
                t(f.nombre.toUpperCase(), 232, m + 1, 38, BLANCO, 350, izq);
                t(f.booyahs, xB, m + 1, 36, f.booyahs ? BLANCO : '#77716f', 90);
                t(f.kills, xK, m + 1, 36, BLANCO, 90);
                t(f.puntos, xP, m + 1, 46, ORO, 100, cur);
                caja(xG - 40, m - 21, 80, 42, f.pasa ? 'rgba(242,190,46,.16)' : 'rgba(255,255,255,.05)', 21);
                t('#' + f.puesto, xG, m + 1, 28, f.pasa ? ORO : GRIS, 70);
            });

            if (x.mvp) {
                caja(M, 1140, ancho, 92, '#170b0c', 10); caja(M, 1140, 190, 92, ORO, 10);
                t('MVP', M + 95, 1175, 50, TINTA, 170, cur); t('DEL GRUPO', M + 95, 1213, 20, TINTA, 170, { espacio: 3 });
                logo(x.mvp.equipo, 316, 1186, 70, 66);
                t(x.mvp.jugador, 364, 1171, 42, BLANCO, 360, { lado: 'left', italica: true });
                t(x.mvp.equipo.toUpperCase(), 364, 1209, 22, GRIS, 360, { lado: 'left', espacio: 2 });
                t(x.mvp.kills, 815, 1177, 56, ORO, 100, cur); t('KILLS', 815, 1215, 18, GRIS, 100, { espacio: 3 });
                t(num(x.mvp.dano), 936, 1177, 44, BLANCO, 130); t('DAÑO', 936, 1215, 18, GRIS, 100, { espacio: 3 });
            }

            const som = c.createLinearGradient(0, H - 130, 0, H - 84); som.addColorStop(0, 'rgba(6,5,5,0)'); som.addColorStop(1, NEGRO); c.fillStyle = som; c.fillRect(0, H - 130, W, 130);
            c.fillStyle = '#2b2527'; c.fillRect(M, H - 92, ancho, 2);
            t('CRAZY PUMAS', M, H - 50, 36, BLANCO, 420, { lado: 'left', espacio: 4 }); t('@pumas_e7_gaming', W - M, H - 50, 28, GRIS, 420, { lado: 'right' });
            t('IMPULSADO POR PROYECTN', W / 2, H - 17, 20, GRIS, 500, { espacio: 5 });
        }

        /* Cartel de clasificados: papel y tinta, sin brillos ni degradados; los logos son el color */
        async function cartel() {
            const PAPEL = '#EDE8DC', TINTA = '#10150F', VERDE = '#8A6516', M = 56;
            c.fillStyle = PAPEL; c.fillRect(0, 0, W, H);
            const t = (s, px, py, tam, color, ancho, lado) => texto(s, px, py, tam, color || TINTA, ancho, lado || 'left');
            const marca = (f, px, py, lado) => {                       // logo recortado en cuadro, como una estampa
                const i = imgs.get(f.nombre);
                c.save(); c.beginPath(); c.rect(px, py, lado, lado); c.clip(); c.fillStyle = TINTA; c.fillRect(px, py, lado, lado);
                if (i && i.limpia) { const k = Math.min(lado / i.img.width, lado / i.img.height); c.drawImage(i.img, px + (lado - i.img.width * k) / 2, py + (lado - i.img.height * k) / 2, i.img.width * k, i.img.height * k); }
                else t(String(f.nombre).slice(0, 2).toUpperCase(), px + lado / 2, py + lado / 2, lado * .5, PAPEL, lado - 16, 'center');
                c.restore();
            };
            const sello = await S.cargarImagen('../imagenes/crazy-pumas.png');
            if (sello) { const k = Math.min(170 / sello.img.width, 170 / sello.img.height); c.fillStyle = TINTA; c.fillRect(W - M - 190, 48, 190, 190); c.drawImage(sello.img, W - M - 95 - sello.img.width * k / 2, 143 - sello.img.height * k / 2, sello.img.width * k, sello.img.height * k); }
            t(x.titulo.toUpperCase(), M, 72, 34, VERDE, 760);
            t('CLASIFICADOS', M, 186, 168, TINTA, 750);
            t(`${x.filas.length} de ${x.total} equipos`.toUpperCase(), W - M, 290, 40, TINTA, 300, 'right');
            c.fillStyle = TINTA; c.fillRect(M, 326, W - M * 2, 8);

            // los tres primeros, grandes
            const hueco = 20, ancho3 = (W - M * 2 - hueco * 2) / 3;
            x.filas.slice(0, 3).forEach((f, i) => {
                const px = M + i * (ancho3 + hueco);
                marca(f, px, 356, ancho3);
                c.fillStyle = i === 0 ? VERDE : TINTA; c.fillRect(px, 356, 76, 76);
                t(i + 1, px + 38, 396, 60, PAPEL, 60, 'center');
                t(f.nombre.toUpperCase(), px, 356 + ancho3 + 34, 42, TINTA, ancho3);
                t(f.puntos + ' PTS', px, 356 + ancho3 + 74, 30, VERDE, ancho3);
            });

            // el resto en lista a tres columnas
            const resto = x.filas.slice(3), filas = Math.max(1, Math.ceil(resto.length / 3));
            const y0 = 356 + ancho3 + 108, alto = Math.min(128, (1236 - y0) / filas);
            resto.forEach((f, i) => {
                const px = M + (i % 3) * (ancho3 + hueco), y = y0 + Math.floor(i / 3) * alto, lado = alto - 34;
                c.fillStyle = TINTA; c.fillRect(px, y, ancho3, 2);
                marca(f, px, y + 16, lado);
                t(`${String(i + 4).padStart(2, '0')}  ·  ${f.puntos} PTS`, px + lado + 14, y + 30, 24, VERDE, ancho3 - lado - 16);
                const nombre = f.nombre.toUpperCase(), cabe = ancho3 - lado - 16, medio = y + 16 + lado * .64;
                c.font = letra(32);
                const partes = c.measureText(nombre).width > cabe ? nombre.split(' ') : [nombre], mitad = Math.ceil(partes.length / 2);
                if (partes.length > 1) [partes.slice(0, mitad), partes.slice(mitad)].forEach((l, n) => t(l.join(' '), px + lado + 14, medio - 10 + n * 28, 28, TINTA, cabe));
                else t(nombre, px + lado + 14, medio, 34, TINTA, cabe);
            });

            c.fillStyle = TINTA; c.fillRect(0, H - 96, W, 96);
            t('CRAZY PUMAS', M, H - 62, 40, PAPEL, 420); t('@pumas_e7_gaming', M, H - 26, 30, PAPEL, 420);
            t('NOS VEMOS EN LA FINAL', W - M, H - 62, 36, PAPEL, 520, 'right'); t('IMPULSADO POR PROYECTN', W - M, H - 26, 24, PAPEL, 520, 'right');
        }

        /* Match day de la final: el mismo cartel en negativo, con el oro del Booyah */
        async function diaDeFinal() {
            const FONDO = '#10150F', PAPEL = '#EDE8DC', ORO = '#E0AE3A', M = 56;
            c.fillStyle = FONDO; c.fillRect(0, 0, W, H);
            const t = (s, px, py, tam, color, ancho, lado) => texto(s, px, py, tam, color || PAPEL, ancho, lado || 'left');
            const sello = await S.cargarImagen('../imagenes/crazy-pumas.png');
            if (sello) { const k = Math.min(150 / sello.img.width, 150 / sello.img.height); c.drawImage(sello.img, W - M - 75 - sello.img.width * k / 2, 165 - sello.img.height * k / 2, sello.img.width * k, sello.img.height * k); }
            t('MATCH DAY FINAL', M, 74, 38, ORO, 760);
            t('BOOYAH', M, 172, 170, PAPEL, 780); t('DE ORO', M, 322, 170, ORO, 780);

            const d = x.fecha && new Date(x.fecha), f = o => new Intl.DateTimeFormat('es', o).format(d);
            c.fillStyle = ORO; c.fillRect(0, 420, W, 128);
            t(d ? f({ timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase() : 'FECHA POR CONFIRMAR', M, 460, 46, FONDO, W - M * 2);
            t(d ? [['COL', 'America/Bogota'], ['MEX', 'America/Mexico_City'], ['ARG', 'America/Argentina/Buenos_Aires']]
                .map(([p, z]) => p + ' ' + f({ timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false })).join('    ') : 'Horario por confirmar', M, 514, 40, FONDO, W - M * 2);

            const hueco = 20, ancho = (W - M * 2 - hueco * 2) / 3, filas = Math.max(1, Math.ceil(x.equipos.length / 3));
            const y0 = 580, alto = Math.min(130, (1232 - y0) / filas), lado = alto - 30;
            x.equipos.forEach((e, i) => {
                const px = M + (i % 3) * (ancho + hueco), y = y0 + Math.floor(i / 3) * alto, izq = px + lado + 14, cabe = ancho - lado - 14;
                c.fillStyle = 'rgba(237,232,220,.18)'; c.fillRect(px, y, ancho, 2);
                c.fillStyle = PAPEL; c.fillRect(px, y + 14, lado, lado);
                c.fillStyle = FONDO; c.fillRect(px + 3, y + 17, lado - 6, lado - 6);
                logo(e.nombre, px + lado / 2, y + 14 + lado / 2, lado - 6, lado - 6);
                c.fillStyle = ORO; c.fillRect(izq, y + 14, 40, 36);
                t(e.letra || '?', izq + 20, y + 33, 30, FONDO, 36, 'center');
                const nombre = e.nombre.toUpperCase(), medio = y + 14 + lado * .76;
                c.font = letra(30);
                const partes = c.measureText(nombre).width > cabe ? nombre.split(' ') : [nombre], mitad = Math.ceil(partes.length / 2);
                if (partes.length > 1) [partes.slice(0, mitad), partes.slice(mitad)].forEach((l, n) => t(l.join(' '), izq, medio - 14 + n * 24, 24, PAPEL, cabe));
                else t(nombre, izq, medio, 30, PAPEL, cabe);
            });

            c.fillStyle = PAPEL; c.fillRect(0, H - 96, W, 96);
            t('CRAZY PUMAS', M, H - 62, 40, FONDO, 420); t('@pumas_e7_gaming', M, H - 26, 30, FONDO, 420); t('IMPULSADO POR PROYECTN', W - M, H - 26, 24, FONDO, 520, 'right');
            t(x.meta ? `META ${x.meta} PUNTOS + BOOYAH` : 'EL BOOYAH DE ORO DECIDE', W - M, H - 62, 34, FONDO, 520, 'right');
        }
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
