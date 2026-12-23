// Marcado y estilos de los efectos que necesitan su propio bloque. El JavaScript está en efectos/.
export const BLOQUES = {
  'skeleton': { titulo: 'Cargando contenido', html: '<div class="esqueleto" data-skeleton><img src="img/captura.jpg" alt="Captura"></div>',
    css: '.esqueleto.cargando{min-height:12rem;background:linear-gradient(100deg,#8883 40%,#8886 50%,#8883 60%) 0 0/300% 100%;animation:brillo 1.4s linear infinite}.esqueleto.cargando img{opacity:0}@keyframes brillo{from{background-position:100% 0}to{background-position:-50% 0}}' },
  'logo-trazo': { titulo: 'Logo', html: '<svg class="trazo" viewBox="0 0 100 100" width="160" role="img" aria-label="Logo de ejemplo"><path pathLength="1" d="M50 8 92 88H8Z"/></svg>',
    css: '.trazo path{fill:none;stroke:var(--acento);stroke-width:3;stroke-dasharray:1;animation:trazar 1.6s cubic-bezier(.22,1,.36,1) both}@keyframes trazar{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}' },
  'ink-fill': { titulo: 'Tinta', html: '<p class="tinta" tabindex="0">Tinta que llena</p>',
    css: '.tinta{font-size:clamp(2rem,9vw,4rem);font-weight:800;color:transparent;background:linear-gradient(var(--acento) 0 0) 0 100%/100% 0 no-repeat,linear-gradient(#8886 0 0);-webkit-background-clip:text;background-clip:text;transition:background-size .5s}.tinta:hover,.tinta:focus{background-size:100% 100%,auto}' },
  'pinned-scroll': { titulo: 'Sección fija', html: '<div class="fijo"><h3>Se queda</h3><div><p>Paso uno.</p><p>Paso dos.</p><p>Paso tres.</p></div></div>',
    css: '.fijo{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.fijo h3{position:sticky;top:2rem;align-self:start}.fijo p{min-height:50vh}' },
  'draggable-cards': { titulo: 'Cartas', html: '<div class="cartas" data-arrastrables><div class="carta" tabindex="0">Uno</div><div class="carta" tabindex="0">Dos</div><div class="carta" tabindex="0">Tres</div></div>',
    css: '.cartas{display:flex;flex-wrap:wrap;gap:1rem}.carta{padding:2rem;border:1px solid var(--acento);background:var(--fondo);cursor:grab;touch-action:none;user-select:none}' },
  'gooey-blob': { titulo: 'Mancha líquida', html: '<svg width="0" height="0" aria-hidden="true"><filter id="goo"><feGaussianBlur stdDeviation="10"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 20 -9"/></filter></svg><div class="mancha" aria-hidden="true"><i></i><i></i></div>',
    css: '.mancha{position:relative;height:160px;filter:url(#goo)}.mancha i{position:absolute;left:20px;top:30px;width:100px;height:100px;border-radius:50%;background:var(--acento)}.mancha i+i{animation:flotar 4s ease-in-out infinite alternate}@keyframes flotar{to{translate:120px 0}}' },
  'cursor-swarm': { titulo: 'Enjambre', html: '<canvas class="enjambre" data-enjambre aria-hidden="true"></canvas>', css: '.enjambre{width:100%;height:260px;color:var(--acento);touch-action:pan-y}' },
  'top-bar': {}, 'optimistic': { titulo: 'Acción inmediata', html: '<button type="button" data-optimista aria-pressed="false">Me gusta</button> <span role="status"></span>' },
};
