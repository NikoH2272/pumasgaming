/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Ejecutar: node tests/bloque-tablas.test.cjs. Sin red, credenciales ni base de datos. */
const assert = require('node:assert/strict');
const { repartir, avance, CRUCES, destino } = require('../entrenamientos/bloque-tablas.js');
const ids = Array.from({ length: 120 }, (_, i) => String(i + 1));
const evaluacion = grupos => ({ completa: true, errores: [], empates: false,
    tablas: Object.fromEntries(Object.entries(grupos).map(([k, equipos]) => [k, equipos.map((id, i) => ({ id, puntos: 1000 - i }))])) });
const f1 = repartir(ids.slice(0, 120), [...'ABCDEFGH'], 15);
assert.equal(Object.values(f1).length, 8);
const evF1 = g => { const e = evaluacion(g); e.octavos = Object.values(e.tablas).map(x => x[7]); return e; };
const a1 = avance('f1', evF1(f1));
assert.equal(a1.directos.length, 60); assert.equal(a1.eliminados.length, 60);
const f2 = repartir(a1.directos, [...'IJKL'], 15);
assert.ok(Object.values(f2).every(g => g.length === 15));
assert.throws(() => avance('f1', evaluacion(f1)), /octavos/);
const evF2 = g => { const e = evaluacion(g); e.octavos = Object.values(e.tablas).map(x => x[6]); return e; };
const a2 = avance('f2', evF2(f2));
assert.deepEqual([a2.directos.length, a2.repechaje.length, a2.eliminados.length], [25, 15, 20]);
const r1 = avance('r1', evaluacion({ U: a2.repechaje }));
assert.equal(r1.directos.length, 3);
const f4 = repartir([...a2.directos, ...r1.directos], [...'ABCD'], 7);
assert.deepEqual(CRUCES, ['AB', 'CD', 'AC', 'BD', 'AD', 'BC']);
const apariciones = new Map();
for (const cruce of CRUCES) {
    const equipos = [...f4[cruce[0]], ...f4[cruce[1]]]; assert.equal(new Set(equipos).size, 14);
    equipos.forEach(id => apariciones.set(id, (apariciones.get(id) || 0) + 3));
}
assert.equal(apariciones.size, 28); assert.ok([...apariciones.values()].every(n => n === 9));
assert.equal(8 * 2 + 4 * 3 + 4 + CRUCES.length * 3 + 4, 54);
const a4 = avance('f4', evaluacion({ GENERAL: Object.values(f4).flat() }));
assert.deepEqual([a4.directos.length, a4.repechaje.length, a4.eliminados.length], [10, 12, 6]);
const r2 = avance('r2', evaluacion({ U: a4.repechaje }));
assert.equal(r2.directos.length, 5);
const final = [...a4.directos, ...r2.directos]; assert.equal(new Set(final).size, 15);
assert.equal(avance('final', evaluacion({ U: final })).directos.length, 15);
assert.equal(destino('final', 1), 'Campeón');
// Repetir el cálculo es idempotente: no muta el padrón ni duplica clasificados.
const ev = evF1(f1), copia = JSON.stringify(ev);
assert.deepEqual(avance('f1', ev), a1); assert.deepEqual(avance('f1', ev), a1); assert.equal(JSON.stringify(ev), copia);
assert.throws(() => avance('f1', { ...ev, completa: false }), /Faltan salas/);
assert.throws(() => avance('f1', { ...ev, errores: ['Sala sin un equipo'] }), /Faltan salas/);
assert.throws(() => avance('f1', { ...ev, empates: true }), /empates pendientes/);
assert.throws(() => avance('f1', evF1({ ...f1, A: f1.A.slice(1) })), /incompleta/);
assert.throws(() => avance('f1', evF1({ ...f1, A: [f1.B[0], ...f1.A.slice(1)] })), /duplicada/);
assert.throws(() => repartir(['1', '1'], ['A'], 2), /inválida/);
assert.throws(() => repartir(['1'], ['A'], 15), /inválida/);
assert.deepEqual([destino('f2', 6), destino('f2', 8), destino('f2', 10), destino('f2', 11)], ['Día 2', 'Repechaje 1', 'Repechaje 1', 'Eliminado']);
assert.deepEqual([destino('f4', 10), destino('f4', 11), destino('f4', 22), destino('f4', 23)], ['Final', 'Repechaje final', 'Repechaje final', 'Eliminado']);
console.log('OK: seis fases; 120 equipos; top 7 + 4 octavos; F2 de 4x15 con mejor 7.º; 54 salas previas; cruces de nueve partidas; final de 15; bloqueos por tablas incompletas, empates y duplicados; cálculo idempotente.');
