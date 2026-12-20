#!/usr/bin/env node
// SORENA — auditoría de README: claridad, prueba, estructura, accesibilidad,
// portabilidad e higiene. Solo lectura, sin red y sin dependencias.
// Uso: node tools/auditor/auditar.mjs <ruta> [--readme README.md] [--json|--markdown]
//      [--minimo 70] [--help]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { extract } from '../extractor/extract.mjs';

export const VERSION = '0.1.0';
export const CATEGORIAS = {
  claridad: 25,
  prueba: 20,
  estructura: 20,
  accesibilidad: 15,
  portabilidad: 10,
  higiene: 10,
};
const SEVERIDAD = { alta: 0, media: 1, baja: 2 };
const GENERICAS = new Set([
  'overview', 'features', 'the problem', 'key features', 'about', 'introduction',
  'descripcion', 'caracteristicas', 'introduccion', 'sobre el proyecto', 'acerca de',
  'tabla de contenidos', 'table of contents', 'project', 'proyecto', 'readme', 'documentacion',
]);
const ADJETIVOS = /\b(?:potente|poderoso|poderosa|rapidisimo|rapidisima|rapido|rapida|veloz|facil|sencillo|sencilla|robusto|robusta|moderno|moderna|escalable|revolucionario|revolucionaria|innovador|innovadora|lider|blazing|fast|easy|powerful|robust|seamless|cutting-edge|world-class|best-in-class)\b/i;
const PRUEBA = /\b(?:\d+(?:[.,]\d+)?\s*(?:%|ms|s|seg|veces|x|kb|mb|gb)|\d{3,}|benchmark|medicion|prueba|test|salida|output|ejemplo|demo)\b/i;
const COMANDO = /\b(?:npm\s+(?:i|install|ci)|pnpm\s+(?:i|install|add)|yarn\s+(?:add|install)|pip\s+install|pipx\s+install|uv\s+(?:add|sync|pip)|cargo\s+(?:add|install|build)|go\s+(?:get|install)|git\s+clone|npx\s+|node\s+|python3?\s+|bun\s+|deno\s+|make\b|just\b|docker\s+(?:run|pull)|curl\s+-|brew\s+install|apt\s+install)\b/;
const INSTALAR = /(?:^|\b)(?:instal|install|uso|usage|empezar|primeros pasos|getting started|quick ?start|quickstart|configur|setup)(?:\b|$)/i;
const DETALLE = /(?:^|\b)(?:arquitectura|architecture|api|referencia|reference|contribuir|contributing|internals|detalles|detalle|roadmap|changelog)(?:\b|$)/i;
const GENERICOS_TEXTO = /^(?:este|esta)\s+(?:es|proyecto)|^(?:bienvenid[oa]|welcome)\b|^(?:readme|documentaci[oó]n)\b/i;

const normalizar = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const recortar = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
const lineaDe = (texto, indice) => texto.slice(0, indice).split('\n').length;
const esImagenBadge = ruta => /(?:shields\.io|badgen\.net|badge|img\.shields)/i.test(ruta);

function leerLineas(texto) {
  const lineas = String(texto || '').split(/\r?\n/);
  const fuera = [];
  const bloques = [];
  let enCodigo = false;
  let info = '';
  let inicio = 0;
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    const cerca = /^\s*(`{3,}|~{3,})(.*)$/.exec(l);
    if (cerca) {
      if (!enCodigo) { enCodigo = true; info = cerca[2].trim(); inicio = i + 1; }
      else { enCodigo = false; bloques.push({ info, inicio, fin: i, contenido: lineas.slice(inicio, i).join('\n') }); info = ''; }
      fuera.push(false);
      continue;
    }
    fuera.push(!enCodigo);
  }
  if (enCodigo) bloques.push({ info, inicio, fin: lineas.length, contenido: lineas.slice(inicio).join('\n') });
  return { lineas, fuera, bloques };
}

function encabezadosDe(lineas, fuera) {
  const lista = [];
  for (let i = 0; i < lineas.length; i++) {
    if (!fuera[i]) continue;
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(lineas[i]);
    if (m) lista.push({ nivel: m[1].length, texto: m[2].replace(/[`*_~]/g, '').trim(), linea: i + 1, indice: i });
  }
  return lista;
}

function primerParrafo(lineas, fuera, encabezados) {
  const h1 = encabezados.find(h => h.nivel === 1);
  const desde = h1 ? h1.indice + 1 : 0;
  let secciones = 0;
  for (let i = desde; i < lineas.length; i++) {
    if (!fuera[i]) continue;
    const l = lineas[i].trim();
    if (!l) continue;
    const h = /^(#{1,6})\s/.exec(l);
    if (h) {
      if (h[1].length <= 2) {
        secciones++;
        if (secciones >= 2) break;
      }
      continue;
    }
    if (/^(?:<picture|<source|<img|<\/picture>|<p\b|<\/p>|<div|<\/div>|<a\b|<\/a>|<br|<!--|---|\|)/i.test(l)) continue;
    if (/^!\[/.test(l) || /^\[!\[/.test(l)) continue;
    if (/^(?:[-*+]\s+)?\[!\[/.test(l)) continue;
    const limpio = l
      .replace(/<[^>]+>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*_~`>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (limpio.length >= 40 && limpio.split(/\s+/).length >= 6) return { texto: limpio, linea: i + 1 };
  }
  return null;
}

function buscarLinea(lineas, fuera, re) {
  for (let i = 0; i < lineas.length; i++) if (fuera[i] && re.test(lineas[i])) return i + 1;
  return null;
}

function imagenesDe(lineas, fuera, baseDir) {
  const lista = [];
  const vistos = new Set();
  const anotar = (ruta, linea) => {
    const limpia = String(ruta || '').trim().replace(/^<|>$/g, '').split(/\s+/)[0];
    if (!limpia || /^data:/i.test(limpia) || /^https?:/i.test(limpia)) {
      if (limpia && /^https?:/i.test(limpia)) lista.push({ ruta: limpia, externa: true, linea });
      return;
    }
    const rel = path.posix.normalize(path.posix.join(baseDir, limpia.replace(/^\.\//, '')));
    if (vistos.has(rel)) return;
    vistos.add(rel);
    lista.push({ ruta: rel, externa: false, linea });
  };
  for (let i = 0; i < lineas.length; i++) {
    if (!fuera[i]) continue;
    const l = lineas[i];
    for (const m of l.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g)) anotar(m[1], i + 1);
    for (const m of l.matchAll(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)) anotar(m[1], i + 1);
    for (const m of l.matchAll(/<source\b[^>]*\bsrcset\s*=\s*["']([^"']+)["']/gi)) anotar(m[1].split(',')[0], i + 1);
  }
  return lista;
}

function auditarSvg(abs, ruta, hallazgos) {
  let texto;
  let bytes;
  try { texto = fs.readFileSync(abs, 'utf8'); bytes = fs.statSync(abs).size; } catch { return; }
  const anotar = (codigo, severidad, mensaje, sugerencia, puntos) => hallazgos.push({
    codigo, categoria: codigo.startsWith('svg-titulo') || codigo.startsWith('svg-texto') ? 'accesibilidad' : 'portabilidad',
    severidad, mensaje, sugerencia, linea: null, puntos, archivo: ruta,
  });
  const vb = /viewBox\s*=\s*["']\s*([\d.+-]+)[\s,]+([\d.+-]+)[\s,]+([\d.+-]+)[\s,]+([\d.+-]+)/i.exec(texto);
  if (!vb) anotar('svg-sin-viewbox', 'media', `El SVG ${ruta} no declara viewBox y puede no escalar.`, 'Añade un viewBox con un ancho de referencia de 1200 unidades.', -2);
  else if (Number(vb[3]) < 600) anotar('svg-estrecho', 'baja', `El SVG ${ruta} usa un viewBox de ${vb[3]} unidades de ancho.`, 'Diseña a 1200 unidades y publica con width="100%".', -1);
  if (!/<title[\s>]/i.test(texto)) anotar('svg-titulo', 'media', `El SVG ${ruta} no tiene <title> accesible.`, 'Añade <title> y role="img" con aria-labelledby.', -2);
  if (/<script[\s>]|<foreignObject[\s>]|\bon(?:load|click|error|mouseover)\s*=/i.test(texto)) anotar('svg-activo', 'alta', `El SVG ${ruta} contiene script, foreignObject o eventos.`, 'GitHub no ejecuta scripts en SVG; usa SVG estático y limpio.', -5);
  const tamanos = [...texto.matchAll(/font-size\s*=\s*["']\s*([\d.]+)/gi)].map(m => Number(m[1]));
  if (tamanos.length) {
    const minimo = Math.min(...tamanos);
    if (minimo < 18) anotar('svg-texto-pequeno', 'media', `El SVG ${ruta} tiene texto de ${minimo} unidades.`, 'A 900 px de ancho, el texto esencial debería medir al menos 20 unidades (18 las etiquetas de apoyo).', -2);
  }
  if (/<animate(?:Transform)?[\s>]|<set[\s>]/i.test(texto)) anotar('svg-animado', 'baja', `El SVG ${ruta} contiene animación.`, 'La animación dentro de SVG en GitHub no está verificada; ofrécela como GIF y conserva el SVG estático.', -1);
  if (bytes > 1024 * 1024) anotar('svg-peso', 'media', `El SVG ${ruta} pesa ${(bytes / 1024 / 1024).toFixed(1)} MB.`, 'Reduce trazados, filtros o imágenes incrustadas; un README no debería cargar un SVG de más de 1 MB.', -2);
  if (/data:image\/(?:png|jpe?g|webp);base64,/i.test(texto) && bytes > 300 * 1024) anotar('svg-raster', 'baja', `El SVG ${ruta} incrusta una imagen raster grande.`, 'Publica el PNG/WebP compuesto y conserva el SVG como fuente editable.', -1);
}

export function auditarTexto(texto, opciones = {}) {
  const raiz = path.resolve(opciones.raiz || '.');
  const readme = opciones.readme || 'README.md';
  const baseDir = path.posix.dirname(String(readme).replace(/\\/g, '/')) === '.' ? '' : path.posix.dirname(String(readme).replace(/\\/g, '/'));
  const { lineas, fuera, bloques } = leerLineas(texto);
  const encabezados = encabezadosDe(lineas, fuera);
  const hallazgos = [];
  const anotar = (codigo, categoria, severidad, mensaje, sugerencia, puntos, linea = null, archivo = null) => {
    hallazgos.push({ codigo, categoria, severidad, mensaje, sugerencia, linea, puntos, ...(archivo ? { archivo } : {}) });
  };
  const problema = opciones.brief?.documentacion?.analisisReadme?.problemas || [];
  const utiles = lineas.filter(l => l.trim()).length;
  if (utiles < 5) anotar('readme-vacio', 'claridad', 'alta', 'El README está vacío o tiene muy poco contenido.', 'Escribe al menos qué es, para quién es, una prueba y cómo empezar.', -30, 1);

  // 1. Primera pantalla: título concreto y valor en lenguaje llano.
  const h1 = encabezados.find(h => h.nivel === 1);
  if (!h1) anotar('sin-titulo', 'estructura', 'alta', 'El README no tiene un encabezado de nivel 1.', 'Abre con un H1 con el nombre del proyecto.', -3);
  else if (GENERICAS.has(normalizar(h1.texto))) anotar('titulo-generico', 'claridad', 'media', `El título «${h1.texto}» no identifica el proyecto.`, 'Usa el nombre real del proyecto, no «README» ni «Proyecto».', -4, h1.linea);
  const parrafo = primerParrafo(lineas, fuera, encabezados);
  if (!parrafo) anotar('sin-primera-pantalla', 'claridad', 'alta', 'No hay un párrafo de valor antes de la primera sección.', 'Añade una o dos frases que digan qué es, para quién es y qué resuelve, antes de instalar o explicar arquitectura.', -10, h1?.linea || 1);
  else if (GENERICOS_TEXTO.test(parrafo.texto)) anotar('valor-generico', 'claridad', 'baja', 'La primera frase es una presentación genérica.', 'Sustitúyela por un resultado concreto del proyecto.', -3, parrafo.linea);

  // 2. Prueba antes que detalle: imagen, salida o demo antes de la instalación.
  const imagenes = imagenesDe(lineas, fuera, baseDir);
  const imagenesReales = imagenes.filter(i => !i.externa || !esImagenBadge(i.ruta));
  const lineaImagen = imagenesReales.length ? Math.min(...imagenesReales.map(i => i.linea)) : null;
  const lineaDemo = buscarLinea(lineas, fuera, /\b(?:demo|ejemplo|screenshot|captura|showcase|galer[ií]a|salida|output)\b/i);
  const lineaPrueba = [lineaImagen, lineaDemo].filter(Boolean).sort((a, b) => a - b)[0] || null;
  const lineaInstalar = encabezados.find(h => INSTALAR.test(normalizar(h.texto)))?.linea
    || buscarLinea(lineas, fuera, COMANDO);
  if (!lineaPrueba) anotar('sin-prueba', 'prueba', 'media', 'No se ve una imagen, salida o demo que demuestre el proyecto.', 'Enseña el resultado real antes de explicar la arquitectura.', -6, 1);
  else if (lineaInstalar && lineaPrueba > lineaInstalar) anotar('prueba-tarde', 'prueba', 'media', 'La prueba aparece después de la instalación.', 'Adelanta una captura, salida o demo a la primera pantalla.', -4, lineaPrueba);

  // 3. Afirmaciones sin respaldo.
  const lineasConAdjetivo = new Set();
  for (let i = 0; i < lineas.length; i++) {
    if (!fuera[i] || lineasConAdjetivo.has(i + 1)) continue;
    const l = lineas[i];
    if (!ADJETIVOS.test(l)) continue;
    ADJETIVOS.lastIndex = 0;
    if (PRUEBA.test(l) || /https?:\/\//.test(l) || /`[^`]+`/.test(l)) continue;
    lineasConAdjetivo.add(i + 1);
    if (lineasConAdjetivo.size <= 6) anotar('afirmacion-sin-prueba', 'prueba', 'media', `Afirmación sin prueba: «${recortar(l, 120)}».`, 'Sustituye el adjetivo por una cifra, una salida o un enlace verificable.', -2, i + 1);
  }

  // 4. Problemas ya detectados por el extractor.
  const mapa = {
    'imagen-rota': ['prueba', 'alta', -5, 'Una imagen no existe en la ruta indicada.', 'Corrige la ruta o quita la imagen.'],
    'enlace-roto': ['prueba', 'alta', -5, 'Un enlace relativo no existe.', 'Corrige la ruta o retira el enlace.'],
    'imagen-sin-alt': ['accesibilidad', 'alta', -5, 'Una imagen no tiene texto alternativo.', 'Añade un alt que describa lo que comunica la imagen.'],
    'imagen-fuera-del-proyecto': ['portabilidad', 'media', -3, 'Una imagen sale de la raíz del proyecto.', 'Copia el recurso dentro del repositorio.'],
    'enlace-fuera-del-proyecto': ['portabilidad', 'media', -3, 'Un enlace sale de la raíz del proyecto.', 'Usa una ruta relativa dentro del repositorio.'],
    'ancla-no-encontrada': ['estructura', 'media', -3, 'Un ancla no coincide con ningún encabezado.', 'Corrige el ancla o el título de destino.'],
  };
  for (const p of problema.slice(0, 12)) {
    const m = mapa[p.tipo] || ['estructura', 'media', -2, `Problema detectado: ${p.tipo}.`, 'Revisa la línea señalada.'];
    anotar(`extractor-${p.tipo}`, m[0], m[1], `${m[3]}${p.ruta ? ` (${p.ruta})` : ''}`, m[4], m[2], p.linea || null, p.ruta || null);
  }

  // 5. Estructura y orden narrativo.
  const h1s = encabezados.filter(h => h.nivel === 1);
  if (h1s.length > 1) anotar('varios-h1', 'estructura', 'media', `Hay ${h1s.length} encabezados de nivel 1.`, 'Deja un solo H1; el resto pasa a H2 o inferior.', -3, h1s[1].linea);
  for (let i = 1; i < encabezados.length; i++) {
    if (encabezados[i].nivel - encabezados[i - 1].nivel > 1) {
      anotar('salto-encabezado', 'estructura', 'baja', `Salto de H${encabezados[i - 1].nivel} a H${encabezados[i].nivel} en «${encabezados[i].texto}».`, 'No te saltes niveles: el orden ayuda a la navegación y a los lectores de pantalla.', -2, encabezados[i].linea);
      break;
    }
  }
  const genericas = encabezados.filter(h => h.nivel >= 2 && GENERICAS.has(normalizar(h.texto)));
  if (genericas.length) anotar('encabezados-genericos', 'estructura', 'media', `Encabezados genéricos: ${genericas.slice(0, 4).map(h => `«${h.texto}»`).join(', ')}.`, 'Nombra cada sección por lo que el lector obtiene, no por una plantilla.', -2 * Math.min(genericas.length, 3), genericas[0].linea);
  const indiceInstalar = encabezados.findIndex(h => INSTALAR.test(normalizar(h.texto)));
  const indiceDetalle = encabezados.findIndex(h => DETALLE.test(normalizar(h.texto)));
  if (indiceInstalar >= 0 && indiceDetalle >= 0 && indiceInstalar > indiceDetalle) anotar('orden-narrativo', 'estructura', 'media', 'La instalación aparece después de arquitectura, API o contribución.', 'Ordena valor → prueba → mecanismo → primer uso → detalle.', -4, encabezados[indiceInstalar].linea);

  // 6. Bloques de código y primer comando.
  const sinLenguaje = bloques.filter(b => !b.info).length;
  if (sinLenguaje) anotar('codigo-sin-lenguaje', 'estructura', 'baja', `${sinLenguaje} bloque(s) de código sin lenguaje declarado.`, 'Añade el lenguaje tras las comillas invertidas para que GitHub lo resalte.', -2, bloques.find(b => !b.info)?.inicio || null);
  const hayComando = bloques.some(b => COMANDO.test(b.contenido)) || buscarLinea(lineas, fuera, COMANDO);
  const hayManifiesto = !!(opciones.brief?.tecnologia?.manifiestos?.length || opciones.brief?.uso?.instalar);
  if (!hayComando && hayManifiesto) anotar('sin-comando', 'prueba', 'media', 'No se ve el primer comando para instalar o probar el proyecto.', 'Incluye una ruta corta y copiable hasta el primer uso.', -3, 1);

  // 7. Higiene, marcadores y licencia.
  const placeholders = [];
  for (let i = 0; i < lineas.length; i++) {
    if (!fuera[i]) continue;
    if (/<!--\s*pendiente|\bTODO\b|\bTBD\b|lorem ipsum|\bXXX\b/i.test(lineas[i])) placeholders.push(i + 1);
  }
  if (placeholders.length) anotar('marcadores', 'higiene', 'alta', `Quedan marcadores de plantilla o pendientes (${placeholders.slice(0, 5).join(', ')}).`, 'Resuélvelos o retíralos antes de publicar.', -4 * Math.min(placeholders.length, 2), placeholders[0]);
  const licencia = opciones.brief?.documentacion?.licencia?.valor || opciones.brief?.documentacion?.licencia || /\b(?:licencia|license|licencia mit|apache-2\.0|gpl)\b/i.test(texto);
  if (!licencia) anotar('sin-licencia', 'higiene', 'media', 'El README no menciona la licencia y no se detectó un archivo de licencia.', 'Añade la licencia o enlaza LICENSE; sin ella no se sabe qué se puede reutilizar.', -3, null);
  const insignias = Math.max(
    opciones.brief?.documentacion?.analisisReadme?.insignias || 0,
    (texto.match(/shields\.io|badgen\.net/gi) || []).length,
  );
  if (insignias > 6) anotar('muro-insignias', 'higiene', 'media', `Hay ${insignias} insignias; pueden tapar el valor del proyecto.`, 'Conserva solo las que ayuden a decidir: versión, licencia y una o dos de estado.', -Math.min(5, 2 + Math.floor((insignias - 6) / 3)), null);

  // 8. Portabilidad del Markdown.
  const absolutas = buscarLinea(lineas, fuera, /(?:\/home\/|\/Users\/|[A-Za-z]:\\|file:\/\/|localhost|127\.0\.0\.1)/);
  if (absolutas) anotar('rutas-absolutas', 'portabilidad', 'alta', 'Hay rutas absolutas o locales en el README.', 'Usa rutas relativas al repositorio; las rutas locales no existen para quien lee.', -4, absolutas);
  const htmlActivo = buscarLinea(lineas, fuera, /<(?:script|style|iframe|form|input|video|audio)\b/i);
  if (htmlActivo) anotar('html-activo', 'portabilidad', 'alta', 'Hay HTML que GitHub elimina o sanea (script, style, iframe, formularios, vídeo o audio).', 'Usa Markdown, SVG estático o una imagen enlazada.', -4, htmlActivo);
  const targetBlank = buscarLinea(lineas, fuera, /<a\b[^>]*target\s*=\s*["']_blank/i);
  if (targetBlank) anotar('target-blank', 'portabilidad', 'baja', 'Un enlace usa target="_blank", que GitHub no conserva.', 'Quita el atributo; GitHub ya abre los enlaces externos con su propio comportamiento.', -1, targetBlank);
  const widthImg = buscarLinea(lineas, fuera, /<img\b[^>]*\bwidth\s*=/i);
  if (widthImg) anotar('width-img', 'portabilidad', 'baja', 'El atributo width de <img> está sin verificar en GitHub.', 'Prefiere width="100%" en la imagen o comprueba el resultado en la vista previa.', -1, widthImg);
  const externas = imagenes.filter(i => i.externa && !esImagenBadge(i.ruta));
  if (externas.length) anotar('imagenes-externas', 'portabilidad', 'baja', `${externas.length} imagen(es) dependen de un servicio externo.`, 'Si la imagen es parte de la identidad, cópiala al repositorio; si es un servicio, declara la dependencia.', -1, externas[0].linea);

  // 9. Peso de las imágenes referenciadas.
  let peso = 0;
  let pesada = null;
  for (const img of imagenes) {
    if (img.externa) continue;
    try {
      const abs = path.resolve(raiz, img.ruta);
      if (!abs.startsWith(raiz + path.sep) && abs !== raiz) continue;
      const st = fs.statSync(abs);
      if (!st.isFile()) continue;
      peso += st.size;
      if (st.size > 1.5 * 1024 * 1024 && (!pesada || st.size > pesada.bytes)) pesada = { ruta: img.ruta, bytes: st.size, linea: img.linea };
    } catch { /* la imagen rota ya la reporta el extractor */ }
  }
  if (pesada) anotar('imagen-pesada', 'portabilidad', 'media', `La imagen ${pesada.ruta} pesa ${(pesada.bytes / 1024 / 1024).toFixed(1)} MB.`, 'Comprime o reduce la imagen; una portada de README no necesita megabytes.', -2, pesada.linea, pesada.ruta);
  if (peso > 6 * 1024 * 1024) anotar('imagenes-peso-total', 'portabilidad', 'media', `Las imágenes del README suman ${(peso / 1024 / 1024).toFixed(1)} MB.`, 'Reduce el peso total o mueve capturas secundarias a la documentación.', -2, null);

  // 10. SVG referenciados: canvas, accesibilidad, limpieza y tamaño de texto.
  const svgs = [...new Set(imagenes.filter(i => !i.externa && /\.svg$/i.test(i.ruta)).map(i => i.ruta))].slice(0, 20);
  for (const ruta of svgs) {
    const abs = path.resolve(raiz, ruta);
    if (!abs.startsWith(raiz + path.sep)) continue;
    auditarSvg(abs, ruta, hallazgos);
  }

  // Puntuación por categoría.
  const categorias = Object.fromEntries(Object.entries(CATEGORIAS).map(([k, max]) => [k, { puntos: max, max }]));
  for (const h of hallazgos) {
    const c = categorias[h.categoria] || categorias.higiene;
    c.puntos = Math.max(0, c.puntos + h.puntos);
  }
  const puntuacionBase = Object.values(categorias).reduce((a, c) => a + c.puntos, 0);
  const puntuacion = hallazgos.some(h => h.codigo === 'readme-vacio') ? Math.min(puntuacionBase, 20) : puntuacionBase;
  const nivel = puntuacion >= 85 ? 'excelente' : puntuacion >= 70 ? 'buena' : puntuacion >= 50 ? 'mejorable' : 'floja';
  hallazgos.sort((a, b) => (SEVERIDAD[a.severidad] - SEVERIDAD[b.severidad]) || ((a.linea || 0) - (b.linea || 0)) || a.codigo.localeCompare(b.codigo));
  const altos = hallazgos.filter(h => h.severidad === 'alta').length;
  return {
    version: VERSION,
    proyecto: opciones.proyecto || path.basename(raiz),
    readme,
    puntuacion,
    nivel,
    categorias,
    hallazgos,
    resumen: `${puntuacion}/100 · ${nivel}${altos ? ` · ${altos} aviso(s) alto(s)` : ''}`,
  };
}

export function auditarReadme(raizEntrada, opciones = {}) {
  const raiz = path.resolve(raizEntrada || '.');
  if (!fs.existsSync(raiz) || !fs.statSync(raiz).isDirectory()) throw new Error(`No es una carpeta: ${raizEntrada}`);
  const readme = opciones.readme || 'README.md';
  const abs = path.resolve(raiz, readme);
  if (!abs.startsWith(raiz + path.sep) && abs !== raiz) throw new Error(`El README sale de la carpeta del proyecto: ${readme}`);
  let texto;
  try { texto = fs.readFileSync(abs, 'utf8'); } catch { throw new Error(`No se pudo leer ${readme} en ${raiz}.`); }
  let brief = opciones.brief;
  if (!brief) {
    try { brief = extract(raiz).brief; } catch { brief = null; }
  }
  return auditarTexto(texto, { raiz, readme, brief, proyecto: brief?.identidad?.nombre?.valor || brief?.proyecto || path.basename(raiz) });
}

export function informeMarkdown(r) {
  const filas = Object.entries(r.categorias).map(([k, v]) => `| ${k} | ${v.puntos}/${v.max} |`).join('\n');
  const hallazgos = r.hallazgos.length
    ? r.hallazgos.map(h => `- **${h.severidad}** · ${h.mensaje}${h.linea ? ` (línea ${h.linea})` : ''}${h.archivo ? ` · \`${h.archivo}\`` : ''}\n  - ${h.sugerencia}`).join('\n')
    : '- Sin hallazgos.';
  return `# Auditoría de ${r.proyecto}\n\n**${r.resumen}** · README: \`${r.readme}\`\n\n| Categoría | Puntos |\n|---|---|\n${filas}\n\n## Hallazgos\n\n${hallazgos}\n`;
}

async function cli(argv) {
  const args = { _: [] };
  const conValor = new Set(['--readme', '--minimo']);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json' || a === '--markdown') args[a.slice(2)] = true;
    else if (a === '-h' || a === '--help') args.help = true;
    else if (conValor.has(a)) args[a.slice(2)] = argv[++i];
    else args._.push(a);
  }
  if (args.help || !args._.length) {
    console.log(`Uso: node tools/auditor/auditar.mjs <ruta> [opciones]

Audita un README sin modificarlo: claridad, prueba, estructura, accesibilidad,
portabilidad, higiene y SVG referenciados.

Opciones:
  --readme <archivo>   README a auditar (default README.md)
  --json               Salida JSON
  --markdown           Informe Markdown
  --minimo <n>         Código 1 si la puntuación queda por debajo de n
  --help               Esta ayuda`);
    return args.help ? 0 : 1;
  }
  try {
    const r = auditarReadme(args._[0], { readme: args.readme });
    if (args.json) console.log(JSON.stringify(r, null, 2));
    else if (args.markdown) console.log(informeMarkdown(r));
    else {
      console.log(`Auditoría de ${r.proyecto} — ${r.resumen}`);
      console.log(Object.entries(r.categorias).map(([k, v]) => `${k} ${v.puntos}/${v.max}`).join(' · '));
      for (const h of r.hallazgos.slice(0, 12)) {
        console.log(`[${h.severidad}] ${h.mensaje}${h.linea ? ` (línea ${h.linea})` : ''}`);
        console.log(`  → ${h.sugerencia}`);
      }
      if (r.hallazgos.length > 12) console.log(`… y ${r.hallazgos.length - 12} hallazgo(s) más. Usa --json para el detalle.`);
    }
    if (args.minimo !== undefined) {
      const min = Number(args.minimo);
      if (!Number.isFinite(min)) { console.error(`Error: --minimo inválido «${args.minimo}».`); return 1; }
      if (r.puntuacion < min) { console.error(`Puntuación ${r.puntuacion} por debajo del mínimo ${min}.`); return 1; }
    }
    return 0;
  } catch (e) { console.error('Error:', e.message); return 1; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) cli(process.argv.slice(2)).then(c => { process.exitCode = c; });
