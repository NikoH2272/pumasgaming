// Lector de replays de Free Fire (.bin). Formato deducido de partidas reales, no documentado.
// Trama: [float32 tiempo] 02 [tipo] 00 [largo u16] [datos]
//   tipo 6b = eliminación, 8b = derribo; datos: [id víctima][id autor][nombre del autor]
// Id de jugador: 4 bytes (n|80) 80 80 (equipo<<3)
(function (global) {
  const DESFASE = 3;      // el reloj del .bin va 3 s por delante del .json
  const MARGEN = 96;      // lo máximo que ocupa un registro; la cola se relee en la siguiente vuelta
  const utf8 = new TextDecoder('utf-8', { fatal: true });

  const esId = (b, i) => b[i] >= 0x80 && b[i + 1] === 0x80 && b[i + 2] === 0x80 &&
    b[i + 3] >= 8 && b[i + 3] <= 0x78 && (b[i + 3] & 7) === 0;
  const leerId = (b, i) => (b[i] & 127) + b[i + 3] * 2097152;
  const equipoDe = id => Math.floor(id / 16777216);

  function leerNombre(b, i) {
    const n = b[i];
    if (n & 1 || n < 4 || n > 60 || i + 1 + n / 2 > b.length) return null;
    try {
      const s = utf8.decode(b.subarray(i + 1, i + 1 + n / 2));
      return /[\x00-\x1f]/.test(s) ? null : s;
    } catch { return null; }
  }

  function nuevaPartida() {
    return { fichas: new Map(), autores: new Map(), bajas: [], derribos: [], leido: 0, fin: 0, cola: new Set() };
  }

  function sumar(mapa, id, nombre) {
    const m = mapa.get(id) || new Map();
    m.set(nombre, (m.get(nombre) || 0) + 1);
    mapa.set(id, m);
  }

  // b = bytes desde la posición `base` del archivo. final = por ahora no crece: se mira también la cola.
  // La cola nunca se da por leída (una pausa puede dejar un registro a medias); p.cola evita contarlo dos veces.
  function leer(p, b, base, final) {
    const seguro = base + Math.max(b.length - MARGEN, 0);
    const fin = final ? b.length : b.length - MARGEN;
    const anotar = pos => { if (pos >= seguro) p.cola.add(pos); };
    let i = Math.max(p.leido - base, 0);
    const vista = new DataView(b.buffer, b.byteOffset, b.byteLength);
    for (; i < fin; i++) {
      if (p.cola.has(base + i)) continue;
      if (b[i] === 2 && (b[i + 1] === 0x6b || b[i + 1] === 0x8b) && b[i + 2] === 0 &&
          i >= 4 && esId(b, i + 5) && esId(b, i + 9)) {
        const nombre = leerNombre(b, i + 13);
        const t = vista.getFloat32(i - 4, true) - DESFASE;
        if (nombre && t > -DESFASE && t < 7200) {
          const victima = leerId(b, i + 5), autor = leerId(b, i + 9);
          anotar(base + i);
          sumar(p.autores, autor, nombre);
          (b[i + 1] === 0x6b ? p.bajas : p.derribos).push({ t, victima, autor });
        }
      } else if (i >= 3 && b[i - 1] === 0 && b[i - 2] > 0 && b[i - 2] < 128 && b[i - 3] >= 128 && esId(b, i)) {
        const nombre = leerNombre(b, i + 4);
        if (nombre) { anotar(base + i); sumar(p.fichas, leerId(b, i), nombre); }
      }
    }
    p.leido = Math.max(p.leido, seguro);
    if (final) p.fin = base + b.length;
  }

  const masVisto = m => [...m].sort((a, b) => b[1] - a[1])[0][0];

  function jugadores(p) {
    const r = new Map();
    for (const [id, m] of p.fichas) r.set(id, masVisto(m));
    for (const [id, m] of p.autores) r.set(id, masVisto(m));   // el nombre de las bajas manda
    return r;
  }

  // Bajas oficiales del .json. Cada evento 3 (autor) va justo después de su evento 4 (víctima);
  // no sirve emparejar por tiempo porque puede haber varias bajas en el mismo instante.
  // En cada evento, SParam es el nombre del OTRO jugador.
  function bajasDeJson(json) {
    const ev = json.Events || [];
    const bajas = [];
    ev.forEach((e, i) => {
      if (e.Event !== 3) return;
      const v = ev[i - 1];
      const par = v && v.Event === 4 && Math.abs(v.Time - e.Time) < 0.01 ? v : null;
      bajas.push({ t: e.Time, autor: e.PlayerID, victima: par ? par.PlayerID : 0,
        nombreAutor: par ? par.SParam : null, nombreVictima: e.SParam });
    });
    return bajas;
  }

  // Del .json de una partida terminada: nombre de jugador -> nombre de equipo
  function equiposDeJson(json, destino) {
    const porSlot = new Map();
    for (const e of json.Events || []) if (e.Event === 1) porSlot.set(equipoDe(e.PlayerID), e.SParam);
    for (const b of bajasDeJson(json)) {
      if (!b.victima) continue;
      for (const [id, nombre] of [[b.autor, b.nombreAutor], [b.victima, b.nombreVictima]]) {
        const equipo = porSlot.get(equipoDe(id));
        if (equipo) destino.set(nombre, equipo);
      }
    }
  }

  const api = { nuevaPartida, leer, jugadores, bajasDeJson, equiposDeJson, equipoDe, MARGEN };
  if (typeof module !== 'undefined') module.exports = api; else global.Lector = api;
})(this);
