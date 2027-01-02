/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Cálculo puro del bloque especial A×B×C: reparto de grupos y tablas. Sin red ni DOM. */
(function (raiz) {
    'use strict';
    /* Los dos formatos del bloque. usar() deja GRUPOS y CRUCES listos para el que toque (se cambian en el sitio). */
    const FORMATOS = {
        abc: { k: 'abc', nombre: 'A × B × C', cupos: 21, grupos: 'ABC', cruces: ['AB', 'BC', 'CA'] },
        abcd: { k: 'abcd', nombre: 'A × B × C × D', cupos: 28, grupos: 'ABCD', cruces: ['AB', 'CD', 'AC', 'BD', 'AD', 'BC'],
            salas: 3, repechaje: { directos: 10, juegan: 12, pasan: 5, salas: 4 },
            horas: { AB: '11:35', CD: '12:55', AC: '14:15', BD: '15:35', AD: '16:55', BC: '18:15', repechaje: '20:00', final: '22:00' } }
    };
    const GRUPOS = [], CRUCES = [];
    let actual = null;
    function usar(k) {
        actual = FORMATOS[k] || FORMATOS.abc;
        GRUPOS.splice(0, GRUPOS.length, ...actual.grupos);
        CRUCES.splice(0, CRUCES.length, ...actual.cruces.map(c => ({ k: c, nombre: c[0] + ' vs ' + c[1], grupos: [c[0], c[1]] })));
        return actual;
    }
    usar('abc');
    const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

    /* equipos: [{id, nombre}] en orden de inscripción. guardados: {A:[id], B:[id], C:[id]} del sorteo (o nada).
       Quien sale deja su casilla libre y la ocupa el siguiente que se inscriba. */
    function repartir(equipos, guardados, total) {
        const porGrupo = Math.ceil((total || actual.cupos) / GRUPOS.length);
        const porId = new Map(equipos.map(e => [String(e.id), e])), puestos = new Set(), out = {};
        GRUPOS.forEach(g => {
            out[g] = Array.from({ length: porGrupo }, (_, i) => {
                const id = String(((guardados || {})[g] || [])[i] ?? ''), e = porId.get(id);
                if (e && !puestos.has(id)) { puestos.add(id); return e; }
                return null;
            });
        });
        const resto = equipos.filter(e => !puestos.has(String(e.id)));
        GRUPOS.forEach(g => { out[g] = out[g].map(e => e || resto.shift() || null); });
        return out;
    }

    /* Sorteo: orden al azar y reparto por turnos A, B, C */
    function sortear(equipos, azar, elegidos) {
        const l = equipos.slice();
        for (let i = l.length - 1; i > 0; i--) { const j = azar(i + 1); [l[i], l[j]] = [l[j], l[i]]; }
        const grupos = Object.fromEntries(GRUPOS.map(g => [g, []]));
        // primero los que ya marcaron su grupo; el resto llena siempre el grupo con menos equipos
        const fijo = e => grupos[(elegidos || {})[e.id]];
        l.filter(fijo).forEach(e => fijo(e).push(e.id));
        l.filter(e => !fijo(e)).forEach(e => GRUPOS.map(g => grupos[g]).reduce((a, b) => b.length < a.length ? b : a).push(e.id));
        return { grupos, orden: l.map(e => e.id) };
    }

    /* Una letra por equipo sin repetirlas entre los que juegan juntos. Cada uno solo puede usar las suyas
       ('*' = todas). prefiere: {id: letra} para que repita la misma letra en sus otras partidas.
       Devuelve {id: letra}; quien no alcanza letra (las suyas ya están tomadas) no aparece. */
    function letras(equipos, prefiere) {
        const opciones = e => {
            const l = e.letras === '*' ? [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'] : [...String(e.letras || '')];
            const p = prefiere?.[e.id];
            return p && l.includes(p) ? [p, ...l.filter(x => x !== p)] : l;
        };
        const duenos = new Map();
        const ubicar = (e, vistas) => opciones(e).some(l => {
            if (vistas.has(l)) return false;
            vistas.add(l);
            if (duenos.has(l) && !ubicar(duenos.get(l), vistas)) return false;
            duenos.set(l, e); return true;
        });
        equipos.slice().sort((a, b) => opciones(a).length - opciones(b).length).forEach(e => ubicar(e, new Set()));
        return Object.fromEntries([...duenos].map(([l, e]) => [e.id, l]));
    }

    /* A qué inscrito corresponde un nombre del resultado: escrito igual, vinculado a mano (alias) o parecido
       sin ambigüedad. Si dos inscritos se parecen («A-B» y «AB») no se adivina: queda suelto. */
    function resolver(equipos, alias) {
        const exacto = s => String(s || '').trim().toLowerCase();
        const porExacto = new Map(equipos.map(e => [exacto(e.nombre), e]));
        const porId = new Map(equipos.map(e => [String(e.id), e])), parecido = new Map();
        equipos.forEach(e => { const k = norm(e.nombre); parecido.set(k, parecido.has(k) ? null : e); });
        return nombre => porExacto.get(exacto(nombre)) || porId.get(String((alias || {})[norm(nombre)] ?? '')) || parecido.get(norm(nombre)) || null;
    }

    /* Una sola fila por llave (la primera): una sala cargada dos veces no suma doble */
    function sinRepetir(filas, llave) {
        const vistas = new Map();
        (filas || []).forEach(f => { const k = llave(f); if (!vistas.has(k)) vistas.set(k, f); });
        return [...vistas.values()];
    }

    /* filas: salas_resultados. alias: {nombreEnResultados normalizado: idInscripción}
       Devuelve la tabla de los inscritos y los nombres que no coinciden con ninguno. */
    function tabla(equipos, filas, alias) {
        const de = resolver(equipos, alias);
        const acc = new Map(equipos.map(e => [String(e.id), { id: e.id, nombre: e.nombre, salas: 0, booyahs: 0, kills: 0, puntos: 0 }]));
        const sueltos = new Set();
        (filas || []).forEach(f => {
            const e = de(f.equipo_nombre);
            if (!e) { if (norm(f.equipo_nombre)) sueltos.add(f.equipo_nombre); return; }
            const r = acc.get(String(e.id));
            r.salas++; r.kills += f.kill_score || 0; r.puntos += f.total_score || 0;
            if (f.es_booyah) r.booyahs++;
        });
        return { filas: ordenar([...acc.values()]), sueltos: [...sueltos] };
    }
    const ordenar = l => l.sort((a, b) => b.puntos - a.puntos || b.booyahs - a.booyahs || b.kills - a.kills || a.nombre.localeCompare(b.nombre));

    /* Final a Booyah de Oro: gana el primero que hace booyah habiendo llegado ya a la meta de puntos,
       aunque tenga menos puntos que otro. */
    function booyahOro(equipos, filas, alias, meta) {
        if (!(meta > 0)) return null;
        const de = resolver(equipos, alias), acum = new Map(), salas = new Map();
        (filas || []).forEach(f => { const n = f.numero_sala; if (!salas.has(n)) salas.set(n, []); salas.get(n).push(f); });
        for (const n of [...salas.keys()].sort((a, b) => a - b)) {
            const ganador = salas.get(n).find(f => { const e = de(f.equipo_nombre); return f.es_booyah && e && (acum.get(String(e.id)) || 0) >= meta; });
            if (ganador) return { equipo: de(ganador.equipo_nombre), sala: n };
            salas.get(n).forEach(f => { const e = de(f.equipo_nombre); if (e) acum.set(String(e.id), (acum.get(String(e.id)) || 0) + (f.total_score || 0)); });
        }
        return null;
    }

    /* Salas en vivo → lo mismo que un resultado guardado, para el cruce que se esté jugando.
       El cruce es el que más equipos inscritos tiene en la sala (mínimo 5); si hay empate no se adivina. */
    function vivo(datos, equipos, grupos, alias) {
        if (!datos?.equipos?.length) return null;
        const de = resolver(equipos, alias), hay = new Set(datos.equipos.map(e => de(e.nombre)?.id).filter(x => x != null).map(String));
        const [a, b] = CRUCES.map(c => ({ k: c.k, n: c.grupos.flatMap(g => grupos[g]).filter(e => e && hay.has(String(e.id))).length })).sort((x, y) => y.n - x.n);
        if (a.n < 5 || a.n === b.n) return null;
        const nombre = n => de(n)?.nombre || n, salas = (datos.salas || []).length;
        const filas = datos.equipos.flatMap(e => {
            let kills = e.bajas || 0;          // el envío en vivo trae las kills sumadas: van en su primera sala
            return (e.por || []).map((pts, i) => {
                if (pts == null) return null;
                const f = { equipo_nombre: nombre(e.nombre), numero_sala: i + 1, total_score: pts, kill_score: kills, es_booyah: !!e.tops?.[i] };
                kills = 0; return f;
            }).filter(Boolean);
        });
        const jugadores = (datos.jugadores?.length ? datos.jugadores : datos.mvp || []).filter(j => de(j.equipo))
            .map(j => ({ jugador: j.nombre, equipo: nombre(j.equipo), kills: j.k || 0, dano: j.dano || 0, headshots: 0, salas: j.salas || 0 }))
            .sort((x, y) => y.kills - x.kills || y.dano - x.dano);
        // escuadra destacada: la más constante (buen promedio por sala y poca variación)
        const [mejor] = datos.equipos.filter(e => de(e.nombre)).map(e => {
            const p = (e.por || []).filter(x => x != null), m = p.reduce((s, x) => s + x, 0) / (p.length || 1);
            const desv = Math.sqrt(p.reduce((s, x) => s + (x - m) ** 2, 0) / (p.length || 1));
            return { nombre: nombre(e.nombre), salas: p.length, puntaje: m * (0.5 + 0.5 * (m > 0 ? Math.max(0, 1 - desv / m) : 0)) };
        }).filter(e => e.salas >= Math.max(1, Math.ceil(salas / 2))).sort((x, y) => y.puntaje - x.puntaje);
        return { k: a.k, salas, filas, jugadores, escuadra: mejor ? { nombre: mejor.nombre } : null };
    }

    /* La sala en vivo de la final: solo cuentan los clasificados */
    function vivoFinal(datos, juegan, equipos, alias) {
        if (!datos?.equipos?.length) return null;
        const de = resolver(equipos, alias), pasan = new Set(juegan.map(e => String(e.id)));
        const suyos = datos.equipos.filter(e => pasan.has(String(de(e.nombre)?.id)));
        if (suyos.length < 5) return null;
        const filas = suyos.flatMap(e => {
            let kills = e.bajas || 0;
            return (e.por || []).map((pts, i) => {
                if (pts == null) return null;
                const f = { equipo_nombre: de(e.nombre).nombre, numero_sala: i + 1, total_score: pts, kill_score: kills, es_booyah: !!e.tops?.[i] };
                kills = 0; return f;
            }).filter(Boolean);
        });
        return { salas: (datos.salas || []).length, filas };
    }

    /* La sala en vivo del repechaje: casi todos los de la sala deben ser de los que lo juegan (si no, es otra sala) */
    function vivoRepechaje(datos, juegan, equipos, alias) {
        const de = resolver(equipos, alias), ids = new Set(juegan.map(e => String(e.id)));
        const suyos = (datos?.equipos || []).filter(e => ids.has(String(de(e.nombre)?.id)));
        return suyos.length >= 5 && suyos.length >= datos.equipos.length * 0.8 ? vivoFinal(datos, juegan, equipos, alias) : null;
    }

    const api = { FORMATOS, usar, vivoFinal, vivoRepechaje, GRUPOS, CRUCES, norm, repartir, sortear, resolver, sinRepetir, tabla, ordenar, booyahOro, letras, vivo };
    if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.FormatoTablas = api;
})(typeof window !== 'undefined' ? window : globalThis);
