/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
// Presentación descargable del roster VIP (1080×1350).
// ARTE FINAL: poner el fondo en PLANTILLA.fondo (PNG/WebP 1080×1350) y ajustar las posiciones.
// Mientras no exista ese archivo se dibuja un fondo provisional.
(function () {
    const PLANTILLA = {
        fondo: 'imagenes/roster-vip-fondo.webp',
        ancho: 1080, alto: 1350,
        logo:    { x: 60,  y: 60,  w: 170, h: 170 },
        titulo:  { x: 260, y: 150, w: 760 },
        jugadores: [ // foto (x, y, w, h); el nick y el ID van debajo
            { x: 60,  y: 290, w: 465, h: 380 }, { x: 555, y: 290, w: 465, h: 380 },
            { x: 60,  y: 780, w: 465, h: 380 }, { x: 555, y: 780, w: 465, h: 380 }
        ],
        pie: { x: 540, y: 1305 }
    };
    const FUENTE = "'Barlow Condensed', sans-serif";

    const imagen = src => new Promise(ok => {
        if (!src) return ok(null);
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => ok(null);
        img.src = src;
    });

    // Recorta para llenar el hueco, dando prioridad a la parte de arriba (la cara)
    function cubrir(ctx, img, c) {
        const k = Math.max(c.w / img.width, c.h / img.height);
        const w = c.w / k, h = c.h / k;
        ctx.drawImage(img, (img.width - w) / 2, (img.height - h) * .15, w, h, c.x, c.y, c.w, c.h);
    }
    function contener(ctx, img, c) {
        const k = Math.min(c.w / img.width, c.h / img.height);
        ctx.drawImage(img, c.x + (c.w - img.width * k) / 2, c.y + (c.h - img.height * k) / 2, img.width * k, img.height * k);
    }

    function fondoProvisional(ctx, w, h) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#b9b9b5'); g.addColorStop(.55, '#d8d4c6'); g.addColorStop(1, '#8b7c52');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }

    async function dibujar(equipo) {
        const P = PLANTILLA;
        await Promise.all([`italic 800 90px ${FUENTE}`, `700 40px ${FUENTE}`].map(f => document.fonts.load(f)));
        const titulares = equipo.jugadores.filter(j => j.rol === 'titular').slice(0, 4);
        const [fondo, logo, ...fotos] = await Promise.all([P.fondo, equipo.logo, ...titulares.map(j => j.foto)].map(imagen));
        const lienzo = document.createElement('canvas');
        lienzo.width = P.ancho; lienzo.height = P.alto;
        const ctx = lienzo.getContext('2d');
        if (fondo) ctx.drawImage(fondo, 0, 0, P.ancho, P.alto); else fondoProvisional(ctx, P.ancho, P.alto);

        if (logo) contener(ctx, logo, P.logo);
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#141414';
        ctx.font = `italic 800 104px ${FUENTE}`;
        ctx.fillText(equipo.nombre, P.titulo.x, P.titulo.y, P.titulo.w);
        ctx.font = `700 40px ${FUENTE}`;
        ctx.fillStyle = '#5f5331';
        ctx.fillText('ROSTER VIP · CRAZY PUMAS', P.titulo.x, P.titulo.y + 56, P.titulo.w);

        titulares.forEach((j, i) => {
            const c = P.jugadores[i];
            ctx.fillStyle = '#2a2925';
            ctx.fillRect(c.x, c.y, c.w, c.h);
            if (fotos[i]) cubrir(ctx, fotos[i], c);
            else if (logo) { ctx.globalAlpha = .35; contener(ctx, logo, { x: c.x + 100, y: c.y + 60, w: c.w - 200, h: c.h - 120 }); ctx.globalAlpha = 1; }
            ctx.fillStyle = '#141414';
            ctx.fillRect(c.x, c.y + c.h, c.w, 86);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#dccc9c';
            ctx.font = `italic 800 50px ${FUENTE}`;
            ctx.fillText(j.nick.toUpperCase(), c.x + c.w / 2, c.y + c.h + 48, c.w - 24);
            ctx.fillStyle = '#ece7d8';
            ctx.font = `700 26px ${FUENTE}`;
            ctx.fillText('ID ' + j.id, c.x + c.w / 2, c.y + c.h + 76, c.w - 24);
            ctx.textAlign = 'left';
        });

        ctx.textAlign = 'center';
        ctx.fillStyle = '#141414';
        ctx.font = `700 30px ${FUENTE}`;
        ctx.fillText('PUMAS GAMING · PUMASGAMING.COM', P.pie.x, P.pie.y);
        return lienzo;
    }

    async function descargar(equipo) {
        const lienzo = await dibujar(equipo);
        const blob = await new Promise(ok => lienzo.toBlob(ok, 'image/png'));
        if (!blob) throw new Error('No se pudo crear la imagen.');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'roster-vip-' + (equipo.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'equipo') + '.png';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }

    window.RosterVip = { dibujar, descargar };
})();
