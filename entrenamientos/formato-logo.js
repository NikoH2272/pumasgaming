/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Logos del Formato Especial: saber si traen fondo y subirlos (mismo servidor que los cupos). */
(function () {
    'use strict';
    const LADO = 256;
    const cargar = src => new Promise(r => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

    // logos.proyectn.com no deja leer píxeles: se piden por la ruta de proyectn, que sí lo permite a pumasgaming.com
    const legible = url => {
        const m = /^https:\/\/logos\.proyectn\.com\/((?:equipos|cupos)\/.+\.webp)$/.exec(url || '');
        return m ? 'https://proyectn.com/api/logos-obs/archivo?k=' + encodeURIComponent(m[1]) : url;
    };

    /* true = tiene fondo (el borde es casi todo opaco) · false = transparente · null = no se pudo mirar */
    async function tieneFondo(src) {
        const img = await cargar(legible(src));
        if (!img) return null;
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 64, 64);
        try {
            const d = x.getImageData(0, 0, 64, 64).data;
            let borde = 0, opacos = 0;
            for (let i = 0; i < 64; i++) for (const [a, b] of [[i, 0], [i, 63], [0, i], [63, i]]) { borde++; if (d[(b * 64 + a) * 4 + 3] > 200) opacos++; }
            return opacos / borde > .6;
        } catch { return null; }
    }

    async function reducir(archivo) {
        if (!/^image\/(png|jpeg|webp)$/.test(archivo.type)) throw new Error('Elige una imagen PNG, JPG o WebP.');
        const img = await createImageBitmap(archivo);
        const e = Math.min(1, LADO / img.width, LADO / img.height), l = document.createElement('canvas');
        l.width = Math.max(1, Math.round(img.width * e)); l.height = Math.max(1, Math.round(img.height * e));
        l.getContext('2d').drawImage(img, 0, 0, l.width, l.height); img.close();
        return new Promise(r => l.toBlob(r, 'image/webp', .9));
    }

    async function subir(db, datos, archivo, funcion) {
        const imagen = await reducir(archivo);
        const { data, error } = await db.rpc(funcion || 'cupo_logo_autorizar', datos);
        if (error) throw new Error(error.message);
        const r = await fetch('https://proyectn.com/api/logos-obs?ticket=' + encodeURIComponent(data.ticket), { method: 'POST', headers: { 'Content-Type': imagen.type }, body: imagen });
        const cuerpo = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(cuerpo.error || 'No se pudo subir el logo.');
    }

    window.FormatoLogo = { tieneFondo, subir, legible };
})();
