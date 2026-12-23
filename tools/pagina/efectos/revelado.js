// Aparición por scroll. Sin JavaScript o con movimiento reducido, todo se ve normal.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('oculto'); o.unobserve(e.target); } }));
  document.querySelectorAll('[data-revelar]').forEach(el => { el.classList.add('oculto'); o.observe(el); });
})();
