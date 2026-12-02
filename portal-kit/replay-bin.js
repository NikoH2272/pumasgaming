/* =====================================================================
   PUMAS GAMING · Lector del replay .bin (ReplayInfo_<partida>_<fecha>.bin)
   El .bin es la grabación de red de la sala: paquetes
     [u8 0][f32 tiempo][u8 canal][u16 tipo][u16 largo][datos (varints)]
   De ahí salen, por PlayerID (el mismo del .json):
     101 → ficha del jugador (account_id, PlayerID, nick)
     106 → cada impacto: atacante, víctima, daño, daño extra, arma×2, parte del cuerpo (1 cabeza · 2 torso · 3 piernas)
     139 → derribo (víctima, atacante) · 221 → pared gloo colocada · 393 → reanimación (quien levanta, a quien)
     250 → habilidad activa: [PlayerID, habilidad, estado (2 lista · 1 la usa · 4 recarga)…]
           la ficha 101 lleva las 4 habilidades equipadas ([8, h1, h2, h3, h4], terminan en 06)
     117 → zona segura: fase, círculo actual (zz x·1000, zz z·1000, radio), círculo siguiente, estado
     121 → [PlayerID, …] estado de un jugador en juego: si llega después de su baja, volvió a la partida
           (en 19 salas terminadas: equipos eliminados 100 % y ninguno de más, contra el evento 1 del .json)
           (1 anunciada · 2 cerrando · 6/7 la última, que se mueve) y duración (zz fin − zz inicio) / 500
   Comprobado contra los .csv de resultados completos (6 salas, 241 jugadores):
     paredes gloo, veces revivido, veces derribado, impactos a las piernas: exactos; headshots 240/241;
     daño por arma 1181/1202 (el total puede variar unos puntos del oficial);
     habilidades equipadas y habilidad activa 241/241; veces que usó la activa 237/241;
     granadas lanzadas (160): 601 granada, 608 Flash Freeze y 624 (tipo 2 del CSV) 241/241;
     daño con granada y Flash Freeze 241/241; kills con granada (arma del último impacto) 240/241.
   Uso: PumasBin.leer(arrayBuffer) → { jugadores: Map(PlayerID → stats), cuentas: Map(account_id → PlayerID) }
   ===================================================================== */
(function (raiz) {
    const T_JUGADOR = 101, T_IMPACTO = 106, T_KILL = 107, T_ZONA = 117, T_DERRIBO = 139, T_GLOO = 221, T_EQUIPOS = 306, T_REANIMA = 393, T_HABILIDAD = 250,
        T_LANZA = 160, T_VIVO = 121, T_TROZO = 99;
    const QUIERO = new Set([T_JUGADOR, T_IMPACTO, T_KILL, T_ZONA, T_DERRIBO, T_GLOO, T_EQUIPOS, T_REANIMA, T_HABILIDAD, T_LANZA, T_VIVO]);
    const zz = n => n % 2 ? -(n + 1) / 2 : n / 2;

    // Mensajes 117 → { inicial: {x, z, r}, fases: [{ fase, anuncia, inicio, fin, x, z, r, movil }] } (coordenadas del mundo, metros)
    function zonasDe(msgs) {
        const fases = [];
        msgs.forEach(m => {
            if (![1, 6].includes(m.estado) || !m.sig.r) return;
            const c = msgs.find(x => [2, 7].includes(x.estado) && x.t > m.t && x.fase === m.fase);
            fases.push({ fase: fases.length + 1, anuncia: Math.round(m.t), inicio: Math.round(c ? c.t : m.t + m.dur), fin: Math.round(c ? c.t + c.dur : m.t + m.dur),
                x: m.sig.x, z: m.sig.z, r: m.sig.r, movil: m.estado === 6 });
        });
        const ini = msgs.find(m => m.act.r);
        return fases.length ? { inicial: ini ? ini.act : null, fases } : null;
    }

    // Varints de hasta 53 bits sin operaciones de bits (los account_id pasan de 32 bits)
    function varints(u8, ini, fin, max) {
        const out = [];
        let p = ini;
        while (p < fin && out.length < max) {
            let n = 0, mul = 1, c;
            do { c = u8[p++]; n += (c & 0x7f) * mul; mul *= 128; } while (c >= 0x80 && p < fin);
            out.push(n);
        }
        return out;
    }
    const texto = (u8, ini, fin) => { try { return new TextDecoder('utf-8').decode(u8.subarray(ini, fin)); } catch (e) { return ''; } };
    const escuadra = pid => Math.floor(pid / 16777216);

    function nuevo(pid) {
        return { pid, account_id: '', nick: '', equipo: '', tag: '', kills: 0, dano: 0, danoJug: 0, impactos: 0, hs: 0, torso: 0, piernas: 0,
            gloo: 0, reanimo: 0, revivido: 0, derribos: 0, derribado: 0, armas: {}, danoPorArma: {},
            activa: 0, usos: 0, usosPor: {}, habilidades: [],
            lanzadas: {},    // objeto lanzado → veces (601 granada · 608 Flash Freeze · 624 granada tipo 2…)
            killsArma: {},   // arma del último impacto a la víctima antes de su baja → kills
            asistencias: 0 }; // estimadas (ver T_KILL)
    }

    function leer(buffer) {
        const u8 = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
        const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
        const jug = new Map(), cuentas = new Map(), nombres = new Map(), clanes = [], fichas = [];
        const J = pid => { let j = jug.get(pid); if (!j) { j = nuevo(pid); jug.set(pid, j); } return j; };
        const impactos = [], zonaMsgs = [], ultimoGolpe = new Map();   // 'atacante|víctima' → arma
        const sucesos = [];   // bajas y derribos en orden: { t, tipo, victima, autor, arma } (Salas en vivo)
        const suceso = (tipo, v) => {
            if (tipo === 'baja') caidos.set(v[0], ultimo); else caidos.delete(v[0]);   // si lo derriban es que volvió
            sucesos.push({ t: ultimo, tipo, victima: v[0], autor: v[1], arma: v[1] !== v[0] ? ultimoGolpe.get(v[1] + '|' + v[0]) : undefined });
        };
        const golpesA = new Map();   // víctima → [[tiempo, atacante]] con daño, hasta su baja (para las asistencias)
        const caidos = new Map();   // PlayerID → segundo de su baja, mientras no vuelva a la partida
        let p = 0, paquetes = 0, ultimo = 0;
        // Ficha del jugador: account_id, 0, PlayerID, largo del nick ×2, nick (utf-8)
        const ficha = (b, ini, fin) => {
            const v = varints(b, ini, fin, 3);
            let q = ini, k = 0;
            while (k < 3 && q < fin) { if (b[q++] < 0x80) k++; }
            const l = Math.floor((varints(b, q, fin, 1)[0] || 0) / 2);
            while (q < fin && b[q] >= 0x80) q++;
            q++;
            if (v.length !== 3 || v[2] < 16777216) return;
            cuentas.set(String(v[0]), v[2]);
            nombres.set(v[2], texto(b, q, Math.min(fin, q + l)));
            const j = J(v[2]); j.account_id = String(v[0]); j.nick = nombres.get(v[2]);
            fichas.push([v[2], b.subarray(ini, fin)]);
        };
        // Un mensaje de más de ~1200 bytes llega partido en paquetes 99:
        // [n, tipo, partes, parte, ?, bytes, bytes×2, datos]. Sin unirlos faltaban los jugadores con ficha larga.
        const partidos = new Map();   // 'n|tipo' → partes recibidas
        const unirTrozo = (ini, fin) => {
            const v = varints(u8, ini, fin, 7);
            if (v.length < 7 || v[6] !== v[5] * 2 || v[5] > fin - ini) return;
            const [n, tipo, total, parte] = v;
            if (tipo !== T_JUGADOR) return;
            const clave = n + '|' + tipo, l = partidos.get(clave) || [];
            l[parte] = u8.subarray(fin - v[5], fin); partidos.set(clave, l);
            if (l.filter(Boolean).length < total) return;
            partidos.delete(clave);
            const entero = new Uint8Array(l.reduce((a, x) => a + x.length, 0));
            l.reduce((a, x) => { entero.set(x, a); return a + x.length; }, 0);
            ficha(entero, 0, entero.length);
        };
        while (p + 10 <= u8.length) {
            const tipo = dv.getUint16(p + 6, true), largo = dv.getUint16(p + 8, true);
            const ini = p + 10, fin = ini + largo;
            if (fin > u8.length) break;
            paquetes++; ultimo = dv.getFloat32(p + 1, true);
            if (tipo === T_TROZO) unirTrozo(ini, fin);
            else if (QUIERO.has(tipo) && largo) {
                if (tipo === T_JUGADOR) {
                    ficha(u8, ini, fin);
                } else if (tipo === T_EQUIPOS && !clanes.length) {
                    // Equipos de la sala: n×2, y por equipo [orden, puntos, ?, nombre, tag, id del clan]
                    let q = ini;
                    const uno = () => { const r = varints(u8, q, fin, 1); while (q < fin && u8[q] >= 0x80) q++; q++; return r[0] || 0; };
                    const cad = () => { const l = Math.floor(uno() / 2), t = texto(u8, q, Math.min(fin, q + l)); q += l; return t; };
                    const n = Math.floor(uno() / 2);
                    for (let i = 0; i < n && q < fin; i++) {
                        uno(); uno(); uno();
                        const nombre = cad(), tag = cad(), id = uno();
                        if (nombre.trim()) clanes.push({ nombre: nombre.trim(), tag: tag.trim(), id });   // el id no es único
                    }
                } else if (tipo === T_ZONA) {
                    const f = varints(u8, ini, fin, 10), t = dv.getFloat32(p + 1, true);
                    if (f.length >= 10 && t >= 1) zonaMsgs.push({ t, fase: f[0], estado: f[7], dur: (zz(f[9]) - zz(f[8])) / 500,
                        act: { x: zz(f[1]) / 1000, z: zz(f[2]) / 1000, r: f[3] }, sig: { x: zz(f[4]) / 1000, z: zz(f[5]) / 1000, r: f[6] } });
                } else if (tipo === T_IMPACTO) {
                    const v = varints(u8, ini, fin, 8);
                    impactos.push(v);
                    if (v.length >= 5) {
                        ultimoGolpe.set(v[0] + '|' + v[1], Math.floor(v[4] / 2));
                        if (v[0] !== v[1] && v[0] >= 16777216 && v[2] + v[3] > 0) {
                            const l = golpesA.get(v[1]) || []; l.push([ultimo, v[0]]); golpesA.set(v[1], l);
                        }
                    }
                } else if (tipo === T_KILL) {
                    // eliminación: víctima, quien la hizo (las kills del .bin cuadran con el .csv en 227/241 jugadores).
                    // El arma de la baja es la del último impacto de quien la hizo a esa víctima.
                    const v = varints(u8, ini, fin, 2);
                    if (v.length === 2 && v[1] !== v[0] && v[1] >= 16777216) {
                        const j = J(v[1]), arma = ultimoGolpe.get(v[1] + '|' + v[0]);
                        j.kills++;
                        if (arma !== undefined) j.killsArma[arma] = (j.killsArma[arma] || 0) + 1;
                        // Asistencias ESTIMADAS: compañeros de quien la eliminó que le hicieron daño en los 20 s previos.
                        // El .bin no trae las asistencias oficiales: así coincide en 181/241 jugadores (cuando falla, cuenta de menos).
                        new Set((golpesA.get(v[0]) || []).filter(([t, a]) => ultimo - t <= 20 && a !== v[1] && escuadra(a) === escuadra(v[1])).map(g => g[1]))
                            .forEach(a => { J(a).asistencias++; });
                    }
                    if (v.length === 2) { suceso('baja', v); golpesA.delete(v[0]); }
                } else if (tipo === T_VIVO) {
                    const pid = varints(u8, ini, fin, 1)[0];
                    if (ultimo - caidos.get(pid) > 0.5) caidos.delete(pid);
                } else if (tipo === T_LANZA) {
                    // Objeto lanzado: [n, objeto, nº de lanzamiento, …, PlayerID (10º)]. Las esquirlas de la
                    // misma granada repiten el paquete con nº de lanzamiento 0: solo cuenta el que lo trae.
                    const v = varints(u8, ini, fin, 10);
                    if (v.length === 10 && v[2] > 0 && v[9] >= 16777216) { const l = J(v[9]).lanzadas; l[v[1]] = (l[v[1]] || 0) + 1; }
                } else if (tipo === T_DERRIBO) {
                    const v = varints(u8, ini, fin, 2);
                    if (v.length === 2) { J(v[0]).derribado++; if (v[1] !== v[0]) J(v[1]).derribos++; suceso('derribo', v); }
                } else if (tipo === T_GLOO) {
                    const v = varints(u8, ini, fin, 16);
                    if (v.length === 16 && v[15] >= 16777216) J(v[15]).gloo++;
                } else if (tipo === T_HABILIDAD) {
                    // [PlayerID, habilidad, estado]: estado 1 = la activó
                    const v = varints(u8, ini, fin, 3);
                    if (v.length === 3 && v[0] >= 16777216 && v[1] % 100 === 6) {
                        const j = J(v[0]);
                        if (!j.activa) j.activa = v[1];
                        if (v[2] === 1) { j.usos++; j.usosPor[v[1]] = (j.usosPor[v[1]] || 0) + 1; }
                    }
                } else if (tipo === T_REANIMA) {
                    const v = varints(u8, ini, fin, 2);
                    if (v.length === 2) { J(v[0]).reanimo++; J(v[1]).revivido++; }
                }
            }
            p = fin;
        }
        // Impactos: [atacante, víctima, daño, daño extra, arma×2, ?, ?, parte del cuerpo]
        // atacante = víctima es daño de zona/caída (no cuenta). La víctima puede ser una pared gloo (cuenta como en el .csv oficial).
        const jugadores = new Set([...jug.keys()]);
        impactos.forEach(v => {
            if (v.length < 5) return;
            const [a, vi, d, ex, w] = v, parte = v.length > 7 ? v[7] : 0;
            if (a === vi || a < 16777216) return;
            const j = J(a), dano = d + ex;
            j.dano += dano;
            if (jugadores.has(vi) && escuadra(vi) !== escuadra(a)) j.danoJug += dano;
            if (parte !== 0) j.impactos++;
            if (parte === 1) j.hs++; else if (parte === 2) j.torso++; else if (parte === 3) j.piernas++;
            const arma = Math.floor(w / 2);
            j.armas[arma] = (j.armas[arma] || 0) + dano;
            // Conservar TODOS los IDs: el CSV puede enseñar nombres de granadas nuevos.
            // Un evento de daño no equivale a una granada lanzada (explosión/daño continuo).
            const desglose = j.danoPorArma[arma] || { dano: 0, danoJug: 0, eventos: 0 };
            desglose.dano += dano; desglose.eventos++;
            if (jugadores.has(vi) && escuadra(vi) !== escuadra(a)) desglose.danoJug += dano;
            j.danoPorArma[arma] = desglose;
        });
        // Escuadra → equipo: se puntúa cada clan de la sala (306) contra cada escuadra: su id como campo de
        // las fichas y su tag al inicio de los nicks. Cada clan va a una sola escuadra, la de más puntos.
        // En 59 salas: 752 de 825 escuadras bien nombradas y 16 mal (antes 689 y 74).
        const plano = t => String(t || '').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const escuadras = new Map();
        fichas.forEach(([pid, datos]) => {
            const l = escuadras.get(escuadra(pid)) || [];
            l.push({ pid, campos: new Set(varints(datos, 0, datos.length, 2000)) }); escuadras.set(escuadra(pid), l);
        });
        const pares = [];
        escuadras.forEach((l, q) => clanes.forEach((c, i) => {
            let puntos = 0;
            l.forEach(x => {
                if (c.id && x.campos.has(c.id)) puntos += 2;
                const tag = plano(c.tag);
                if (tag.length >= 2 && plano(jug.get(x.pid).nick).startsWith(tag)) puntos += 3;
            });
            if (puntos >= 2) pares.push([puntos, q, i]);
        }));
        const equipos = new Map(), usados = new Set();
        const asignar = (q, i) => {
            const c = clanes[i];
            equipos.set(q, c.nombre); usados.add(i);
            escuadras.get(q).forEach(x => { const j = jug.get(x.pid); j.equipo = c.nombre; j.tag = c.tag; });
        };
        pares.sort((a, b) => b[0] - a[0]).forEach(([, q, i]) => { if (!equipos.has(q) && !usados.has(i)) asignar(q, i); });
        // Si solo queda una escuadra y un clan sin pareja, van juntos
        const sueltas = [...escuadras.keys()].filter(q => !equipos.has(q)), libres = clanes.map((c, i) => i).filter(i => !usados.has(i));
        if (sueltas.length === 1 && libres.length === 1) asignar(sueltas[0], libres[0]);
        // Habilidades equipadas: en la ficha va [8 (=4×2), h1, h2, h3, h4]; todas terminan en 06 (7406 Oscar, 506…)
        fichas.forEach(([pid, datos]) => {
            const j = jug.get(pid);
            if (j.habilidades.length) return;
            const v = varints(datos, 0, datos.length, 600);
            for (let i = 0; i + 4 < v.length; i++) {
                const h = v.slice(i + 1, i + 5);
                if (v[i] === 8 && h.every(x => x > 100 && x < 20000 && x % 100 === 6)) { j.habilidades = h; break; }
            }
        });
        // La activa que más usó (si cambió de personaje en la partida)
        jug.forEach(j => { const top = Object.entries(j.usosPor).sort((a, b) => b[1] - a[1])[0]; if (top) j.activa = +top[0]; });
        return { jugadores: jug, cuentas, equipos, sucesos, caidos, paquetes, duracion: Math.round(ultimo), zonas: zonasDe(zonaMsgs) };
    }

    const api = { leer };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else raiz.PumasBin = api;
})(typeof window !== 'undefined' ? window : globalThis);
