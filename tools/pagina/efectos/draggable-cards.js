// Arrastre con dedo, mouse o flechas del teclado.
(() => document.querySelectorAll('[data-arrastrables] > *').forEach(c => {
  let x = 0, y = 0, o = null; const poner = () => { c.style.translate = `${x}px ${y}px`; };
  c.addEventListener('pointerdown', e => { o = [e.clientX - x, e.clientY - y]; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (o) { x = e.clientX - o[0]; y = e.clientY - o[1]; poner(); } });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { o = null; });
  c.addEventListener('keydown', e => { const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
    if (d) { e.preventDefault(); x += d[0]; y += d[1]; poner(); } });
}))();
