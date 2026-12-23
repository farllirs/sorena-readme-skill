// Enjambre de puntas de cursor que siguen al puntero o al dedo. Quieto hasta que hay interacción.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('[data-enjambre]').forEach(c => {
    const g = c.getContext('2d'); c.width = c.clientWidth; c.height = c.clientHeight;
    const color = getComputedStyle(c).color;
    const p = Array.from({ length: 40 }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height, k: .02 + Math.random() * .08 }));
    let meta = null, cuadro = 0;
    const pintar = () => { g.clearRect(0, 0, c.width, c.height); g.fillStyle = color; let lejos = false;
      p.forEach((q, i) => { if (meta) { const tx = meta.x + Math.cos(i) * (20 + i), ty = meta.y + Math.sin(i) * (20 + i);
          q.x += (tx - q.x) * q.k; q.y += (ty - q.y) * q.k; lejos ||= Math.abs(tx - q.x) + Math.abs(ty - q.y) > 1; }
        g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + 9, q.y + 5); g.lineTo(q.x + 3, q.y + 10); g.fill(); });
      cuadro = lejos ? requestAnimationFrame(pintar) : 0; };
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); meta = { x: e.clientX - r.left, y: e.clientY - r.top }; cuadro ||= requestAnimationFrame(pintar); });
    pintar();
  });
})();
