/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* =====================================================================
   PROYECTN · Logo y letras OBS en los cupos (sql/212 y 218). Hoy solo ROW.
   Apagado por defecto: solo se pide en los cupos donde el staff lo activa.
   - admin():   botón «Logo: sí/no» en cada cupo del panel.
   - campo():   «Incluir logo» dentro de la inscripción.
   - despues(): sube ese logo y, si ya hay letras guardadas, pide confirmarlas.
   - Botón [data-sube-logo] (sale en el aviso tras inscribirse) o ?logo=1: «Sube tu logo», que sí pide las letras.
   ===================================================================== */
(function () {
    const LADO = 256;
    const TIPOS = 'image/png,image/jpeg,image/webp';
    const P = () => window.PumasPortal;
    const esc = t => P().escaparHtml(t);

    async function reducir(archivo) {
        if (!/^image\/(png|jpeg|webp)$/.test(archivo.type)) throw new Error('Elige una imagen PNG, JPG o WebP.');
        const img = await createImageBitmap(archivo);
        const e = Math.min(1, LADO / img.width, LADO / img.height);
        const lienzo = document.createElement('canvas');
        lienzo.width = Math.max(1, Math.round(img.width * e)); lienzo.height = Math.max(1, Math.round(img.height * e));
        lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height); img.close();
        return new Promise(r => lienzo.toBlob(r, 'image/webp', .9)); // si no sabe WebP, entrega PNG
    }

    async function rpc(nombre, datos, extra) {
        const { data, error } = await P().db().rpc(nombre, { ...datos, ...extra });
        if (error) throw new Error(P().faltaSql(error) ? 'Esta función todavía no está disponible.' : error.message);
        return data;
    }

    // pumasgaming.com no tiene Worker propio: sube al de proyectn.com (permitido en server/logos-obs.js)
    const API_LOGOS = /(^|\.)proyectn\.com$|^localhost$|^127\./.test(location.hostname) ? '' : 'https://proyectn.com';

    async function subir(datos, archivo) {
        const imagen = await reducir(archivo);
        const { ticket } = await rpc('cupo_logo_autorizar', datos);
        const r = await fetch(API_LOGOS + '/api/logos-obs?ticket=' + encodeURIComponent(ticket), { method: 'POST', headers: { 'Content-Type': imagen.type }, body: imagen });
        const cuerpo = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(cuerpo.error || 'No se pudo subir el logo.');
    }

    const claves = ({ portal, programado, equipo, telefono }) => ({ p_portal: portal, p_programado: programado, p_equipo: equipo, p_telefono: telefono });

    function dialogo(html) {
        const d = document.createElement('dialog');
        if (!d.showModal) return null;
        d.style.cssText = 'width:min(440px,calc(100vw - 32px));max-height:90vh;overflow:auto;padding:20px;background:#14171C;color:#F2F4F7;border:1px solid #2A2F37;border-radius:12px';
        d.innerHTML = `<form method="dialog">${html}</form>`;
        document.body.appendChild(d);
        d.cerrado = new Promise(r => d.addEventListener('close', () => { d.remove(); r(); }));
        d.showModal();
        return d;
    }

    const avisoHtml = '<p role="status" data-aviso style="min-height:1.4em;margin:10px 0;color:#FFE38A"></p>';
    const botones = (no, si) => `<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
        <button type="submit" class="btn-mini" style="min-height:44px">${no}</button>
        <button type="button" class="btn-access" data-guardar style="min-height:44px">${si}</button></div>`;

    /* Letras con el ícono de Free Fire (/imagenes/letras/a.png … z.png).
       Las ocupadas (ya tomadas por otro equipo en este cupo) salen apagadas y no se pueden marcar. */
    const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (!document.getElementById('lc-estilo')) {
        const e = document.createElement('style'); e.id = 'lc-estilo';
        // Usa el color principal del portal (--primary); las animaciones van aquí para no depender de portal.css
        e.textContent = `@keyframes lc-pop{0%{transform:scale(1)}40%{transform:scale(1.22)}100%{transform:scale(1)}}
            @keyframes lc-brillo{from{background-position:130% 0}to{background-position:-100% 0}}
            @keyframes lc-entra{from{opacity:0;transform:translateY(14px)}}
            .lc-rejilla{border:0;padding:0;margin:0 0 8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:8px}
            .lc-letra{position:relative;display:block;border-radius:10px;cursor:pointer;isolation:isolate;
                transition:transform .22s cubic-bezier(.23,1,.32,1),filter .2s,opacity .2s}
            .lc-letra input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit;z-index:3}
            .lc-letra img{display:block;width:100%;aspect-ratio:1;border-radius:10px;border:2px solid rgba(255,255,255,.12);box-sizing:border-box;
                box-shadow:0 4px 10px rgba(0,0,0,.45);transition:border-color .2s,box-shadow .25s,transform .22s cubic-bezier(.23,1,.32,1)}
            .lc-letra::after{content:"";position:absolute;inset:0;border-radius:10px;pointer-events:none;z-index:2;opacity:0;
                background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%) 130% 0/250% 100%}
            .lc-letra:not(.lc-ocupada):hover{transform:translateY(-4px) scale(1.07)}
            .lc-letra:not(.lc-ocupada):hover img{border-color:color-mix(in srgb,var(--primary,#B6FF00) 70%,transparent);box-shadow:0 10px 18px rgba(0,0,0,.55)}
            .lc-letra:not(.lc-ocupada):active{transform:scale(.94)}
            .lc-letra:has(input:checked){transform:translateY(-3px) scale(1.08);z-index:1}
            .lc-letra:has(input:checked) img{border-color:var(--primary,#B6FF00);border-width:3px;box-shadow:0 10px 18px rgba(0,0,0,.6)}
            .lc-letra:has(input:checked)::before{content:"\\2713";position:absolute;top:-7px;right:-7px;z-index:4;width:20px;height:20px;border-radius:50%;
                display:grid;place-items:center;background:var(--primary,#B6FF00);color:#000;font:900 12px/1 system-ui;box-shadow:0 2px 6px rgba(0,0,0,.6);
                animation:lc-pop .4s cubic-bezier(.23,1,.32,1)}
            .lc-letra:has(input:checked)::after{animation:lc-brillo .75s ease-out 1 both;opacity:1}
            .lc-letra input:focus-visible+img{outline:2px solid #fff;outline-offset:3px}
            .lc-letra.lc-ocupada{cursor:not-allowed}
            .lc-letra.lc-ocupada img{filter:grayscale(1) brightness(.5);box-shadow:none;border-color:rgba(255,255,255,.06)}
            .lc-letra.lc-ocupada::before{content:"\\2715";position:absolute;inset:0;z-index:4;display:grid;place-items:center;color:#fff;font:900 20px/1 system-ui;opacity:.85}
            .lc-nota{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 14px;font-size:.75rem;opacity:.85}
            .lc-nota span{opacity:.7}
            .lc-cuenta{padding:3px 10px;border-radius:999px;border:1px solid color-mix(in srgb,var(--primary,#B6FF00) 50%,transparent);color:var(--primary,#B6FF00);white-space:nowrap;font-weight:700}
            .lc-cuenta.lc-pop{animation:lc-pop .35s ease-out}
            @media (prefers-reduced-motion:no-preference){.lc-letra{animation:lc-entra .45s cubic-bezier(.23,1,.32,1) both;animation-delay:calc(var(--i,0)*18ms)}}
            @media (prefers-reduced-motion:reduce){.lc-letra,.lc-letra *,.lc-letra::before,.lc-letra::after{transition:none!important;animation:none!important}}`;
        document.head.appendChild(e);
        // Contador «N letras elegidas» que se anima al marcar
        document.addEventListener('change', ev => {
            const i = ev.target.closest && ev.target.closest('.lc-letra input'); if (!i) return;
            const g = i.closest('[data-letras]'), c = g.nextElementSibling?.querySelector('[data-cuenta]'); if (!c) return;
            const v = [...g.querySelectorAll('input:checked')].map(x => x.value);
            c.textContent = !v.length ? 'Ninguna elegida' : i.type === 'radio' ? 'Letra ' + v[0] : v.length + (v.length === 1 ? ' letra elegida' : ' letras elegidas');
            c.classList.remove('lc-pop'); void c.offsetWidth; c.classList.add('lc-pop');
        });
    }
    function letrasHtml({ marcadas = '', ocupadas = '', unica = false, nombre = 'lcLetra', etiqueta = 'Letras del equipo' } = {}) {
        const n = [...marcadas].length;
        return `<fieldset data-letras class="lc-rejilla"><legend style="position:absolute;left:-9999px">${etiqueta}</legend>
            ${[...ABC].map((l, k) => { const oc = ocupadas.includes(l);
                return `<label class="lc-letra${oc ? ' lc-ocupada' : ''}" style="--i:${k}" title="${oc ? 'Letra ocupada por otro equipo' : 'Letra ' + l}"><input type="${unica ? 'radio' : 'checkbox'}" name="${nombre}" value="${l}" ${oc ? 'disabled' : ''} ${marcadas.includes(l) ? 'checked' : ''}><img src="/imagenes/letras/${l.toLowerCase()}.png" alt="Letra ${l}" width="52" height="52" loading="lazy"></label>`; }).join('')}
            </fieldset><div class="lc-nota"><span>Las letras tachadas ya las tomó otro equipo en este cupo.</span><b class="lc-cuenta" data-cuenta aria-live="polite">${n ? n + (n === 1 ? ' letra elegida' : ' letras elegidas') : 'Ninguna elegida'}</b></div>`;
    }

    const elegidas = d => [...d.querySelectorAll('[data-letras] input:checked')].map(i => i.value).join('');

    /* Letras que ya tienen otros equipos en ese cupo; sin cupo o sin sql/262 no hay ninguna marcada */
    async function ocupadasDe(datos) {
        if (!datos.p_programado) return '';
        try { return String((await rpc('cupo_letras_ocupadas', { p_portal: datos.p_portal, p_programado: datos.p_programado, p_equipo: datos.p_equipo })) || ''); }
        catch (_) { return ''; }
    }

    function alGuardar(d, accion) {
        const boton = d.querySelector('[data-guardar]'), aviso = d.querySelector('[data-aviso]');
        boton.addEventListener('click', async () => {
            boton.disabled = true; aviso.textContent = 'Guardando…';
            try { await accion(); } catch (x) { aviso.textContent = x.message; boton.disabled = false; }
        });
    }

    /* Cupos con el pedido de logo activado. Sin sql/218 o si falla: ninguno */
    const leerActivos = async portal => ((await rpc('cupo_logo_activos', { p_portal: portal })) || []).map(String);
    let cache = null;
    const activos = portal => cache || (cache = leerActivos(portal).catch(() => []));

    /* Panel: botón por cupo para activar o quitar el pedido */
    /* Staff: aparta las letras de un equipo asegurado (cupo de staff / VIP) antes de enviar el enlace público */
    async function letrasStaff(portal, programado, equipo) {
        const T = P().sesion()?.token;
        let actual = { letras: '', extra: '' };
        try { actual = (await rpc('admin_cupo_letras_equipo', { p_token: T, p_portal: portal, p_programado: programado, p_equipo: equipo })) || actual; } catch (_) { /* sin sql/264 */ }
        const ocupadas = await ocupadasDe({ p_portal: portal, p_programado: programado, p_equipo: equipo });
        const d = dialogo(`<h3 style="margin:0 0 6px">Letras de ${esc(equipo)}</h3>
            <p style="margin:0 0 14px;opacity:.8">Quedan apartadas: otros equipos ya no podrán elegirlas.</p>
            <p style="margin:0 0 6px">Letras del equipo</p>${letrasHtml({ marcadas: actual.letras, ocupadas, nombre: 'lcLetra' })}
            <p style="margin:0 0 6px">Letra adicional</p>${letrasHtml({ marcadas: actual.extra, ocupadas, unica: true, nombre: 'lcExtra', etiqueta: 'Letra adicional del equipo' })}
            ${avisoHtml}${botones('Cerrar', 'Guardar')}`);
        if (!d) return;
        alGuardar(d, async () => {
            const letras = [...d.querySelectorAll('input[name=lcLetra]:checked')].map(i => i.value).join('');
            const extra = d.querySelector('input[name=lcExtra]:checked')?.value || '';
            await rpc('admin_cupo_letras_staff', { p_token: T, p_portal: portal, p_programado: programado, p_equipo: equipo, p_letras: letras, p_extra: extra });
            d.querySelector('[data-aviso]').textContent = '✔ Letras apartadas.';
            setTimeout(() => d.close(), 700);
        });
    }

    async function admin(portal, caja) {
        let encendidos;
        try { encendidos = await leerActivos(portal); } catch (_) { return; } // sin sql/218 no hay botón
        caja.querySelectorAll('[data-wa]').forEach(w => {
            const id = w.dataset.wa;
            if (w.parentElement.querySelector('[data-pide-logo]')) return;
            const b = document.createElement('button');
            let activo = encendidos.includes(id);
            const pintar = () => { b.textContent = activo ? 'Logo: sí' : 'Logo: no'; b.setAttribute('aria-pressed', String(activo)); };
            b.type = 'button'; b.className = 'btn-mini'; b.dataset.pideLogo = id;
            b.title = 'Pedir logo y letras en este cupo'; pintar();
            // equipos de staff / VIP asegurados: botón para apartarles las letras
            const tarjeta = w.closest('article');
            const pintarStaff = () => {
                if (!tarjeta) return;
                tarjeta.querySelectorAll('[data-letras-staff]').forEach(x => x.remove());
                tarjeta.querySelectorAll('.cupo-eq[data-lt]').forEach(x => delete x.dataset.lt);
                if (!activo) return;
                tarjeta.querySelectorAll('.cupo-eq.staff').forEach(sp => {
                    sp.dataset.lt = '1';
                    const nombre = (sp.firstChild?.textContent || '').trim();
                    const l = document.createElement('button');
                    l.type = 'button'; l.className = 'cupo-x'; l.dataset.letrasStaff = id; l.title = 'Apartar letras de ' + nombre;
                    l.setAttribute('aria-label', l.title); l.textContent = 'Aa'; l.style.cssText = 'color:var(--primary,#B6FF00);font-size:.75rem;font-weight:700;padding:0 4px;margin-left:4px';
                    l.addEventListener('click', () => letrasStaff(portal, Number(id), nombre));
                    sp.appendChild(l);
                });
            };
            pintarStaff();
            b.addEventListener('click', async () => {
                b.disabled = true;
                try {
                    await rpc('admin_cupo_logo_activar', { p_token: P().sesion().token, p_portal: portal, p_programado: Number(id), p_activo: !activo });
                    activo = !activo; pintar(); pintarStaff();
                } catch (x) { alert(x.message); }
                b.disabled = false;
            });
            w.before(b);
        });
    }

    /* «Incluir logo» dentro del formulario de inscripción; null si ese cupo no lo pide */
    async function campo(portal, programado) {
        if (!(await activos(portal)).includes(String(programado))) return null;
        let archivo = null, extra = '';
        const ocupadas = await ocupadasDe({ p_portal: portal, p_programado: programado });
        return {
            html: `<div class="form-group"><label>Logo del equipo <b style="color:#FFE38A">(obligatorio)</b> <span style="font-weight:400;font-size:.75rem;opacity:.6">mejor sin fondo</span></label><input type="file" data-logo-cupo required accept="${TIPOS}" style="width:100%;min-height:44px"></div>
                <div class="form-group"><label>Letra adicional <b style="color:#FFE38A">(obligatoria)</b></label>${letrasHtml({ ocupadas, unica: true, nombre: 'lcExtra', etiqueta: 'Letra adicional del equipo' })}</div>`,
            escuchar() {
                const m = document;
                m.querySelector('[data-logo-cupo]')?.addEventListener('change', e => { archivo = e.target.files[0] || null; });
                m.querySelectorAll('input[name=lcExtra]').forEach(i => i.addEventListener('change', () => { extra = i.value; }));
            },
            archivo: () => archivo,
            extra: () => extra,
            // texto de lo que falta; vacío si ya está todo
            falta: () => !archivo ? 'El logo del equipo es obligatorio para este cupo.' : !extra ? 'Elige la letra adicional de tu equipo.' : '',
        };
    }

    async function confirmarLetras(datos, letras) {
        const texto = [...letras].join(' · ');
        const ocupadas = await ocupadasDe(datos);
        const d = dialogo(`<h3 style="margin:0 0 6px">Confirma tus letras</h3>
            <p style="margin:0 0 14px">Tenemos registrado: <b>${esc(texto)}</b></p>
            <div data-editar></div>${avisoHtml}${botones('Sí, son estas', 'Cambiar')}`);
        if (!d) return Promise.resolve();
        const boton = d.querySelector('[data-guardar]');
        boton.addEventListener('click', () => {
            d.querySelector('[data-editar]').innerHTML = letrasHtml({ marcadas: letras, ocupadas });
            const nuevo = boton.cloneNode(); nuevo.textContent = 'Guardar'; boton.replaceWith(nuevo);
            d.querySelector('[type=submit]').textContent = 'Cancelar';
            alGuardar(d, async () => {
                const l = elegidas(d);
                if (!l) throw new Error('Marca al menos una letra.');
                await rpc('cupo_logo_letras', datos, { p_letras: l }); d.close();
            });
        }, { once: true });
        return d.cerrado;
    }

    /* Tras sacar el cupo. Devuelve el texto que se añade al aviso de inscripción */
    async function despues({ archivo, extra, ...cupo }) {
        const datos = claves(cupo);
        let nota = '';
        if (extra) {
            try { await rpc('cupo_logo_extra', datos, { p_letra: extra }); nota += `<p>Tu letra adicional: <b>${esc(extra)}</b>.</p>`; }
            catch (x) { nota += `<p>La letra adicional no se guardó: ${esc(x.message)}</p><p><button type="button" class="btn-access" data-sube-logo style="min-height:44px;margin-top:6px">Elegir otra letra</button></p>`; }
        }
        if (archivo) {
            const espera = document.createElement('div');
            espera.className = 'pg-modal pg-enviando'; espera.setAttribute('role', 'status');
            espera.style.cssText = 'position:fixed;inset:0;z-index:2300;display:grid;place-content:center;gap:14px;text-align:center;background:rgba(0,0,0,.78);color:#fff;font-weight:600';
            espera.innerHTML = '<i aria-hidden="true"></i>Guardando tu logo...';
            document.body.appendChild(espera);
            try { await subir(datos, archivo); nota += '<p>Tu logo quedó guardado.</p>'; }
            catch (x) { nota += `<p>El logo no se subió: ${esc(x.message)} </p><p><button type="button" class="btn-access" data-sube-logo style="min-height:44px;margin-top:6px">Volver a subir el logo</button></p>`; }
            finally { espera.remove(); }
        }
        let letras = '';
        try { letras = (await rpc('cupo_logo_estado', datos))?.letras || ''; } catch (_) { /* sin letras que confirmar */ }
        if (letras) await confirmarLetras(datos, letras);
        else if (archivo) nota += '<p>Falta marcar las letras de tu logo para la transmisión.</p><p><button type="button" class="btn-access" data-sube-logo style="min-height:44px;margin-top:6px">Marcar mis letras</button></p>';
        return nota;
    }

    /* Enlace «Sube tu logo»: para quien ya tiene cupo de los últimos 30 días */
    function abrir(portal) {
        const entrada = 'width:100%;min-height:44px;margin:4px 0 12px;padding:0 12px;background:#0E1013;color:inherit;border:1px solid #2A2F37;border-radius:6px';
        const d = dialogo(`<h3 style="margin:0 0 6px">Sube tu logo</h3>
            <p style="margin:0 0 14px;opacity:.8">Usa el mismo nombre de equipo y WhatsApp con los que sacaste tu cupo.</p>
            <label>Nombre del equipo<input data-equipo maxlength="60" style="${entrada}"></label>
            <label>WhatsApp con indicativo<input data-tel inputmode="tel" maxlength="20" placeholder="+57 3001234567" style="${entrada}"></label>
            <p style="margin:0 0 6px">Letras de tu equipo</p>${letrasHtml({ nombre: 'lcLetra' })}
            <p style="margin:0 0 6px">Letra adicional</p>${letrasHtml({ unica: true, nombre: 'lcExtra', etiqueta: 'Letra adicional del equipo' })}
            <label style="display:block;margin-bottom:4px" for="lcArchivo">Logo del equipo, obligatorio (mejor sin fondo)</label>
            <input id="lcArchivo" type="file" accept="${TIPOS}" style="width:100%;min-height:44px">
            ${avisoHtml}${botones('Cerrar', 'Guardar')}`);
        if (!d) return;
        alGuardar(d, async () => {
            const equipo = d.querySelector('[data-equipo]').value.trim(), telefono = d.querySelector('[data-tel]').value.trim();
            const letras = [...d.querySelectorAll('input[name=lcLetra]:checked')].map(i => i.value).join('');
            const extra = d.querySelector('input[name=lcExtra]:checked')?.value || '', archivo = d.querySelector('#lcArchivo').files[0];
            if (!equipo || telefono.replace(/\D/g, '').length < 6) throw new Error('Completa el nombre del equipo y tu WhatsApp.');
            if (!letras) throw new Error('Marca las letras de tu equipo.');
            if (!extra) throw new Error('Elige la letra adicional.');
            if (!archivo) throw new Error('El logo es obligatorio.');
            const datos = claves({ portal, programado: null, equipo, telefono });
            await rpc('cupo_logo_letras', datos, { p_letras: letras });
            await rpc('cupo_logo_extra', datos, { p_letra: extra });
            await subir(datos, archivo);
            d.querySelector('form').innerHTML = `<h3 style="margin:0 0 6px">¡Listo!</h3><p>El logo y las letras de <b>${esc(equipo)}</b> quedaron guardados.</p><button type="submit" class="btn-access" style="min-height:44px">Cerrar</button>`;
        });
    }

    window.PumasLogoCupo = { admin, campo, despues, abrir };
    document.addEventListener('click', e => { if (e.target.closest('[data-sube-logo]')) abrir(P().portal); });
    const caja = document.querySelector('[data-sube-caja]');
    // ?logo=1 sigue abriendo «Sube tu logo» aunque la página ya no muestre el botón
    if (caja || new URLSearchParams(location.search).has('logo')) activos(P().portal).then(lista => {
        if (caja) caja.hidden = !lista.length;
        if (lista.length && new URLSearchParams(location.search).has('logo')) abrir(P().portal);
    });
})();
