// SORENA — vista previa local. Solo lectura: pide datos al servidor y pinta la interfaz.
const $ = s => document.querySelector(s);
const estado = { datos: null, mtime: null, vigilando: false, iniciado: false, motor: null, enlaces: null, consulta: '', ultimaBusqueda: 0 };

const vista = () => $('#vista').value;
const contenedor = () => vista() === 'perfil' ? $('#readme-perfil') : $('#readme');

function iniciales(texto) {
  return String(texto || '?').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || '?';
}

function urlArchivo(ruta) {
  return '/archivo/' + String(ruta).split('/').map(encodeURIComponent).join('/');
}

async function pedir(url) {
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  const dato = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(dato.error || `Error ${r.status}`);
  return dato;
}

function estadoTexto(texto) {
  const el = $('#estado-preview');
  if (el) el.textContent = texto;
}

function aplicarMarca(d) {
  const img = $('#logo-repo');
  const fallback = $('#icono-repo');
  const ruta = d.marca && (d.marca.icono || d.marca.logo);
  if (!ruta) {
    img.hidden = true; img.removeAttribute('src');
    fallback.hidden = false;
    return;
  }
  img.onload = () => { img.hidden = false; fallback.hidden = true; };
  img.onerror = () => { img.hidden = true; fallback.hidden = false; };
  img.src = urlArchivo(ruta);
}

function aplicarDatos(d) {
  estado.datos = d;
  document.title = `Vista previa — ${d.nombre || 'SORENA'}`;
  $('#propietario').textContent = d.usuario;
  $('#nombre-repo').textContent = d.nombre;
  $('#titulo-readme').textContent = `README · ${d.readme}`;
  $('#perfil-nombre').textContent = d.usuario;
  $('#perfil-repo').textContent = `${d.usuario}/${d.usuario}`;
  $('#titulo-perfil').textContent = `${d.usuario}/${d.usuario}`;
  $('#avatar').textContent = iniciales(d.usuario);
  const ver = $('#version-preview');
  if (d.version) { ver.textContent = `vista previa v${d.version}`; ver.hidden = false; }
  pintarEnlaces(d.enlaces || {});
  aplicarMarca(d);
  pintarArchivos(d.estructura);
  pintarProblemas(d.problemas);
  pintarAuditoria(d.auditoria);
}

function pintarEnlaces(e) {
  estado.enlaces = e || {};
  const enlaceRepo = $('#enlace-repo');
  const verRepo = $('#version-repo');
  const lista = $('#enlaces');
  const nota = $('#enlaces-nota');
  lista.textContent = '';
  const filas = [];
  if (e.repositorio) {
    filas.push(['Repositorio', 'Código y archivos del proyecto', e.repositorio]);
    enlaceRepo.href = e.repositorio;
    enlaceRepo.target = '_blank';
    enlaceRepo.rel = 'noopener noreferrer';
    enlaceRepo.title = `Abrir ${e.repositorio}`;
  } else {
    enlaceRepo.removeAttribute('href');
    enlaceRepo.removeAttribute('target');
    enlaceRepo.removeAttribute('rel');
    enlaceRepo.title = 'El manifiesto no declara URL de repositorio';
  }
  if (e.ultimaVersion) filas.push(['Última versión', 'Página de la última publicación', e.ultimaVersion]);
  if (e.versionTag && e.versionTag !== e.ultimaVersion) filas.push([`Versión ${e.version || ''}`.trim(), 'Etiqueta de esta versión', e.versionTag]);
  else if (!e.ultimaVersion && e.releases) filas.push(['Publicaciones', 'Versiones publicadas', e.releases]);
  if (e.issues) filas.push(['Incidencias', 'Errores y peticiones', e.issues]);
  if (e.web) filas.push(['Sitio web', 'Página del proyecto', e.web]);

  if (e.version) {
    const v = String(e.version);
    verRepo.textContent = /^v/i.test(v) ? v : `v${v}`;
    const destino = e.versionTag || e.ultimaVersion || e.releases;
    if (destino) {
      verRepo.href = destino;
      verRepo.title = `Abrir ${destino}`;
    } else {
      verRepo.removeAttribute('href');
      verRepo.title = 'Versión declarada en el manifiesto';
    }
    verRepo.hidden = false;
  } else {
    verRepo.hidden = true;
  }

  if (!filas.length) {
    const li = document.createElement('li');
    li.className = 'vacia';
    li.textContent = 'Sin enlaces declarados en el manifiesto.';
    lista.append(li);
  }
  for (const [titulo, desc, url] of filas) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = titulo;
    const sub = document.createElement('span');
    sub.className = 'enlace-desc';
    sub.textContent = desc;
    li.append(a, sub);
    lista.append(li);
  }
  if (nota) {
    nota.textContent = e.repositorio
      ? `Según el manifiesto del proyecto${e.proveedor ? ` (${e.proveedor})` : ''}.`
      : 'Repositorio sin URL en el manifiesto; no se inventa.';
  }
}

function pintarMotor(m) {
  estado.motor = m;
  const sel = $('#motor-receta');
  const estadoEl = $('#motor-estado');
  const comando = $('#motor-comando');
  const nota = $('#motor-nota');
  if (!m) {
    estadoEl.textContent = 'No se pudo consultar el motor.';
    return;
  }
  estadoEl.textContent = m.disponible
    ? `Minasuki Render ${m.motor && m.motor.version ? 'v' + m.motor.version : ''} detectado (${m.motor && m.motor.via ? m.motor.via : 'ruta del sistema'}).`
    : 'Minasuki Render no detectado. Las tarjetas SVG nativas funcionan sin motor.';
  const porId = new Map((m.sugerencias || []).map(s => [s.id, s]));
  const actualizar = () => {
    const s = porId.get(sel.value);
    if (!s) { comando.textContent = '—'; nota.textContent = m.aviso || ''; return; }
    comando.textContent = s.comando;
    const partes = [s.descripcion];
    if (s.requiereMotor && !m.disponible) partes.push('Requiere Minasuki Render: indica --motor <ruta|paquete> o define SORENA_MOTOR.');
    else if (s.requiereMotor) partes.push('Se genera con Minasuki Render y permiso expreso.');
    nota.textContent = partes.join(' ');
  };
  sel.onchange = actualizar;
  actualizar();
  if (m.aviso) nota.title = m.aviso;
}

async function cargarMotor() {
  try { pintarMotor(await pedir('/api/motor')); }
  catch (e) {
    const el = $('#motor-estado');
    if (el) el.textContent = `No se pudo consultar el motor: ${e.message}`;
  }
}

function cambiarAVistaRepo() {
  if (vista() === 'repo') return;
  $('#vista').value = 'repo';
  $('#vista-repo').hidden = false;
  $('#vista-perfil').hidden = true;
}

function limpiarBusqueda() {
  estado.consulta = '';
  const lista = $('#resultados');
  lista.textContent = '';
  const nota = $('#buscar-estado');
  if (nota) nota.textContent = 'Escribe arriba para buscar en el README, los archivos y la auditoría.';
}

function irAResultado(r) {
  if (r.tipo === 'encabezado' || r.tipo === 'readme') {
    cambiarAVistaRepo();
    const activarCodigo = r.tipo === 'readme';
    const btn = $('#btn-codigo');
    if (btn.getAttribute('aria-pressed') === (activarCodigo ? 'true' : 'false')) {
      /* ya está en el modo pedido */
    } else {
      btn.setAttribute('aria-pressed', activarCodigo ? 'true' : 'false');
      pintarCodigo();
    }
    const ir = () => {
      if (activarCodigo) {
        const pre = $('#readme-codigo');
        pre.scrollIntoView({ block: 'start' });
        pre.focus?.();
      } else {
        const destino = document.getElementById(r.ancla || '');
        if (destino) destino.scrollIntoView({ block: 'start' });
      }
    };
    if (vista() === 'repo') ir();
    else pintarReadme().then(ir).catch(mostrarError);
    return;
  }
  if (r.tipo === 'auditoria') {
    const panel = document.querySelector('.panel-auditoria');
    if (panel) panel.scrollIntoView({ block: 'start' });
    return;
  }
  if (r.tipo === 'archivo' && r.ruta) {
    window.open('/archivo/' + r.ruta.split('/').map(encodeURIComponent).join('/'), '_blank', 'noopener');
  }
}

function pintarResultados(datos, consulta) {
  const lista = $('#resultados');
  const nota = $('#buscar-estado');
  lista.textContent = '';
  if (!datos.total) {
    nota.textContent = `Sin resultados para «${consulta}».`;
    return;
  }
  const a = datos.ambitos || {};
  nota.textContent = `${datos.total} resultado(s): ${a.encabezados || 0} encabezado(s), ${a.readme || 0} línea(s) del README, ${a.archivos || 0} archivo(s), ${a.auditoria || 0} hallazgo(s).`;
  for (const r of datos.resultados || []) {
    const li = document.createElement('li');
    li.className = `resultado resultado-${r.tipo}`;
    const boton = document.createElement('button');
    boton.type = 'button';
    const tipo = document.createElement('span');
    tipo.className = 'resultado-tipo';
    tipo.textContent = r.tipo === 'encabezado' ? 'Encabezado'
      : r.tipo === 'readme' ? 'README'
      : r.tipo === 'archivo' ? 'Archivo' : 'Auditoría';
    const titulo = document.createElement('span');
    titulo.className = 'resultado-titulo';
    titulo.textContent = r.titulo || r.ruta || 'Resultado';
    if (r.ruta && r.titulo !== r.ruta) titulo.title = r.ruta;
    boton.append(tipo, titulo);
    const extracto = document.createElement('p');
    extracto.className = 'resultado-extracto';
    extracto.textContent = r.extracto || '';
    boton.addEventListener('click', () => irAResultado(r));
    li.append(boton, extracto);
    lista.append(li);
  }
  if (datos.total > lista.children.length) {
    const li = document.createElement('li');
    li.className = 'vacia';
    li.textContent = `… y ${datos.total - lista.children.length} resultado(s) más. Afina la búsqueda.`;
    lista.append(li);
  }
}

async function ejecutarBusqueda(consulta) {
  const q = consulta.trim();
  const sello = ++estado.ultimaBusqueda;
  if (!q) { limpiarBusqueda(); return; }
  const nota = $('#buscar-estado');
  if (q.length > 120) { nota.textContent = 'La consulta no puede superar 120 caracteres.'; return; }
  nota.textContent = `Buscando «${q}»…`;
  try {
    const datos = await pedir(`/api/buscar?q=${encodeURIComponent(q)}`);
    if (sello !== estado.ultimaBusqueda) return;
    pintarResultados(datos, q);
  } catch (e) {
    if (sello !== estado.ultimaBusqueda) return;
    $('#resultados').textContent = '';
    nota.textContent = `No se pudo buscar: ${e.message}`;
  }
}

function programarBusqueda() {
  const q = $('#buscar').value;
  estado.consulta = q;
  clearTimeout(estado.temporizadorBusqueda);
  estado.temporizadorBusqueda = setTimeout(() => { ejecutarBusqueda(q); }, 180);
}

function aplicarInicial(d) {
  if (estado.iniciado) return;
  estado.iniciado = true;
  const vistaInicial = d.vistaInicial === 'perfil' ? 'perfil' : 'repo';
  const temaInicial = d.temaInicial === 'oscuro' ? 'oscuro' : 'claro';
  $('#vista').value = vistaInicial;
  $('#tema').value = temaInicial;
  document.documentElement.dataset.tema = temaInicial;
  const perfil = vistaInicial === 'perfil';
  $('#vista-repo').hidden = perfil;
  $('#vista-perfil').hidden = !perfil;
}

async function cargarDatos() {
  const d = await pedir('/api/datos');
  estado.datos = d;
  aplicarInicial(d);
  aplicarDatos(d);
}

function pintarArchivos(raiz) {
  const cuerpo = $('#archivos');
  cuerpo.textContent = '';
  const hijos = (raiz && raiz.hijos ? raiz.hijos : []).slice()
    .sort((a, b) => (a.tipo === b.tipo ? a.nombre.localeCompare(b.nombre) : a.tipo === 'carpeta' ? -1 : 1));
  if (!hijos.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 3; td.textContent = 'Sin archivos visibles.'; td.className = 'tipo';
    tr.append(td); cuerpo.append(tr); return;
  }
  for (const h of hijos) {
    const tr = document.createElement('tr');
    const nombre = document.createElement('td');
    nombre.className = 'nombre';
    const esCarpeta = h.tipo === 'carpeta';
    const marca = document.createElement('span');
    marca.className = esCarpeta ? 'marca-carpeta' : 'marca-archivo';
    marca.setAttribute('aria-hidden', 'true');
    marca.textContent = esCarpeta ? '▸' : '·';
    nombre.append(marca, document.createTextNode(h.nombre));
    nombre.title = h.nombre;
    if (h.omitido) tr.classList.add('fila-omitida');
    const tipo = document.createElement('td');
    tipo.className = 'tipo';
    tipo.textContent = esCarpeta ? 'Carpeta' : (h.nombre.includes('.') ? h.nombre.split('.').pop() : 'Archivo');
    const tam = document.createElement('td');
    tam.className = 'tamano';
    tam.textContent = esCarpeta
      ? (typeof h.masNiveles === 'number' ? `${h.masNiveles} más` : '—')
      : formatearBytes(h.tamano);
    tr.append(nombre, tipo, tam);
    cuerpo.append(tr);
  }
}

function formatearBytes(n) {
  if (typeof n !== 'number') return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} kB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function pintarOutline(encabezados) {
  const nav = $('#outline');
  nav.textContent = '';
  const utiles = (encabezados || []).filter(h => h.nivel <= 3);
  if (utiles.length < 2) {
    nav.hidden = true;
    $('#btn-outline').disabled = true;
    $('#btn-outline').setAttribute('aria-pressed', 'false');
    return;
  }
  $('#btn-outline').disabled = false;
  const ul = document.createElement('ul');
  for (const h of utiles) {
    const li = document.createElement('li');
    li.className = `nivel-${h.nivel}`;
    const a = document.createElement('a');
    a.href = `#${h.id}`;
    a.textContent = h.texto;
    li.append(a); ul.append(li);
  }
  nav.append(ul);
  nav.hidden = $('#btn-outline').getAttribute('aria-pressed') !== 'true';
}

function pintarFidelidad(funciones) {
  const ul = $('#fidelidad');
  ul.textContent = '';
  if (!funciones || !funciones.length) {
    const li = document.createElement('li');
    li.className = 'vacia'; li.textContent = 'Sin funciones detectadas.';
    ul.append(li); return;
  }
  for (const f of funciones) {
    const li = document.createElement('li');
    const nombre = document.createElement('span');
    nombre.className = 'fidelidad-nombre';
    nombre.textContent = f.nombre;
    const insignia = document.createElement('span');
    insignia.className = `insignia ${f.estado.replace(/\s+/g, '-')}`;
    insignia.textContent = f.estado;
    if (f.nota) insignia.title = f.nota;
    li.append(nombre, insignia);
    ul.append(li);
  }
}

function pintarProblemas(problemas) {
  const ul = $('#problemas');
  ul.textContent = '';
  if (!problemas || !problemas.length) {
    const li = document.createElement('li');
    li.className = 'vacia'; li.textContent = 'Sin problemas detectados.';
    ul.append(li); return;
  }
  for (const p of problemas) {
    const li = document.createElement('li');
    li.textContent = `${p.tipo}${p.ruta ? ' · ' : ''}`;
    if (p.ruta) {
      const c = document.createElement('code');
      c.textContent = p.ruta; li.append(c);
    }
    if (typeof p.linea === 'number') li.append(document.createTextNode(` · línea ${p.linea}`));
    if (p.nota) li.title = p.nota;
    ul.append(li);
  }
}

function pintarAuditoria(a) {
  const punt = $('#puntuacion');
  const nivel = $('#nivel-auditoria');
  const barra = $('#barra-puntuacion');
  const cats = $('#auditoria-categorias');
  const lista = $('#auditoria');
  cats.textContent = '';
  lista.textContent = '';
  if (!a) {
    punt.textContent = '—';
    nivel.textContent = 'sin datos';
    barra.style.width = '0%';
    barra.dataset.nivel = '';
    const li = document.createElement('li');
    li.className = 'vacia';
    li.textContent = 'No se pudo auditar el README.';
    lista.append(li);
    return;
  }
  punt.textContent = `${a.puntuacion}/100`;
  nivel.textContent = a.nivel;
  barra.style.width = `${Math.max(0, Math.min(100, a.puntuacion))}%`;
  barra.dataset.nivel = a.nivel;
  for (const [clave, c] of Object.entries(a.categorias || {})) {
    const li = document.createElement('li');
    const nombre = document.createElement('span');
    nombre.textContent = clave;
    const valor = document.createElement('span');
    valor.textContent = `${c.puntos}/${c.max}`;
    li.append(nombre, valor);
    cats.append(li);
  }
  const hallazgos = (a.hallazgos || []).slice(0, 8);
  if (!hallazgos.length) {
    const li = document.createElement('li');
    li.className = 'vacia';
    li.textContent = 'Sin hallazgos.';
    lista.append(li);
    return;
  }
  for (const h of hallazgos) {
    const li = document.createElement('li');
    li.className = `hallazgo ${h.severidad}`;
    const texto = document.createElement('span');
    texto.textContent = h.mensaje + (h.linea ? ` · línea ${h.linea}` : '');
    if (h.sugerencia) texto.title = h.sugerencia;
    const sev = document.createElement('span');
    sev.className = 'hallazgo-severidad';
    sev.textContent = h.severidad;
    li.append(texto, sev);
    lista.append(li);
  }
  if (a.hallazgos.length > hallazgos.length) {
    const li = document.createElement('li');
    li.className = 'vacia';
    li.textContent = `… y ${a.hallazgos.length - hallazgos.length} hallazgo(s) más.`;
    lista.append(li);
  }
}

function pintarAvisos(avisos) {  const ul = $('#avisos');
  ul.textContent = '';
  if (!avisos || !avisos.length) {
    const li = document.createElement('li');
    li.className = 'vacia'; li.textContent = 'Sin avisos del render.';
    ul.append(li); return;
  }
  for (const a of avisos) {
    const li = document.createElement('li');
    li.textContent = a;
    ul.append(li);
  }
}

function restaurarVistaLectura() {
  $('#readme-codigo').hidden = true;
  $('#btn-codigo').setAttribute('aria-pressed', 'false');
  const copiar = $('#btn-copiar');
  if (copiar) { copiar.hidden = true; copiar.textContent = 'Copiar'; }
  $('#readme').hidden = false;
  $('#readme-perfil').hidden = false;
}

async function pintarReadme() {
  const tema = $('#tema').value;
  document.documentElement.dataset.tema = tema;
  const dato = await pedir(`/api/render?tema=${encodeURIComponent(tema)}`);
  const destino = contenedor();
  $('#readme').innerHTML = '';
  $('#readme-perfil').innerHTML = '';
  destino.innerHTML = dato.html;
  restaurarVistaLectura();
  if (vista() === 'perfil') {
    $('#readme').hidden = true;
    $('#readme-perfil').hidden = false;
  } else {
    $('#readme').hidden = false;
    $('#readme-perfil').hidden = true;
  }
  pintarOutline(dato.encabezados);
  pintarFidelidad(dato.funciones);
  pintarAvisos(dato.avisos);
  estado.ultimo = dato;
  const ahora = new Date();
  estadoTexto(`Actualizado ${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`);
}

function pintarCodigo() {
  const pre = $('#readme-codigo');
  const activo = $('#btn-codigo').getAttribute('aria-pressed') === 'true';
  const copiar = $('#btn-copiar');
  if (activo) {
    pre.querySelector('code').textContent = estado.datos.readmeCrudo || '';
    pre.hidden = false;
    $('#readme').hidden = true;
    $('#readme-perfil').hidden = true;
    if (copiar) { copiar.hidden = false; copiar.textContent = 'Copiar'; }
  } else {
    pre.hidden = true;
    const esPerfil = vista() === 'perfil';
    $('#readme').hidden = esPerfil;
    $('#readme-perfil').hidden = !esPerfil;
    if (copiar) copiar.hidden = true;
  }
}

async function copiarCodigo() {
  const texto = estado.datos ? estado.datos.readmeCrudo || '' : '';
  const boton = $('#btn-copiar');
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(texto);
    } else {
      const area = document.createElement('textarea');
      area.value = texto;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    if (boton) {
      boton.textContent = 'Copiado';
      setTimeout(() => { if (boton) boton.textContent = 'Copiar'; }, 1600);
    }
  } catch {
    if (boton) boton.textContent = 'No se pudo copiar';
  }
}

async function copiarComando() {
  const texto = $('#motor-comando').textContent || '';
  const boton = $('#motor-copiar');
  if (!texto || texto === '—') return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(texto);
    } else {
      const area = document.createElement('textarea');
      area.value = texto;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    boton.textContent = 'Copiado';
    setTimeout(() => { boton.textContent = 'Copiar comando'; }, 1600);
  } catch {
    boton.textContent = 'No se pudo copiar';
  }
}

async function refrescarEstado() {
  try {
    const e = await pedir('/api/estado');
    if (estado.mtime !== null && e.mtimeMs !== estado.mtime) {
      estado.mtime = e.mtimeMs;
      await cargarDatos();
      await pintarReadme();
      if (estado.consulta) ejecutarBusqueda(estado.consulta);
    } else {
      estado.mtime = e.mtimeMs;
    }
  } catch { /* el servidor pudo cerrarse o el README desaparecer; se reintenta en el siguiente ciclo */ }
}

function conectarControles() {
  $('#vista').addEventListener('change', async () => {
    const perfil = vista() === 'perfil';
    $('#vista-repo').hidden = perfil;
    $('#vista-perfil').hidden = !perfil;
    try { await pintarReadme(); } catch (e) { mostrarError(e); }
  });
  $('#tema').addEventListener('change', () => {
    document.documentElement.dataset.tema = $('#tema').value;
    pintarReadme().catch(mostrarError);
  });
  $('#ancho').addEventListener('change', () => {
    $('#contenido').classList.toggle('ancho-movil', $('#ancho').value === 'movil');
  });
  $('#recargar').addEventListener('click', async () => {
    estadoTexto('Recargando…');
    try {
      await cargarDatos();
      await pintarReadme();
      await cargarMotor();
      if (estado.consulta) await ejecutarBusqueda(estado.consulta);
    } catch (e) { mostrarError(e); }
  });
  $('#btn-outline').addEventListener('click', () => {
    const b = $('#btn-outline');
    const activo = b.getAttribute('aria-pressed') === 'true';
    b.setAttribute('aria-pressed', String(!activo));
    $('#outline').hidden = activo;
  });
  $('#btn-codigo').addEventListener('click', () => {
    const b = $('#btn-codigo');
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    pintarCodigo();
  });
  $('#btn-copiar').addEventListener('click', copiarCodigo);
  const copiarMotor = $('#motor-copiar');
  if (copiarMotor) copiarMotor.addEventListener('click', copiarComando);
  const buscar = $('#buscar');
  if (buscar) {
    buscar.addEventListener('input', programarBusqueda);
    buscar.addEventListener('keydown', e => {
      if (e.key === 'Escape') { buscar.value = ''; limpiarBusqueda(); buscar.blur(); }
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    const etiqueta = t && t.tagName ? t.tagName.toLowerCase() : '';
    if (etiqueta === 'input' || etiqueta === 'textarea' || etiqueta === 'select' || (t && t.isContentEditable)) return;
    e.preventDefault();
    if (buscar) buscar.focus();
  });
}

function mostrarError(e) {
  document.querySelectorAll('.error-carga').forEach(n => n.remove());
  const caja = document.createElement('div');
  caja.className = 'error-carga';
  caja.setAttribute('role', 'alert');
  const p = document.createElement('p');
  p.textContent = `No se pudo cargar la vista previa: ${e.message}`;
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = 'Reintentar';
  boton.addEventListener('click', () => { caja.remove(); iniciar(); });
  caja.append(p, boton);
  (vista() === 'perfil' ? $('#vista-perfil') : $('#vista-repo')).prepend(caja);
  estadoTexto('Error de carga');
}

async function iniciar() {
  try {
    await cargarDatos();
    await pintarReadme();
    cargarMotor();
    await refrescarEstado();
    if (!estado.vigilando) {
      estado.vigilando = true;
      setInterval(refrescarEstado, 2500);
    }
  } catch (e) { mostrarError(e); }
}

document.addEventListener('DOMContentLoaded', () => {
  conectarControles();
  iniciar();
});
