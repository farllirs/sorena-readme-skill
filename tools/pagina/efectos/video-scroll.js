// El scroll recorre el video. Con movimiento reducido queda con sus controles normales.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('[data-video-scroll] video').forEach(v => {
    v.controls = false; v.pause(); let pendiente = false;
    const mover = () => { pendiente = false; const r = v.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight + r.height)));
      if (v.duration) v.currentTime = p * v.duration; };
    addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(mover); } }, { passive: true });
    v.addEventListener('loadedmetadata', mover);
  });
})();
