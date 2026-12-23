// Antes/después: un control deslizante nativo, usable con dedo y teclado. Sin JavaScript se ven las dos imágenes.
(() => {
  document.querySelectorAll('[data-comparar]').forEach(c => {
    const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = 50; r.setAttribute('aria-label', 'Comparar antes y después');
    r.oninput = () => c.style.setProperty('--corte', r.value + '%');
    c.classList.add('activo'); c.append(r);
  });
})();
