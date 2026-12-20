// SORENA — búsqueda local en el README, los archivos y la auditoría. Sin dependencias ni red.
// No lee el disco: recibe el texto del README, el árbol de estructura y la auditoría ya calculada.
import { ancla } from './render.mjs';

const plegar = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const recortar = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };

function extracto(linea, consulta) {
  const limpia = String(linea || '').replace(/\s+/g, ' ').trim();
  if (limpia.length <= 160) return limpia;
  const i = plegar(limpia).indexOf(plegar(consulta));
  const desde = Math.max(0, Math.min(limpia.length - 140, i < 0 ? 0 : i - 50));
  return `${desde > 0 ? '…' : ''}${limpia.slice(desde, desde + 140).trim()}${desde + 140 < limpia.length ? '…' : ''}`;
}

function recorrerArchivos(nodo, rel, consulta, salida, profundidad = 0) {
  if (!nodo || profundidad > 8) return;
  for (const h of nodo.hijos || []) {
    const ruta = rel ? `${rel}/${h.nombre}` : h.nombre;
    if (plegar(ruta).includes(consulta)) {
      salida.push({
        tipo: 'archivo', titulo: h.nombre, ruta, linea: null,
        extracto: h.tipo === 'carpeta' ? `Carpeta · ${ruta}` : `Archivo · ${ruta}`,
      });
    }
    if (h.tipo === 'carpeta') recorrerArchivos(h, ruta, consulta, salida, profundidad + 1);
  }
}

export function buscarEnProyecto({ consulta, texto = '', estructura = null, auditoria = null, limite = 40 } = {}) {
  const q = String(consulta || '').trim();
  const vacio = { consulta: q, total: 0, resultados: [], ambitos: { encabezados: 0, readme: 0, archivos: 0, auditoria: 0 } };
  if (!q) return vacio;
  if (q.length > 120) throw new Error('La consulta no puede superar 120 caracteres.');
  const aq = plegar(q);
  const encontrados = [];
  const ambitos = { encabezados: 0, readme: 0, archivos: 0, auditoria: 0 };

  // README: encabezados (con ancla para saltar) y líneas.
  const lineas = String(texto || '').replace(/\r\n?/g, '\n').split('\n');
  const vistos = new Map();
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    if (!plegar(linea).includes(aq)) continue;
    const h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(linea);
    if (h) {
      const titulo = h[2].replace(/[*_`~]/g, '').trim();
      const base = ancla(titulo);
      const n = vistos.get(base) || 0;
      vistos.set(base, n + 1);
      ambitos.encabezados++;
      encontrados.push({
        tipo: 'encabezado', titulo, ancla: n ? `${base}-${n}` : base, linea: i + 1,
        nivel: h[1].length, extracto: recortar(linea.replace(/^#{1,6}\s+/, ''), 160), prioridad: 0,
      });
    } else {
      ambitos.readme++;
      encontrados.push({
        tipo: 'readme', titulo: `Línea ${i + 1}`, linea: i + 1,
        extracto: extracto(linea, q), prioridad: 1,
      });
    }
  }

  // Archivos y carpetas del árbol.
  const archivos = [];
  recorrerArchivos(estructura, '', aq, archivos);
  for (const a of archivos) { ambitos.archivos++; encontrados.push({ ...a, prioridad: 2 }); }

  // Hallazgos de la auditoría.
  for (const hall of auditoria?.hallazgos || []) {
    const campo = `${hall.codigo || ''} ${hall.mensaje || ''} ${hall.sugerencia || ''} ${hall.archivo || ''}`;
    if (!plegar(campo).includes(aq)) continue;
    ambitos.auditoria++;
    encontrados.push({
      tipo: 'auditoria', titulo: hall.codigo || 'hallazgo', severidad: hall.severidad || null,
      linea: hall.linea ?? null, archivo: hall.archivo || null,
      extracto: recortar(`${hall.mensaje || ''}${hall.sugerencia ? ` — ${hall.sugerencia}` : ''}`, 170), prioridad: 3,
    });
  }

  encontrados.sort((a, b) => a.prioridad - b.prioridad
    || (a.linea ?? 0) - (b.linea ?? 0)
    || String(a.ruta || a.titulo || '').localeCompare(String(b.ruta || b.titulo || '')));
  const total = encontrados.length;
  const resultados = encontrados.slice(0, limite).map(({ prioridad, ...r }) => r);
  return { consulta: q, total, resultados, ambitos };
}
