/*! © PROYECTN. Código propietario, no se permite copiarlo ni reproducirlo. */
// Aviso de mantenimiento de las páginas de administración. Va primero en el <head>:
// detiene la carga para que no corra ningún script del panel. Quitar al terminar el traslado.
window.stop();
document.documentElement.innerHTML = '<head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>Administrador en mantenimiento · Pumas Gaming</title>'
    + '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#0b0d10;'
    + 'color:#f4f4f5;font:16px/1.6 system-ui,sans-serif;text-align:center}h1{font-size:1.6rem;margin:0 0 12px}'
    + 'p{max-width:46ch;margin:0 auto 20px;color:#b6b8be}a{color:#ffc400}</style></head><body><main>'
    + '<h1>Administrador en mantenimiento</h1>'
    + '<p>Estamos trasladando el administrador de Pumas Gaming. Mientras tanto no se puede ingresar. '
    + 'La página pública sigue funcionando.</p><a href="/">Volver al inicio</a></main></body>';
