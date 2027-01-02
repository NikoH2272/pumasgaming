/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Motor puro exportable a Node y página pública. SQL/305 vuelve a validar en servidor. */
(function (root) {
    'use strict';
    const FASES = [
        ['f1', 'Eliminatoria 1', '120 equipos · A–H · 2 salas. Top 7 por grupo + 4 mejores octavos → F2.'],
        ['f2', 'Eliminatoria especial', '60 equipos · I–L · 3 salas. Top 6 + mejor 7.º → día 2; resto de 7.º y 8–10 → repechaje.'],
        ['r1', 'Repechaje del día 1', '15 equipos · 4 salas. Top 3 → día 2.'],
        ['f4', 'Cruces del día 2', '28 equipos · 4 grupos de 7 · 6 cruces de 3 salas. Top 10 → final; 11–22 → repechaje.'],
        ['r2', 'Repechaje final', '12 equipos · 4 salas. Top 5 → final.'],
        ['final', 'Gran final', '15 finalistas · inicio previsto 22:00 Colombia. Partidas por confirmar.']
    ];
    const CRUCES = ['AB', 'CD', 'AC', 'BD', 'AD', 'BC'];
    const destino = (fase, puesto) => ({
        f1: puesto <= 7 ? 'F2' : puesto === 8 ? 'Compara octavos' : 'Eliminado',
        f2: puesto <= 6 ? 'Día 2' : puesto === 7 ? 'Compara séptimos' : puesto <= 10 ? 'Repechaje 1' : 'Eliminado',
        r1: puesto <= 3 ? 'Día 2' : 'Eliminado',
        f4: puesto <= 10 ? 'Final' : puesto <= 22 ? 'Repechaje final' : 'Eliminado',
        r2: puesto <= 5 ? 'Final' : 'Eliminado',
        final: puesto === 1 ? 'Campeón' : 'Clasificación final'
    })[fase];
    // f1 compara los octavos (pasan 4) y f2 los séptimos (pasa 1); el servidor los devuelve en ev.octavos
    function destinoFila(fase, puesto, id, ev) {
        const corte = fase === 'f1' ? 8 : fase === 'f2' ? 7 : 0;
        if (puesto !== corte) return destino(fase, puesto);
        const i = (ev?.octavos || []).findIndex(x => String(x.id) === String(id));
        if (i < 0) return destino(fase, puesto);
        return fase === 'f1' ? (i < 4 ? 'F2 (mejor 8.º)' : 'Eliminado') : (i < 1 ? 'Día 2 (mejor 7.º)' : 'Repechaje 1');
    }
    function repartir(ids, letras, capacidad) {
        if (ids.length !== letras.length * capacidad || new Set(ids.map(String)).size !== ids.length) throw Error('Cantidad o identidad de equipos inválida.');
        const grupos = Object.fromEntries(letras.map(k => [k, []]));
        ids.forEach((id, i) => grupos[letras[i % letras.length]].push(String(id)));
        return grupos;
    }
    function validar(fase, evaluacion) {
        if (!evaluacion || evaluacion.errores?.length || !evaluacion.completa) throw Error('Faltan salas o hay resultados inválidos.');
        if (evaluacion.empates) throw Error('Hay empates pendientes. Corrige o resuelve la sesión de resultados.');
        const cantidades = { f1: [8, 15], f2: [4, 15], r1: [1, 15], f4: [1, 28], r2: [1, 12], final: [1, 15] };
        const tablas = Object.values(evaluacion.tablas), [n, tam] = cantidades[fase];
        const todos = tablas.flat().map(x => String(x.id));
        if (tablas.length !== n || tablas.some(t => t.length !== tam) || new Set(todos).size !== todos.length) throw Error('Tabla incompleta o duplicada.');
        return tablas;
    }
    function avance(fase, evaluacion) {
        const tablas = validar(fase, evaluacion), salida = { directos: [], repechaje: [], eliminados: [] };
        if (fase === 'f1' && evaluacion.octavos?.length !== 8) throw Error('Falta la comparación de los octavos puestos.');
        if (fase === 'f2' && evaluacion.octavos?.length !== 4) throw Error('Falta la comparación de los séptimos puestos.');
        tablas.forEach(tabla => tabla.forEach((fila, i) => {
            const d = destinoFila(fase, i + 1, fila.id, evaluacion);
            salida[d === 'Eliminado' ? 'eliminados' : d.startsWith('Repechaje') ? 'repechaje' : 'directos'].push(String(fila.id));
        }));
        return salida;
    }
    const api = { FASES, CRUCES, destino, destinoFila, repartir, validar, avance };
    if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
    root.BloqueTablas = api;
    const P = root.PumasPortal, esc = P.escaparHtml, $ = id => document.getElementById(id);
    let estado, staff = false, fase = 'f1', ocupado = false, sesiones = [], seleccion = new URLSearchParams(location.search).get('cupo');
    const rpc = async (n, a) => { const r = await P.db().rpc(n, a); if (r.error) throw Error(r.error.message); return r.data; };
    const aviso = texto => { $('beAviso').textContent = texto; };
    const equipo = id => estado.equipos.find(e => String(e.id) === String(id));
    const nombre = id => equipo(id)?.nombre || `Equipo ${id}`;
    function tabla(filas, oficial, dest = (f, i) => destino(fase, i + 1)) {
        return `<div class="be-scroll"><table><caption>${oficial ? 'Clasificación confirmada' : 'Clasificación provisional'}</caption><thead><tr><th scope="col">#</th><th scope="col">Equipo</th><th scope="col">Salas</th><th scope="col">Booyahs</th><th scope="col">Kills*</th><th scope="col">Posición*</th><th scope="col">Puntos</th><th scope="col">Destino ${oficial ? '' : 'provisional'}</th></tr></thead><tbody>${filas.map((f, i) => `<tr><td>${i + 1}</td><th scope="row">${esc(nombre(f.id))}</th><td>${f.salas}</td><td>${f.booyahs}</td><td>${f.kills}</td><td>${f.posicion}</td><td><b>${f.puntos}</b></td><td>${esc(dest(f, i))}</td></tr>`).join('')}</tbody></table></div>`;
    }
    function pintar() {
        $('beEvento').innerHTML = (estado.cupos || []).map(c => `<option value="${esc(c.id)}" ${String(c.id) === String(estado.cupo?.id) ? 'selected' : ''}>${esc(c.titulo)} · ${esc(new Date(c.fecha).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' }))}${c.en_juego ? ' · en juego' : ''}</option>`).join('');
        $('beEvento').hidden = !estado.cupos?.length;
        $('beNav').innerHTML = FASES.map(([id, titulo], i) => `<button type="button" data-fase="${id}" aria-pressed="${fase === id}"><span>0${i + 1}</span>${titulo}</button>`).join('');
        const def = FASES.find(x => x[0] === fase), f = estado.datos?.fases?.[fase], ev = estado.evaluaciones?.[fase];
        $('beTitulo').textContent = def[1]; $('beRegla').textContent = def[2];
        $('beResumen').textContent = estado.cupo ? `${estado.equipos.length}/120 equipos` : 'Aún no hay un evento Bloque Especial.';
        $('beStaff').hidden = !staff || !estado.cupo;
        $('beInicio').hidden = !!estado.datos?.fases?.f1;
        $('beControles').innerHTML = '';
        if (!f) { $('beContenido').innerHTML = '<p class="be-vacio">Grupos pendientes de sorteo o de confirmación de la fase anterior.</p>'; return; }
        const oficial = !!f.oficial && !ev?.desactualizada;
        const errores = ev?.errores || [];
        $('beContenido').innerHTML = `<p class="be-estado">${oficial ? 'OFICIAL · avance confirmado por staff' : f.oficial ? 'EN REVISIÓN · cambiaron los resultados de origen' : 'PROVISIONAL · requiere confirmación de staff'}${ev?.empates ? ' · Empates pendientes' : ''}</p>
            ${errores.length ? `<details><summary>${errores.length} validaciones pendientes</summary><ul>${errores.map(e => `<li>${esc(e)}</li>`).join('')}</ul></details>` : ''}
            <div class="be-grupos">${Object.entries(f.grupos).map(([k, ids]) => `<details><summary>Grupo ${esc(k)} · ${ids.length} equipos</summary><ol>${ids.map(id => `<li>${esc(nombre(id))}</li>`).join('')}</ol></details>`).join('')}</div>
            ${Object.entries(ev?.tablas || {}).map(([k, filas]) => `<section><h3>${fase === 'f4' ? 'General acumulada · nueve partidas por equipo' : k === 'U' ? 'Tabla única' : 'Grupo ' + esc(k)}</h3>${tabla(filas, oficial, (f, i) => destinoFila(fase, i + 1, f.id, ev))}</section>`).join('')}
            ${ev?.octavos ? `<section><h3>${fase === 'f2' ? 'Mejor séptimo · pasa 1' : 'Mejores octavos · pasan 4'}</h3>${tabla(ev.octavos, oficial, (f, i) => fase === 'f2' ? (i < 1 ? 'Día 2' : 'Repechaje 1') : i < 4 ? 'F2' : 'Eliminado')}</section>` : ''}
            <p class="be-nota">* Kills y posición muestran los valores kill_score y rank_score de la sesión. Se conserva total_score, incluidos ajustes. Orden: puntos, Booyahs, kills, puntos de posición. Una igualdad completa bloquea el avance hasta que staff documente un criterio adicional aprobado; el orden visual por ID no la resuelve.</p>`;
        if (staff) {
            const bloques = fase === 'f4' ? CRUCES : Object.keys(f.grupos);
            $('beControles').innerHTML = `<h3>Resultados por ${fase === 'f4' ? 'cruce' : 'grupo'}</h3><p>Una sesión completa por bloque, con salas numeradas desde 1. Introduce su UUID desde Resultados. Para nombres distintos, vincula cada nombre exacto con su ID de inscripción (visible en las opciones).</p>
                <div class="be-vinculos">${bloques.map(k => `<fieldset ${f.oficial ? 'disabled' : ''}><legend>${esc(k)} · ${f.salas || '¿?'} salas</legend><label>UUID de sesión<input data-sesion="${k}" list="beSesiones" value="${esc(f.enlaces?.[k]?.sesion || '')}" placeholder="UUID de Resultados" autocomplete="off"></label>
                ${(ev?.desconocidos?.[k] || []).map(n => `<label>${esc(n)}<select data-alias="${esc(n)}" data-bloque="${k}"><option value="">Vincular con…</option>${Object.values(f.grupos).flat().map(id => `<option value="${esc(id)}" ${String(f.enlaces?.[k]?.alias?.[n]) === String(id) ? 'selected' : ''}>${esc(nombre(id))} (#${esc(id)})</option>`).join('')}</select></label>`).join('')}
                <button type="button" data-vincular="${k}">Guardar vínculo ${esc(k)}</button></fieldset>`).join('')}</div>
                ${ev?.empates && !f.oficial ? `<h3>Desempates pendientes</h3><p>Documenta una decisión de arbitraje aprobada. El orden indicado solo se aplica entre equipos con las cuatro cifras iguales y se invalida al cambiar los resultados.</p>${Object.entries(ev.octavos ? { ...ev.tablas, OCTAVOS: ev.octavos } : ev.tablas).map(([k, filas]) => `<details><summary>Resolver tabla ${esc(k)}</summary><p>${filas.map(r => `${esc(nombre(r.id))}: #${esc(r.id)}`).join(' · ')}</p><label>Todos los IDs, en orden de prioridad (separados por coma)<input data-orden="${esc(k)}" value="${filas.map(r => esc(r.id)).join(',')}"></label><label>Criterio aprobado y referencia de evidencia (privado, sin datos personales)<input data-motivo="${esc(k)}" maxlength="1000"></label><button type="button" data-desempatar="${esc(k)}">Guardar decisión de arbitraje</button></details>`).join('')}` : ''}
                ${fase === 'final' && !f.oficial ? '<label>Partidas aprobadas de la final<input id="beSalasFinal" type="number" min="1" max="20" step="1"></label><button type="button" data-final>Guardar cantidad de partidas</button>' : ''}
                <div class="be-acciones"><button type="button" data-confirmar ${f.oficial || !ev?.completa || ev?.empates || errores.length ? 'disabled' : ''}>CONFIRMAR ${fase === 'final' ? 'clasificación final' : 'avance'}</button><button type="button" data-reabrir ${f.oficial ? '' : 'disabled'}>Reabrir fase y anular las siguientes</button></div><p class="be-nota">Confirmar congela la clasificación y genera los siguientes grupos. Reabrir elimina vínculos y confirmaciones de las fases posteriores; queda auditado.</p>`;
        }
    }
    async function cargar() {
        const siguiente = await rpc('bloque_especial_ver', { p_cupo: seleccion || null });
        estado = siguiente; seleccion = estado.cupo?.id || null; pintar();
        $('beActualizado').textContent = `Actualizado ${new Date().toLocaleTimeString('es-CO')} · ${staff ? 'usa Actualizar para preservar formularios de staff' : 'actualización cada 20 s'}`;
    }
    async function guardar(accion, payload) {
        await rpc('bloque_especial_guardar', { p_token: P.sesion()?.token, p_cupo: estado.cupo.id, p_revision: estado.revision, p_accion: accion, p_payload: payload });
        await cargar(); aviso('Guardado.');
    }
    function exportar() {
        const ev = estado?.evaluaciones?.[fase]; if (!ev) throw Error('Todavía no hay tablas para exportar.');
        const celda = valor => '"' + String(valor ?? '').replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""') + '"';
        const filas = [['Fase', 'Tabla', 'Puesto', 'Equipo', 'Salas', 'Booyahs', 'Kill score', 'Rank score', 'Puntos', 'Destino', 'Estado']];
        const oficial = estado.datos.fases[fase].oficial && !ev.desactualizada;
        Object.entries(ev.tablas).forEach(([k, tabla]) => tabla.forEach((r, i) => filas.push([fase, k, i + 1, nombre(r.id), r.salas, r.booyahs, r.kills, r.posicion, r.puntos, destinoFila(fase, i + 1, r.id, ev), oficial ? 'Oficial' : 'Provisional'])));
        const url = URL.createObjectURL(new Blob(['\uFEFF' + filas.map(f => f.map(celda).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
        const a = document.createElement('a'); a.href = url; a.download = `bloque-${estado.cupo.id}-${fase}.csv`; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    document.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b || ocupado) return;
        if (b.dataset.fase) { fase = b.dataset.fase; pintar(); return; }
        ocupado = true; b.disabled = true;
        try {
            if (b.id === 'beRefrescar') await cargar();
            else if (b.id === 'beCsv') exportar();
            else if (b.hasAttribute('data-sortear')) {
                if (confirm('¿Sortear los 120 equipos en A–H? La lista de inscritos quedará fija.')) await guardar('sortear', {});
            } else if (b.dataset.vincular) {
                const k = b.dataset.vincular, alias = { ...(estado.datos.fases[fase].enlaces?.[k]?.alias || {}) };
                document.querySelectorAll('[data-alias]').forEach(s => { if (s.dataset.bloque === k && s.value) alias[s.dataset.alias] = s.value; });
                await guardar('vincular', { fase, bloque: k, sesion: document.querySelector(`[data-sesion="${k}"]`).value.trim(), alias });
            } else if (b.dataset.desempatar) {
                const k = b.dataset.desempatar;
                const orden = document.querySelector(`[data-orden="${k}"]`).value.split(',').map(x => x.trim()).filter(Boolean);
                const motivo = document.querySelector(`[data-motivo="${k}"]`).value.trim();
                if (confirm('¿Guardar el criterio aprobado? Solo ordenará los equipos empatados.')) await guardar('desempatar', { fase, tabla: k, orden, motivo });
            } else if (b.hasAttribute('data-final')) await guardar('final', { salas: Number($('beSalasFinal').value) });
            else if (b.hasAttribute('data-confirmar')) {
                const a = avance(fase, estado.evaluaciones[fase]);
                if (confirm(`CONFIRMAR: ${fase === 'final' ? 'clasificación de 15 finalistas' : `${a.directos.length} directos y ${a.repechaje.length} a repechaje`}. ¿Publicar como oficial?`)) await guardar('confirmar', { fase });
            } else if (b.hasAttribute('data-reabrir') && confirm('Se anularán TODAS las fases posteriores. ¿Reabrir para corregir los resultados?')) await guardar('reabrir', { fase });
        } catch (err) { aviso(err.message); }
        finally { ocupado = false; b.disabled = false; }
    });
    $('beEvento').addEventListener('change', async e => {
        if (ocupado) return; ocupado = true;
        try { seleccion = e.target.value; await cargar(); } catch (err) { aviso(err.message); } finally { ocupado = false; }
    });
    const marcar = () => { if (root.gtag) root.gtag('event', 'bloque_tablas_ver', { evento: 'bloque_especial' }); };
    (async () => {
        try {
            const s = await P.validar().catch(() => null); staff = !!(s && P.puede(s, 'entrenamientos'));
            if (staff) {
                const r = await P.db().from('entrenamientos_sesiones').select('id,titulo,fecha').order('fecha', { ascending: false }).limit(100);
                sesiones = r.data || [];
                $('beSesiones').innerHTML = sesiones.map(s => `<option value="${esc(s.id)}">${esc(s.titulo)} · ${esc(new Date(s.fecha).toLocaleString('es-CO'))}</option>`).join('');
            }
            await cargar(); marcar();
        }
        catch (err) { aviso('No se pudieron cargar las tablas. Si falta la migración 305, debe aplicarla el responsable de la base. ' + err.message); }
        setInterval(async () => {
            // No reemplazar formularios mientras staff trabaja en ellos.
            if (ocupado || document.hidden || staff) return;
            ocupado = true;
            try { await cargar(); aviso(''); } catch (_) { aviso('Sin actualización: se conserva la última tabla.'); } finally { ocupado = false; }
        }, 20000);
    })();
})(typeof window === 'undefined' ? globalThis : window);
