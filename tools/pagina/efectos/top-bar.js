// Barra superior mientras termina de cargar la página y al pasar a otra.
(() => {
  const b = document.createElement('div'); b.setAttribute('aria-hidden', 'true');
  b.style.cssText = 'position:fixed;top:0;left:0;height:3px;width:0;background:var(--acento);z-index:9;transition:width .4s,opacity .3s';
  document.body.append(b);
  const ir = w => { b.style.opacity = 1; b.style.width = w; };
  const fin = () => { ir('100%'); setTimeout(() => { b.style.opacity = 0; }, 400); };
  if (document.readyState === 'complete') fin(); else { ir('70%'); addEventListener('load', fin); }
  addEventListener('beforeunload', () => ir('80%'));
  addEventListener('pageshow', e => { if (e.persisted) fin(); });
})();
