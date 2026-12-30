/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* ZIP de logos para OBS por cruce, con la misma estructura de Logos OBS: codigos/, nombres/ y lista.txt. */
(function () {
    'use strict';
    const LADO = 512, FONDO = null;
    const codigo = letra => 902000034 + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(letra);

    // nombre exacto del equipo, solo sin los caracteres que Windows no permite en un archivo
    const archivo = nombre => String(nombre).replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/, '') || 'equipo';

    const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
    const crc32 = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
    // ZIP sin compresión (los PNG ya vienen comprimidos); nombres en UTF-8
    function zip(archivos) {
        const partes = [], indice = []; let pos = 0;
        const bloque = (n, campos) => { const v = new DataView(new ArrayBuffer(n)); campos.forEach(([o, s, x]) => s === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true)); return new Uint8Array(v.buffer); };
        for (const { nombre, datos } of archivos) {
            const n = new TextEncoder().encode(nombre), c = crc32(datos), t = datos.length;
            const local = bloque(30, [[0, 4, 0x04034b50], [4, 2, 20], [6, 2, 0x800], [12, 2, 0x21], [14, 4, c], [18, 4, t], [22, 4, t], [26, 2, n.length]]);
            indice.push(bloque(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [8, 2, 0x800], [14, 2, 0x21], [16, 4, c], [20, 4, t], [24, 4, t], [28, 2, n.length], [42, 4, pos]]), n);
            partes.push(local, n, datos); pos += 30 + n.length + t;
        }
        const largo = indice.reduce((s, x) => s + x.length, 0);
        const fin = bloque(22, [[0, 4, 0x06054b50], [8, 2, archivos.length], [10, 2, archivos.length], [12, 4, largo], [16, 4, pos]]);
        return [...partes, ...indice, fin];
    }

    async function png(fuente, fondo = FONDO) {
        const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = LADO;
        const g = lienzo.getContext('2d');
        if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, LADO, LADO); }
        if (fuente) {
            const img = await createImageBitmap(fuente);
            const e = Math.min(LADO / img.width, LADO / img.height), w = img.width * e, h = img.height * e;
            g.drawImage(img, (LADO - w) / 2, (LADO - h) / 2, w, h);
            img.close();
        }
        const blob = await new Promise(r => lienzo.toBlob(r, 'image/png'));
        return new Uint8Array(await blob.arrayBuffer());
    }

    /* equipos: [{ nombre, letra, url }] de un cruce. Devuelve los archivos (dentro de «carpeta») y quién faltó. */
    async function armar(equipos, carpeta) {
        const archivos = [], sinLogo = [], usados = new Set(), lineas = [];
        for (const e of equipos.slice().sort((a, b) => String(a.letra || '~').localeCompare(String(b.letra || '~')))) {
            let datos = null;
            if (e.url) {
                try { const r = await fetch(e.url); if (r.ok) datos = await png(await r.blob()); } catch (_) { /* sale en la lista de faltantes */ }
            }
            if (!datos) sinLogo.push(e.nombre);
            lineas.push(`${e.letra || 'SIN LETRA'} · ${e.letra ? codigo(e.letra) : '—'} · ${e.nombre}${datos ? '' : ' (sin logo)'}`);
            if (e.letra) archivos.push({ nombre: `${carpeta}codigos/${codigo(e.letra)}.png`, datos: datos || await png(null) });
            if (!datos) continue;
            let n = archivo(e.nombre); while (usados.has(n.toLowerCase())) n += ' (2)';
            usados.add(n.toLowerCase()); archivos.push({ nombre: `${carpeta}nombres/${n}.png`, datos });
        }
        archivos.unshift({ nombre: carpeta + 'lista.txt', datos: new TextEncoder().encode(lineas.join('\r\n')) });
        return { archivos, sinLogo };
    }
    function bajar(archivos, nombre) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(zip(archivos), { type: 'application/zip' })); a.download = nombre; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
    window.FormatoZip = { armar, bajar };
})();
