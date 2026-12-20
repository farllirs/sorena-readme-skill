#!/usr/bin/env node
// SORENA — vista previa: Markdown de GitHub a HTML, con saneado y etiquetas de fidelidad.
// Sin dependencias. No emula el resaltado de código ni Mermaid (lo declara).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = '1.0.0';
const DIR = path.dirname(fileURLToPath(import.meta.url));
export const FIDELIDAD = JSON.parse(fs.readFileSync(path.join(DIR, 'fidelidad.json'), 'utf8'));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escAttr = esc;
const textoPlano = s => String(s)
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]+>/g, '')
  .replace(/[`*~]/g, '')
  .trim();

export function ancla(texto) {
  return textoPlano(texto).toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

const ALERTAS = { NOTE: 'Note', TIP: 'Tip', IMPORTANT: 'Important', WARNING: 'Warning', CAUTION: 'Caution' };
const RE_ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const RE_ENCABEZADO = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const RE_CITA = /^\s{0,3}>\s?(.*)$/;
const RE_CERCA = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const RE_FENCE = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)/;

// ---------- funciones que usa el README ----------
function detectarFunciones(t, ctx) {
  const add = id => ctx.funciones.add(id);
  if (/^#{1,6}\s/m.test(t)) { add('encabezados'); add('anclas'); }
  if (/<a\s[^>]*(?:name|id)\s*=/i.test(t)) add('ancla-propia');
  if (/(\*\*|__)[^\n]+?\1|(^|[^\w])(\*|_)[^\n]+?\3|~~[^\n]+?~~/m.test(t)) add('enfasis');
  if (/^\s{0,3}>\s?/m.test(t)) add('citas');
  if (/```|~~~/.test(t)) add('codigo');
  if (/( {2,}|\\)\n/.test(t)) add('saltos');
  if (/^\s{0,3}[-*+]\s+/m.test(t)) add('listas');
  if (/^\s{0,3}[-*+]\s+\[[ xX]\]/m.test(t)) add('listas');
  if (/^\s*\|?.+\|.+\n\s*\|?\s*:?-{2,}/m.test(t)) add('tablas');
  if (/\[\^[^\]]+\]/.test(t)) add('pies');
  if (/:[a-z0-9_+-]+:/i.test(t)) add('emoji');
  if (/\\[\\`*_{}\[\]()#+\-.!>~|]/.test(t)) add('escape');
  if (/<kbd\b/i.test(t)) add('kbd');
  if (/\$[^$\n]+\$/.test(t)) add('matematicas');
  if (/!\[[^\]]*\]\([^)]+\)|<img\b/i.test(t)) add('imagenes');
  if (/\]\(\s*(?!#|(?:[a-z][a-z0-9+.-]*:|\/\/))/i.test(t) || /<a\s[^>]*href\s*=\s*"(?!#)/i.test(t)) add('enlaces-relativos');
  if (/<picture\b/i.test(t)) add('picture');
  if (/<source\b[^>]*prefers-color-scheme/i.test(t)) { add('source-media'); add('picture-respaldo'); }
  if (/<details\b/i.test(t)) add('details');
  if (/\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i.test(t)) add('alertas');
  if (/```\s*mermaid/i.test(t)) add('mermaid');
  if (/```\s*(?:geojson|topojson)/i.test(t)) add('geo');
  if (/```\s*stl/i.test(t)) add('stl');
  if (/<[a-z][^>]*>/i.test(t)) add('html-permitido');
  if (/<style\b|\bstyle\s*=/i.test(t)) add('style-script');
  if (/<img\b[^>]*(?:width|align)\s*=/i.test(t) || /<p\b[^>]*align\s*=/i.test(t)) add('width-align');
  if (/#gh-(?:dark|light)-mode-only/i.test(t)) add('metodo-antiguo');
}

// ---------- recursos ----------
function resolverRecurso(u, ctx, srcset = false) {
  if (srcset) {
    return String(u).split(',').map(parte => {
      const trozos = parte.trim().split(/\s+/);
      if (!trozos[0]) return '';
      trozos[0] = resolverRecurso(trozos[0], ctx);
      return trozos.join(' ');
    }).filter(Boolean).join(', ');
  }
  if (!u) return u;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u)) return u;
  if (u.startsWith('/archivo/')) return u;
  let limpio = u, hash = '', query = '';
  const h = limpio.indexOf('#'); if (h >= 0) { hash = limpio.slice(h); limpio = limpio.slice(0, h); }
  const q = limpio.indexOf('?'); if (q >= 0) { query = limpio.slice(q); limpio = limpio.slice(0, q); }
  const rel = limpio.startsWith('/')
    ? path.posix.normalize(limpio.slice(1))
    : path.posix.normalize(path.posix.join(ctx.baseDir || '', limpio));
  return '/archivo/' + encodeURI(rel) + query + hash;
}

// ---------- saneado ----------
const PERMITIDAS = new Set(['a', 'p', 'div', 'span', 'details', 'summary', 'picture', 'source', 'img', 'br', 'hr',
  'strong', 'b', 'em', 'i', 'del', 's', 'ins', 'u', 'sub', 'sup', 'kbd', 'code', 'pre', 'blockquote',
  'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'input', 'section', 'figure', 'figcaption', 'small', 'dl', 'dt', 'dd', 'mark']);
const PELIGROSAS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'form', 'link', 'meta', 'base', 'textarea', 'select', 'button', 'video', 'audio']);
const ATRIBUTOS = {
  '*': ['title', 'lang', 'dir', 'class', 'align', 'id'],
  a: ['href', 'name', 'id'],
  img: ['src', 'alt', 'width', 'height'],
  source: ['srcset', 'media', 'type', 'width', 'height'],
  details: ['open'],
  input: ['type', 'checked', 'disabled'],
  ol: ['start'],
  th: ['colspan', 'rowspan'],
  td: ['colspan', 'rowspan'],
};
const permitidoAttr = (tag, nombre) => (ATRIBUTOS[tag] || []).includes(nombre) || ATRIBUTOS['*'].includes(nombre);
const BOOLEANOS = new Set(['checked', 'disabled', 'open']);
const DATA_IMAGEN = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i;
const compactarUrl = v => String(v).replace(/[\u0000-\u0020\u007f]+/g, '');
const urlPermitida = (nombre, valor) => {
  const compacto = compactarUrl(valor);
  const peligroso = /^(?:javascript|vbscript|data):/i.test(compacto);
  if (!peligroso) return true;
  if (nombre === 'src' || nombre === 'srcset') {
    if (compacto.startsWith('data:')) return DATA_IMAGEN.test(compacto);
  }
  return false;
};

function temaCoincide(media, tema) {
  const m = String(media || '').toLowerCase();
  if (!m.includes('prefers-color-scheme')) return true;
  if (tema === 'oscuro') return /dark/.test(m);
  return /light/.test(m);
}

function sanear(html, ctx) {
  let out = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, (m, t) => {
    ctx.funciones.add('style-script');
    ctx.avisos.push(`Se eliminó un bloque <${t.toLowerCase()}>: no se muestra en la vista previa.`);
    return '';
  });
  out = out.replace(/<\/?([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g, (original, nombre, resto) => {
    const tag = nombre.toLowerCase();
    if (!PERMITIDAS.has(tag)) {
      if (PELIGROSAS.has(tag)) ctx.avisos.push(`Se eliminó <${tag}>: no se muestra en la vista previa.`);
      return '';
    }
    if (/^<\s*\//.test(original)) return `</${tag}>`;
    const attrs = [];
    const re = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let a;
    let tieneAlt = false;
    while ((a = re.exec(resto))) {
      const n = a[1].toLowerCase();
      let v = a[3] ?? a[4] ?? a[5] ?? '';
      if (/^on/i.test(n)) { ctx.avisos.push(`Se eliminó el atributo de evento ${n}.`); continue; }
      if (n === 'style') { ctx.avisos.push('Se eliminó un atributo style: no se muestra en la vista previa.'); continue; }
      if (!permitidoAttr(tag, n)) continue;
      if (n === 'href' || n === 'src' || n === 'srcset') {
        if (!urlPermitida(n, v)) {
          ctx.avisos.push(`Se bloqueó una URL ${n} no segura.`); continue;
        }
      }
      if (n === 'alt') tieneAlt = true;
      if (n === 'src' || n === 'srcset') v = resolverRecurso(v, ctx, n === 'srcset');
      if (tag === 'source' && n === 'media' && !temaCoincide(v, ctx.tema)) return '';
      attrs.push(v === '' && BOOLEANOS.has(n) ? n : `${n}="${escAttr(v)}"`);
    }
    if (tag === 'img' && !tieneAlt) ctx.avisos.push('Una imagen no tiene texto alternativo.');
    return `<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`;
  });
  return out;
}

// ---------- en línea ----------
function enLinea(texto, ctx) {
  const tokens = [];
  const tok = h => { tokens.push(h); return `\u0000${tokens.length - 1}\u0000`; };
  let s = String(texto);

  // código en línea
  s = s.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (m, f, c) => tok(`<code>${esc(c.trim())}</code>`));
  // autolinks
  s = s.replace(/<((?:https?|mailto):[^>\s]+)>/gi, (m, u) => tok(`<a href="${escAttr(u)}">${esc(u)}</a>`));
  // etiquetas HTML sin interpretar
  s = s.replace(/<\/?[a-zA-Z][^>]*>/g, m => tok(m));

  // imágenes
  s = s.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/g, (m, alt, src, title) => {
    ctx.funciones.add('imagenes');
    if (!alt) ctx.avisos.push('Una imagen no tiene texto alternativo.');
    return tok(`<img src="${escAttr(resolverRecurso(src, ctx))}" alt="${escAttr(alt)}"${title ? ` title="${escAttr(title)}"` : ''}>`);
  });
  // enlaces
  s = s.replace(/\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/g, (m, txt, href, title) => {
    const externo = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href);
    const destino = externo ? href : resolverRecurso(href, ctx);
    return tok(`<a href="${escAttr(destino)}"${title ? ` title="${escAttr(title)}"` : ''}>${enLinea(txt, ctx)}</a>`);
  });
  // pies de nota
  s = s.replace(/\[\^([^\]]+)\]/g, (m, id) => {
    ctx.funciones.add('pies');
    const sid = ancla(id) || 'nota';
    return tok(`<sup class="pie-ref"><a href="#fn-${escAttr(sid)}" id="fnref-${escAttr(sid)}">${esc(id)}</a></sup>`);
  });

  s = esc(s);
  s = s.replace(/\u0000br\u0000/g, '<br>');
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
  s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
  s = s.replace(/(?<![\p{L}\p{N}])\*([^*\n]+)\*(?![\p{L}\p{N}])/gu, '<em>$1</em>');
  s = s.replace(/(?<![\p{L}\p{N}])_([^_\n]+)_(?![\p{L}\p{N}])/gu, '<em>$1</em>');
  s = s.replace(/\\([\\`*_{}\[\]()#+\-.!>~|])/g, '$1');
  s = s.replace(/\u0000(\d+)\u0000/g, (m, n) => tokens[+n]);
  return s;
}

// ---------- bloques ----------
function esSeparador(ln) {
  return /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(ln) || /^\s*\|?\s*:?-{2,}:?\s*\|?\s*$/.test(ln);
}
function celdas(ln) {
  let t = ln.trim();
  if (t.startsWith('|')) t = t.slice(1);
  if (t.endsWith('|') && !t.endsWith('\\|')) t = t.slice(0, -1);
  return t.split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
}
const alineacion = c => c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : null;

function esInicioDeBloque(ln) {
  return RE_FENCE.test(ln) || RE_ENCABEZADO.test(ln) || RE_CITA.test(ln) || RE_CERCA.test(ln) ||
    RE_ITEM.test(ln) || /^\s*\[\^[^\]]+\]:/.test(ln) || /^\s*<\/?[a-zA-Z][^>]*>/.test(ln);
}

function bloques(lineas, ctx) {
  const out = [];
  let i = 0;
  while (i < lineas.length) {
    const ln = lineas[i];
    if (!ln.trim()) { i++; continue; }

    // bloque de código
    const f = ln.match(RE_FENCE);
    if (f) {
      const cerca = f[1][0];
      const lang = (f[2] || '').toLowerCase();
      const cuerpo = [];
      i++;
      while (i < lineas.length && !new RegExp('^\\s*' + (cerca === '`' ? '`{3,}' : '~{3,}') + '\\s*$').test(lineas[i])) {
        cuerpo.push(lineas[i]); i++;
      }
      i++; // cierre
      if (lang === 'mermaid') { ctx.funciones.add('mermaid'); out.push('<p class="no-emulado">Mermaid no se emula en esta vista previa; se muestra el bloque tal cual.</p>'); }
      if (lang === 'geojson' || lang === 'topojson') { ctx.funciones.add('geo'); out.push('<p class="no-emulado">Mapa GeoJSON/TopoJSON no emulado.</p>'); }
      if (lang === 'stl') { ctx.funciones.add('stl'); out.push('<p class="no-emulado">Modelo STL no emulado.</p>'); }
      out.push(`<pre><code${lang ? ` class="language-${escAttr(lang)}"` : ''}>${esc(cuerpo.join('\n'))}</code></pre>`);
      continue;
    }

    // encabezado ATX
    let m = ln.match(RE_ENCABEZADO);
    if (m) {
      const nivel = m[1].length;
      const id = anclaUnica(m[2], ctx);
      ctx.encabezados.push({ nivel, texto: textoPlano(m[2]), id });
      out.push(`<h${nivel} id="${escAttr(id)}">${enLinea(m[2], ctx)}</h${nivel}>`);
      i++; continue;
    }

    // regla horizontal
    if (RE_CERCA.test(ln)) { out.push('<hr>'); i++; continue; }

    // cita y alertas
    if (RE_CITA.test(ln)) {
      const cita = [];
      while (i < lineas.length && RE_CITA.test(lineas[i])) { cita.push(lineas[i].match(RE_CITA)[1]); i++; }
      const alerta = cita[0] && cita[0].match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i);
      if (alerta) {
        const tipo = alerta[1].toUpperCase();
        cita.shift();
        out.push(`<div class="alerta alerta-${tipo.toLowerCase()}"><p class="alerta-titulo">${ALERTAS[tipo]}</p>\n${bloques(cita, ctx)}\n</div>`);
      } else {
        out.push(`<blockquote>\n${bloques(cita, ctx)}\n</blockquote>`);
      }
      continue;
    }

    // tabla
    if (ln.includes('|') && i + 1 < lineas.length && esSeparador(lineas[i + 1])) {
      const cabecera = celdas(ln);
      const alineaciones = celdas(lineas[i + 1]).map(alineacion);
      i += 2;
      const filas = [];
      while (i < lineas.length && lineas[i].includes('|') && lineas[i].trim()) { filas.push(celdas(lineas[i])); i++; }
      const th = cabecera.map((c, k) => `<th${alineaciones[k] ? ` align="${alineaciones[k]}"` : ''}>${enLinea(c, ctx)}</th>`).join('');
      const tb = filas.map(fila => '<tr>' + cabecera.map((_, k) => `<td${alineaciones[k] ? ` align="${alineaciones[k]}"` : ''}>${enLinea(fila[k] || '', ctx)}</td>`).join('') + '</tr>').join('\n');
      out.push(`<table>\n<thead>\n<tr>${th}</tr>\n</thead>\n<tbody>\n${tb}\n</tbody>\n</table>`);
      continue;
    }

    // lista
    if (RE_ITEM.test(ln)) { const r = lista(lineas, i, ctx); out.push(r.html); i = r.next; continue; }

    // definición de pie de nota
    m = ln.match(/^\[\^([^\]]+)\]:\s*(.*)$/);
    if (m) { ctx.pies.push({ id: m[1], texto: m[2] }); i++; continue; }

    // HTML en bloque
    if (/^\s*<\/?[a-zA-Z][^>]*>/.test(ln)) { out.push(ln); i++; continue; }

    // setext
    if (i + 1 < lineas.length && /^\s*=+\s*$/.test(lineas[i + 1])) {
      const id = anclaUnica(ln, ctx);
      ctx.encabezados.push({ nivel: 1, texto: textoPlano(ln), id });
      out.push(`<h1 id="${escAttr(id)}">${enLinea(ln.trim(), ctx)}</h1>`); i += 2; continue;
    }
    if (i + 1 < lineas.length && /^\s*-{2,}\s*$/.test(lineas[i + 1]) && !RE_ITEM.test(ln)) {
      const id = anclaUnica(ln, ctx);
      ctx.encabezados.push({ nivel: 2, texto: textoPlano(ln), id });
      out.push(`<h2 id="${escAttr(id)}">${enLinea(ln.trim(), ctx)}</h2>`); i += 2; continue;
    }

    // párrafo
    const parrafo = [];
    while (i < lineas.length && lineas[i].trim() && !esInicioDeBloque(lineas[i]) &&
      !(lineas[i].includes('|') && i + 1 < lineas.length && esSeparador(lineas[i + 1]))) {
      parrafo.push(lineas[i]); i++;
    }
    if (!parrafo.length) { out.push(enLinea(ln, ctx)); i++; continue; }
    const unido = parrafo.map((l, k) => {
      if (k === parrafo.length - 1) return l;
      if (/ {2,}$/.test(l)) return l.replace(/ {2,}$/, '') + '\u0000br\u0000';
      if (/\\$/.test(l)) return l.replace(/\\$/, '') + '\u0000br\u0000';
      return l;
    }).join('\n');
    out.push(`<p>${enLinea(unido, ctx)}</p>`);
  }
  return out.join('\n');
}

function anclaUnica(texto, ctx) {
  const base = ancla(texto) || 'seccion';
  const n = ctx.anchors.get(base) || 0;
  ctx.anchors.set(base, n + 1);
  return n ? `${base}-${n}` : base;
}

function lista(lineas, i, ctx) {
  const primera = lineas[i].match(RE_ITEM);
  const base = primera[1].length;
  const ordenada = /\d/.test(primera[2]);
  const items = [];
  let actual = null;
  let j = i;
  while (j < lineas.length) {
    const ln = lineas[j];
    if (!ln.trim()) {
      const sig = lineas.slice(j + 1).find(x => x.trim());
      if (sig === undefined) break;
      const ind = sig.match(/^(\s*)/)[1].length;
      if (ind > base || (RE_ITEM.test(sig) && sig.match(/^(\s*)/)[1].length === base)) { if (actual) actual.lineas.push(''); j++; continue; }
      break;
    }
    const m = ln.match(RE_ITEM);
    const ind = ln.match(/^(\s*)/)[1].length;
    if (m && ind === base) { actual = { lineas: [m[3]] }; items.push(actual); j++; continue; }
    if (ind > base) { if (actual) actual.lineas.push(ln.slice(Math.min(ind, base + 2))); j++; continue; }
    break;
  }
  const html = items.map(it => {
    const cuerpo = it.lineas.slice();
    let tarea = null;
    const tm = cuerpo[0].match(/^\[([ xX])\]\s+(.*)$/);
    if (tm) { tarea = tm[1].toLowerCase() === 'x'; cuerpo[0] = tm[2]; }
    let inner;
    if (cuerpo.length > 1) inner = `<p>${enLinea(cuerpo[0], ctx)}</p>\n${bloques(cuerpo.slice(1), ctx)}`;
    else inner = enLinea(cuerpo[0], ctx);
    if (tarea !== null) inner = `<input type="checkbox" disabled${tarea ? ' checked' : ''}> ` + inner;
    return `<li>${inner}</li>`;
  }).join('\n');
  const tag = ordenada ? 'ol' : 'ul';
  const num = ordenada ? parseInt(primera[2], 10) : 0;
  const start = num > 1 ? ` start="${num}"` : '';
  return { html: `<${tag}${start}>\n${html}\n</${tag}>`, next: j };
}

// ---------- principal ----------
export function renderMarkdown(md, opciones = {}) {
  const tema = opciones.tema === 'oscuro' ? 'oscuro' : 'claro';
  const ctx = {
    tema, baseDir: opciones.baseDir || '', avisos: [], funciones: new Set(),
    encabezados: [], anchors: new Map(), pies: [],
  };
  let texto = String(md ?? '').replace(/\r\n?/g, '\n');

  if (/<!--[\s\S]*?-->/.test(texto)) ctx.funciones.add('comentarios');
  texto = texto.replace(/<!--[\s\S]*?-->/g, '');
  detectarFunciones(texto, ctx);

  let cuerpo = bloques(texto.split('\n'), ctx);

  if (ctx.pies.length) {
    const items = ctx.pies.map(p => `<li id="fn-${escAttr(ancla(p.id) || 'nota')}">${enLinea(p.texto, ctx)} <a href="#fnref-${escAttr(ancla(p.id) || 'nota')}" class="pie-volver">↩</a></li>`).join('\n');
    cuerpo += `\n<section class="pies-nota">\n<ol>\n${items}\n</ol>\n</section>`;
  }

  const html = sanear(cuerpo, ctx);
  const conocidas = new Set(FIDELIDAD.funciones.map(f => f.id));
  const funciones = [...ctx.funciones].filter(id => conocidas.has(id)).map(id => FIDELIDAD.funciones.find(f => f.id === id));
  return { html, encabezados: ctx.encabezados, avisos: ctx.avisos, funciones };
}
