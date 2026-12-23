// Vista «Web y multimedia»: páginas en un origen aparte, medios reproducibles y recarga al cambiar archivos.
(() => {
  const $ = s => document.querySelector(s);
  let datos = null, ultima = null;
  const url = r => datos.origenSitio + '/' + r.split('/').map(encodeURIComponent).join('/');
  const el = (t, props) => Object.assign(document.createElement(t), props);
  function mostrarPagina() {
    const destino = $('#sitio-pagina').value;
    $('#sitio-marco').hidden = !destino;
    if (destino) $('#sitio-marco').src = destino;
  }
  async function cargar() {
    datos = await (await fetch('/api/sitio')).json();
    const sel = $('#sitio-pagina'), elegida = sel.value;
    sel.textContent = '';
    if (datos.web) sel.append(el('option', { value: datos.web, textContent: 'Servidor de desarrollo' }));
    for (const m of datos.medios.filter(m => m.tipo === 'pagina')) sel.append(el('option', { value: url(m.ruta), textContent: m.ruta }));
    if ([...sel.options].some(o => o.value === elegida)) sel.value = elegida;
    $('#sitio-vacio').hidden = sel.options.length > 0;
    const lista = $('#sitio-medios'); lista.textContent = '';
    for (const m of datos.medios.filter(m => m.tipo !== 'pagina')) {
      const f = el('figure', { className: 'medio' });
      const v = el({ imagen: 'img', video: 'video', audio: 'audio' }[m.tipo], { src: url(m.ruta) + '?v=' + ultima });
      if (m.tipo === 'imagen') { v.alt = m.ruta; v.loading = 'lazy'; } else { v.controls = true; v.preload = 'metadata'; }
      f.append(v, el('figcaption', { textContent: m.ruta + (m.enlazado ? ' · en el README' : '') }));
      lista.append(f);
    }
    mostrarPagina();
  }
  async function vigilar() {
    try {
      const { firma } = await (await fetch('/api/firma')).json();
      if (firma !== ultima) {
        const primera = ultima === null; ultima = firma;
        if ($('#vista').value === 'sitio') await cargar();
        if (!primera) $('#recargar').click();
      }
    } catch { /* servidor detenido: se reintenta */ }
    setTimeout(vigilar, 1000);
  }
  function alternar() {
    const activa = $('#vista').value === 'sitio';
    $('#vista-sitio').hidden = !activa;
    if (activa) { $('#vista-repo').hidden = true; $('#vista-perfil').hidden = true; cargar(); }
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('#vista').addEventListener('change', alternar);
    $('#sitio-pagina').addEventListener('change', mostrarPagina);
    $('#sitio-tamano').addEventListener('change', () => { $('#sitio-marco').style.width = $('#sitio-tamano').value; });
    vigilar();
  });
})();
