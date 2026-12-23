(() => document.querySelectorAll('[data-skeleton]').forEach(c => {
  const i = c.querySelector('img'); if (!i || i.complete) return;
  c.classList.add('cargando'); const fin = () => c.classList.remove('cargando');
  i.addEventListener('load', fin); i.addEventListener('error', fin);
}))();
