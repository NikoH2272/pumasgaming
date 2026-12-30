/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
/* Letras del Formato Especial: el mismo selector animado de Cupos (dos letras o «Tenemos todas»). */
(function () {
    'use strict';
    const caja = document.getElementById('fiLetras');
    if (!caja) return;
    const css = document.createElement('style');
    css.textContent = `@keyframes lc-pop{0%{transform:scale(1)}40%{transform:scale(1.22)}100%{transform:scale(1)}}
        @keyframes lc-brillo{from{background-position:130% 0}to{background-position:-100% 0}}
        @keyframes lc-entra{from{opacity:0;transform:translateY(14px)}}
        .lc-todas.lc-todas{display:flex;align-items:center;gap:10px;min-height:44px;margin:0 0 10px;padding:0 14px;border-radius:10px;cursor:pointer;font-weight:700;
            border:1px solid color-mix(in srgb,var(--primary,#B6FF00) 45%,transparent);transition:background-color .2s}
        .lc-todas input{flex:none;width:20px;height:20px;margin:0;accent-color:var(--primary,#B6FF00)}
        .lc-todas:has(input:checked){background:color-mix(in srgb,var(--primary,#B6FF00) 18%,transparent)}
        .lc-rejilla:disabled{opacity:.35;pointer-events:none}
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
        @media (prefers-reduced-motion:reduce){.lc-letra,.lc-letra *,.lc-letra::before,.lc-letra::after{transition:none!important;animation:none!important}}
        [data-dos]{--primary:var(--oro,#B6FF00)}
        .fi-letras-caja>p{margin:16px 0 8px}
        /* la página estira labels e inputs: aquí no */
        [data-dos][data-dos] label.lc-letra{margin:0;padding:0}
        [data-dos][data-dos] label.lc-todas{display:flex;margin:0 0 10px}
        [data-dos][data-dos] label.lc-letra input{position:absolute;width:100%;height:100%;min-height:0;padding:0;border:0;opacity:0}
        [data-dos][data-dos] label.lc-todas input{width:20px;height:20px;min-height:0;padding:0}
        [data-dos] .lc-rejilla{min-width:0;border:0;padding:8px 4px 0}`;
    document.head.appendChild(css);
    caja.setAttribute('data-dos', '');
    caja.innerHTML = `<label class="lc-todas"><input type="checkbox" data-todas><span>Tenemos todas</span></label>
        <fieldset class="lc-rejilla" aria-label="Marca 2 letras de tu equipo">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l, k) =>
            `<label class="lc-letra" style="--i:${k}" title="Letra ${l}"><input type="checkbox" name="fiLetra" value="${l}"><img src="/imagenes/letras/${l.toLowerCase()}.png" alt="Letra ${l}" width="52" height="52" loading="lazy"></label>`).join('')}</fieldset>
        <div class="lc-nota"><span>Marca 2 letras</span><b class="lc-cuenta" aria-live="polite">Ninguna elegida</b></div>`;
    const todas = caja.querySelector('[data-todas]'), rejilla = caja.querySelector('.lc-rejilla'), cuenta = caja.querySelector('.lc-cuenta');
    const marcadas = () => [...rejilla.querySelectorAll('input:checked')];
    function contar(texto) {
        cuenta.textContent = texto;
        cuenta.classList.remove('lc-pop'); void cuenta.offsetWidth; cuenta.classList.add('lc-pop');
    }
    caja.addEventListener('change', e => {
        if (e.target === todas) {
            rejilla.disabled = todas.checked;
            if (todas.checked) marcadas().forEach(i => { i.checked = false; });
            return contar(todas.checked ? 'Todas' : 'Ninguna elegida');
        }
        if (marcadas().length > 2) { e.target.checked = false; return contar('Máximo 2 letras'); }
        const n = marcadas().length;
        contar(n ? n + (n === 1 ? ' letra elegida' : ' letras elegidas') : 'Ninguna elegida');
    });
    window.FormatoLetras = { valor: () => todas.checked ? '*' : marcadas().map(i => i.value).join('') };
})();
