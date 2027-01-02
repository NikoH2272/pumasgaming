/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Sube el logo de un equipo del Bloque Especial a la biblioteca de logos (sql/306). */
window.subirLogoBloque = async function (db, equipo, telefono, archivo) {
    if (!/^image\/(png|jpeg|webp)$/.test(archivo.type)) throw new Error('Elige una imagen PNG, JPG o WebP.');
    const img = await createImageBitmap(archivo), e = Math.min(1, 256 / img.width, 256 / img.height);
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.max(1, Math.round(img.width * e)); lienzo.height = Math.max(1, Math.round(img.height * e));
    lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height); img.close();
    const imagen = await new Promise(r => lienzo.toBlob(r, 'image/webp', .9));
    const { data, error } = await db.rpc('bloque_logo_autorizar', { p_equipo: equipo, p_telefono: telefono });
    if (error) throw new Error(error.message);
    // pumasgaming.com no tiene Worker propio: sube al de proyectn.com (permitido en server/logos-obs.js)
    const api = /(^|\.)proyectn\.com$|^localhost$|^127\./.test(location.hostname) ? '' : 'https://proyectn.com';
    const r = await fetch(api + '/api/logos-obs?ticket=' + encodeURIComponent(data.ticket), { method: 'POST', headers: { 'Content-Type': imagen.type }, body: imagen });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'No se pudo subir el logo.');
};
