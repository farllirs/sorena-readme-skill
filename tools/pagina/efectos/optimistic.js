// La interfaz cambia al instante; si guardar falla, se revierte y se avisa. Define window.guardar con la petición real.
(() => document.querySelectorAll('[data-optimista]').forEach(b => b.addEventListener('click', async () => {
  const antes = b.getAttribute('aria-pressed') === 'true', aviso = b.nextElementSibling;
  b.setAttribute('aria-pressed', !antes); b.disabled = true; aviso.textContent = '';
  try { if (!window.guardar) throw new Error('sin servidor'); await window.guardar(!antes); }
  catch { b.setAttribute('aria-pressed', antes); aviso.textContent = 'No se pudo guardar.'; }
  finally { b.disabled = false; }
})))();
