// Tarjeta 3D que sigue al puntero (CSS 3D, sin librerías).
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('[data-inclinar]').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect();
      el.style.transform = `perspective(800px) rotateY(${((e.clientX - r.left) / r.width - .5) * 12}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 12}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
})();
