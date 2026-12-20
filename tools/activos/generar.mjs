#!/usr/bin/env node
// SORENA — generador de activos para README: estadísticas, tarjetas, insignias y animaciones.
// Genera en una carpeta propia (por defecto <proyecto>/assets), con manifiesto y guía de uso.
// Uso: node tools/activos/generar.mjs <ruta> [--out carpeta] [--recetas todas|stats,lenguajes,...]
//      [--temas claro,oscuro] [--paleta sorena] [--tokens archivo.json] [--motor auto|ruta|paquete]
//      [--formato png|webp|jpeg] [--anim gif|apng|svg-animado] [--fps 10] [--duracion 2.4]
//      [--html plantilla.html] [--ancho 1200] [--alto auto] [--alt "texto"] [--titulo "texto"] [--subtitulo "texto"] [--fecha AAAA-MM-DD] [--forzar]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { calcularEstadisticas } from './estadisticas.mjs';
import { svgEstadisticas, svgLenguajes, svgInsignias, svgSeparador, svgCabecera, altEstadisticas, altCabecera, formatoNumero, formatoVersion } from './svg.mjs';
import { htmlHero, htmlAnimacion, HERO, ANIMACION, altHero, altAnimacion } from './html.mjs';
import { detectarMotor, renderizar } from './motor.mjs';

export const VERSION = '0.3.0';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const posix = p => p.split(path.sep).join('/');
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

export const RECETAS = {
  stats: { nombre: 'Tarjeta de estadísticas', tipo: 'nativo', formatos: ['svg'], descripcion: 'Proyecto, versión, archivos, líneas de código, lenguajes y casos de prueba.' },
  lenguajes: { nombre: 'Barras de lenguajes', tipo: 'nativo', formatos: ['svg'], descripcion: 'Barra apilada por bytes y leyenda con los seis lenguajes principales.' },
  insignias: { nombre: 'Insignias', tipo: 'nativo', formatos: ['svg'], descripcion: 'Píldoras individuales: archivos, líneas, lenguajes, pruebas, versión y licencia.' },
  separador: { nombre: 'Separador', tipo: 'nativo', formatos: ['svg'], descripcion: 'Línea fina con los tres acentos de la paleta.' },
  cabecera: { nombre: 'Cabecera de sección', tipo: 'nativo', formatos: ['svg'], descripcion: 'Título y subtítulo sobre canvas de 1200 unidades, listo para encabezar una sección del README.' },
  hero: { nombre: 'Portada', tipo: 'motor', formatos: ['png', 'webp', 'jpeg'], descripcion: 'Tarjeta grande con nombre, propósito y cifras; la rasteriza el motor.' },
  animacion: { nombre: 'Animación', tipo: 'motor', formatos: ['gif', 'apng', 'svg-animado'], descripcion: 'Banner animado con puntos que palpitan; GIF, APNG o SVG animado.' },
};
export const RECETAS_NATIVAS = ['stats', 'lenguajes', 'insignias', 'separador', 'cabecera'];
export const RECETAS_MOTOR = ['hero', 'animacion'];

export function cargarPaleta({ paleta = 'sorena', tokens } = {}) {
  if (tokens) {
    let t;
    try { t = JSON.parse(fs.readFileSync(tokens, 'utf8')); } catch (e) { throw new Error(`No se pudo leer --tokens ${tokens}: ${e.message}`); }
    t = t.temas ? t.temas[paleta] || Object.values(t.temas)[0] : t;
    for (const nombre of ['claro', 'oscuro']) {
      const x = t[nombre];
      if (!x) throw new Error(`La paleta personalizada no define «${nombre}».`);
      for (const k of ['fondo', 'tarjeta', 'linea', 'tinta', 'tenue']) if (typeof x[k] !== 'string') throw new Error(`Falta ${nombre}.${k} en la paleta.`);
      if (!Array.isArray(x.acentos) || !x.acentos.length || !Array.isArray(x.grafica) || !x.grafica.length) throw new Error(`Faltan ${nombre}.acentos o ${nombre}.grafica.`);
    }
    return { nombre: t.nombre || 'personalizada', tokens: t };
  }
  const base = JSON.parse(fs.readFileSync(path.join(DIR, 'temas.json'), 'utf8')).temas;
  if (!base[paleta]) throw new Error(`Paleta desconocida: ${paleta}. Disponibles: ${Object.keys(base).join(', ')}`);
  return { nombre: base[paleta].nombre, tokens: base[paleta] };
}

const altLenguajes = s => s.lenguajes.length
  ? `Distribución de lenguajes de ${s.proyecto.nombre} por bytes: ${s.lenguajes.slice(0, 6).map(l => `${l.nombre} ${l.porcentaje} %`).join(', ')}.`
  : `Distribución de lenguajes de ${s.proyecto.nombre}: sin lenguajes detectados.`;

const EXT_FORMATO = { png: 'png', webp: 'webp', jpeg: 'jpg', svg: 'svg', gif: 'gif', apng: 'apng', 'svg-animado': 'svg' };

function normalizarTemas(valor) {
  if (!valor) return ['claro', 'oscuro'];
  const lista = String(valor).split(',').map(s => s.trim()).filter(Boolean);
  for (const t of lista) if (!['claro', 'oscuro'].includes(t)) throw new Error(`Tema desconocido: ${t} (usa claro u oscuro).`);
  return lista;
}

function normalizarRecetas(valor) {
  if (!valor || valor === 'todas') return 'todas';
  const lista = Array.isArray(valor) ? valor : String(valor).split(',').map(s => s.trim()).filter(Boolean);
  for (const id of lista) if (!RECETAS[id] && id !== 'personalizado') throw new Error(`Receta desconocida: ${id}. Disponibles: ${Object.keys(RECETAS).join(', ')}`);
  return lista;
}

function leerManifiesto(out) {
  const p = path.join(out, 'activos.json');
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { throw new Error(`El manifiesto ${p} no es JSON válido; revísalo antes de continuar.`); }
}

function bloquePicture(entradaClaro, entradaOscuro, alt, temaClaro) {
  const oscuro = entradaOscuro?.ruta;
  const imagen = `<img alt="${alt}" src="${entradaClaro.ruta}"${temaClaro ? '' : ''}>`;
  if (!oscuro) return `![${alt}](${entradaClaro.ruta})`;
  return `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="${oscuro}">\n  <img alt="${alt}" src="${entradaClaro.ruta}" width="100%">\n</picture>`;
}

function generarGuia(manifiesto, prefijo, outRel) {
  const A = manifiesto.archivos;
  const ruta = a => `${prefijo}${a.ruta}`;
  const buscar = (receta, tema, sub) => {
    const xs = A.filter(a => a.receta === receta && (!tema || a.tema === tema) && (!sub || a.ruta.includes(sub)));
    return xs;
  };
  const par = (receta, sub) => {
    const claro = buscar(receta, 'claro', sub)[0];
    const oscuro = buscar(receta, 'oscuro', sub)[0];
    return { claro, oscuro };
  };
  const lineas = [];
  lineas.push(`# Activos generados — ${manifiesto.proyecto}`, '');
  lineas.push(`Generado por SORENA el ${manifiesto.generado_en}${manifiesto.motor ? ` con ${manifiesto.motor.nombre} ${manifiesto.motor.version}` : ' con el generador SVG nativo'}.`);
  lineas.push('Estas imágenes las generó el agente (o el motor del titular a petición suya): **no son arte original** y no sustituyen a las imágenes propias de la persona. No las edites a mano: regenéralas.', '');

  lineas.push('## Archivos', '', '| Archivo | Receta | Tema | Formato | Tamaño | Alt | Fidelidad |', '|---|---|---|---|---|---|---|');
  for (const a of A) lineas.push(`| \`${a.ruta}\` | ${a.receta} | ${a.tema || '—'} | ${a.formato} | ${a.bytes} B | ${a.alt.replace(/\|/g, '\\|')} | ${a.fidelidad} |`);
  lineas.push('');

  lineas.push('## Uso en el README', '', 'Copia el fragmento que corresponda. Las rutas son relativas a la raíz del proyecto.', '');
  const stats = par('stats');
  if (stats.claro || stats.oscuro) {
    lineas.push('### Tarjeta de estadísticas', '', '```html');
    lineas.push(bloquePicture({ ...(stats.claro || stats.oscuro), ruta: ruta(stats.claro || stats.oscuro) }, stats.oscuro ? { ruta: ruta(stats.oscuro) } : null, (stats.claro || stats.oscuro).alt));
    lineas.push('```', '');
  }
  const len = par('lenguajes');
  if (len.claro || len.oscuro) {
    lineas.push('### Barras de lenguajes', '', '```html');
    lineas.push(bloquePicture({ ...(len.claro || len.oscuro), ruta: ruta(len.claro || len.oscuro) }, len.oscuro ? { ruta: ruta(len.oscuro) } : null, (len.claro || len.oscuro).alt));
    lineas.push('```', '');
  }
  const hero = par('hero');
  if (hero.claro || hero.oscuro) {
    lineas.push('### Portada', '', '```html');
    lineas.push(bloquePicture({ ...(hero.claro || hero.oscuro), ruta: ruta(hero.claro || hero.oscuro) }, hero.oscuro ? { ruta: ruta(hero.oscuro) } : null, (hero.claro || hero.oscuro).alt));
    lineas.push('```', '');
  }
  const anim = buscar('animacion');
  if (anim.length) {
    lineas.push('### Animación', '', 'Fidelidad: **sin verificar** en GitHub (animación en SVG/APNG/GIF dentro de README, pendiente de la prueba real).', '', '```html');
    for (const a of anim) lineas.push(`<!-- tema ${a.tema || 'único'} -->\n![${a.alt}](${ruta(a)})\n`);
    lineas.push('```', '');
  }
  const insignias = buscar('insignias');
  if (insignias.length) {
    lineas.push('### Insignias', '', '```html');
    const claves = [...new Set(insignias.map(a => a.ruta.replace(/^badge-/, '').replace(/-(claro|oscuro)\.svg$/, '')))];
    for (const clave of claves) {
      const c = insignias.find(a => a.tema === 'claro' && a.ruta.includes(`badge-${clave}-`));
      const o = insignias.find(a => a.tema === 'oscuro' && a.ruta.includes(`badge-${clave}-`));
      const base = c || o;
      if (o && c) {
        lineas.push(`<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="${ruta(o)}">\n  <img alt="${c.alt}" src="${ruta(c)}">\n</picture>`);
      } else lineas.push(`<img alt="${base.alt}" src="${ruta(base)}">`);
    }
    lineas.push('```', '');
  }
  const sep = par('separador');
  if (sep.claro || sep.oscuro) {
    lineas.push('### Separador', '', '```html');
    lineas.push(bloquePicture({ ...(sep.claro || sep.oscuro), ruta: ruta(sep.claro || sep.oscuro) }, sep.oscuro ? { ruta: ruta(sep.oscuro) } : null, (sep.claro || sep.oscuro).alt));
    lineas.push('```', '');
  }
  const cab = par('cabecera');
  if (cab.claro || cab.oscuro) {
    lineas.push('### Cabecera de sección', '', '```html');
    lineas.push(bloquePicture({ ...(cab.claro || cab.oscuro), ruta: ruta(cab.claro || cab.oscuro) }, cab.oscuro ? { ruta: ruta(cab.oscuro) } : null, (cab.claro || cab.oscuro).alt));
    lineas.push('```', '');
  }
  const pers = buscar('personalizado');
  if (pers.length) {
    lineas.push('### Activo personalizado', '', '```html');
    for (const a of pers) lineas.push(`![${a.alt}](${ruta(a)})`);
    lineas.push('```', '');
  }

  const e = manifiesto.estadisticas;
  lineas.push('## Datos contados', '', '| Dato | Valor |', '|---|---|');
  if (e.version) lineas.push(`| Versión | ${formatoVersion(e.version)} |`);
  if (e.licencia) lineas.push(`| Licencia | ${e.licencia} |`);
  lineas.push(`| Archivos | ${formatoNumero(e.archivos)} |`);
  lineas.push(`| Líneas de código | ${formatoNumero(e.lineas)} |`);
  lineas.push(`| Lenguajes | ${e.lenguajes.length ? e.lenguajes.map(l => `${l.nombre} ${l.porcentaje} %`).join(', ') : 'sin detectar'} |`);
  lineas.push(`| Casos de prueba detectados | ${formatoNumero(e.pruebas)} |`);
  lineas.push(`| README | ${e.readme.lineas} líneas, ${e.readme.secciones} secciones |`);
  if (e.git && e.git.commits !== undefined) lineas.push(`| Commits | ${formatoNumero(e.git.commits)} |`);
  lineas.push('', 'Fuente: `tools/activos/estadisticas.mjs` (solo lectura). El detalle y las reglas de conteo están en el manifiesto `activos.json`.', '');

  lineas.push('## Regenerar', '', '```bash', manifiesto.comando, '```', '');
  lineas.push(`El manifiesto \`activos.json\` (en \`${outRel || '.'}\`) registra hash, receta, paleta, motor y fecha de cada archivo; compruébalo con \`node tools/activos/verificar.mjs ${prefijo.replace(/\/$/, '') || '.'}\`.`, '');
  if (manifiesto.avisos.length) {
    lineas.push('## Avisos', '');
    for (const a of manifiesto.avisos) lineas.push(`- ${a}`);
    lineas.push('');
  }
  return lineas.join('\n');
}

export async function generarActivos(opciones = {}) {
  const raiz = path.resolve(opciones.raiz || '.');
  if (!fs.existsSync(raiz) || !fs.statSync(raiz).isDirectory()) throw new Error(`No es una carpeta: ${opciones.raiz}`);
  const out = path.resolve(opciones.out || path.join(raiz, 'assets'));
  const fecha = opciones.fecha || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error(`Fecha inválida: ${fecha} (usa AAAA-MM-DD).`);
  const temas = normalizarTemas(opciones.temas);
  const paleta = cargarPaleta({ paleta: opciones.paleta, tokens: opciones.tokens });
  const stats = calcularEstadisticas(raiz);
  const avisos = [];

  const { motor, intentos } = await detectarMotor({ preferido: opciones.motor, raiz });
  if (opciones.motor && !motor) throw new Error(`No se pudo cargar el motor «${opciones.motor}»: ${intentos[0]?.error || 'desconocido'}`);

  let recetas = normalizarRecetas(opciones.recetas);
  if (recetas === 'todas') {
    recetas = [...RECETAS_NATIVAS, ...(motor ? RECETAS_MOTOR : [])];
    if (!motor) avisos.push('No se detectó motor de renderizado: se omitieron hero y animacion (siguen disponibles las recetas SVG nativas).');
  }
  for (const id of recetas) {
    if (RECETAS[id]?.tipo === 'motor' && !motor) {
      throw new Error(`La receta «${id}» necesita un motor de renderizado. Indica --motor <ruta|paquete> o define SORENA_MOTOR.`);
    }
  }
  if (opciones.html) {
    if (!motor) throw new Error('--html necesita un motor de renderizado. Indica --motor <ruta|paquete>.');
    if (!recetas.includes('personalizado')) recetas = [...recetas, 'personalizado'];
  }

  const formatoHero = opciones.formato || 'png';
  if (recetas.includes('hero') && !RECETAS.hero.formatos.includes(formatoHero)) throw new Error(`Formato de portada no soportado: ${formatoHero}. Usa ${RECETAS.hero.formatos.join(', ')}.`);
  if (recetas.includes('personalizado') && !['png', 'webp', 'jpeg', 'gif', 'apng', 'svg-animado'].includes(formatoHero)) throw new Error(`Formato no soportado para --html: ${formatoHero}.`);
  const formatoAnim = opciones.anim || 'gif';
  if (!RECETAS.animacion.formatos.includes(formatoAnim)) throw new Error(`Formato de animación no soportado: ${formatoAnim}. Usa ${RECETAS.animacion.formatos.join(', ')}.`);
  const fps = Number(opciones.fps || 10), duracion = Number(opciones.duracion || 2.4);

  const pendientes = [];
  let motorUsado = false;
  const añadir = (rutaRel, contenido, meta) => pendientes.push({ ruta: rutaRel, contenido, ...meta });

  for (const receta of recetas) {
    if (receta === 'stats') {
      for (const tema of temas) añadir(`stats-${tema}.svg`, svgEstadisticas(stats, paleta.tokens[tema]), {
        receta, formato: 'svg', tema, ancho: 860, alto: 300, alt: altEstadisticas(stats), descripcion: RECETAS.stats.descripcion, fidelidad: 'documentada' });
    } else if (receta === 'lenguajes') {
      for (const tema of temas) añadir(`lenguajes-${tema}.svg`, svgLenguajes(stats, paleta.tokens[tema]), {
        receta, formato: 'svg', tema, ancho: 860, alto: 220, alt: altLenguajes(stats), descripcion: RECETAS.lenguajes.descripcion, fidelidad: 'documentada' });
    } else if (receta === 'separador') {
      for (const tema of temas) añadir(`separador-${tema}.svg`, svgSeparador(paleta.tokens[tema]), {
        receta, formato: 'svg', tema, ancho: 900, alto: 24, alt: 'Separador: línea fina con tres puntos de color.', descripcion: RECETAS.separador.descripcion, fidelidad: 'documentada' });
    } else if (receta === 'insignias') {
      for (const tema of temas) for (const b of svgInsignias(stats, paleta.tokens[tema])) añadir(`badge-${b.clave}-${tema}.svg`, b.svg, {
        receta, formato: 'svg', tema, ancho: null, alto: 28, alt: b.alt, descripcion: RECETAS.insignias.descripcion, fidelidad: 'documentada' });
    } else if (receta === 'cabecera') {
      const titulo = opciones.titulo || stats.proyecto.nombre;
      const subtitulo = opciones.subtitulo !== undefined ? opciones.subtitulo : (stats.proyecto.descripcion || '');
      for (const tema of temas) añadir(`cabecera-${tema}.svg`, svgCabecera(titulo, subtitulo, paleta.tokens[tema]), {
        receta, formato: 'svg', tema, ancho: 1200, alto: 180, alt: altCabecera(titulo, subtitulo), descripcion: RECETAS.cabecera.descripcion, fidelidad: 'documentada' });
    } else if (receta === 'hero') {
      for (const tema of temas) {
        const html = htmlHero(stats, paleta.tokens[tema]);
        motorUsado = true;
        const salida = await renderizar(motor, html, { formato: formatoHero, ancho: HERO.ancho, alto: HERO.alto, fondo: paleta.tokens[tema].fondo });
        añadir(`hero-${tema}.${EXT_FORMATO[formatoHero]}`, salida, {
          receta, formato: formatoHero, tema, ancho: HERO.ancho, alto: HERO.alto, alt: altHero(stats),
          descripcion: RECETAS.hero.descripcion, fidelidad: 'documentada', motor: `${motor.nombre} ${motor.version}` });
      }
    } else if (receta === 'animacion') {
      for (const tema of temas) {
        const html = htmlAnimacion(stats, paleta.tokens[tema]);
        motorUsado = true;
        const salida = await renderizar(motor, html, { formato: formatoAnim, ancho: ANIMACION.ancho, alto: ANIMACION.alto, fps, duracion, fondo: paleta.tokens[tema].fondo });
        añadir(`animacion-${tema}.${EXT_FORMATO[formatoAnim]}`, salida, {
          receta, formato: formatoAnim === 'svg-animado' ? 'svg' : formatoAnim, tema, ancho: ANIMACION.ancho, alto: ANIMACION.alto,
          alt: altAnimacion(stats), descripcion: RECETAS.animacion.descripcion, fidelidad: 'sin verificar',
          nota: 'La animación en README de GitHub no se verificó (tarea E).', motor: `${motor.nombre} ${motor.version}` });
      }
    } else if (receta === 'personalizado') {
      const html = fs.readFileSync(opciones.html, 'utf8');
      const formato = opciones.formato || 'png';
      motorUsado = true;
      const salida = await renderizar(motor, html, { formato, ancho: Number(opciones.ancho || 1200), alto: opciones.alto || 'auto', fps, duracion });
      const fmtAnim = ['gif', 'apng', 'svg-animado'].includes(formato);
      const fmtExt = EXT_FORMATO[formato] || 'png';
      añadir(`personalizado.${fmtExt}`, salida, {
        receta, formato: fmtAnim ? (formato === 'svg-animado' ? 'svg' : formato) : formato, tema: null,
        ancho: Number(opciones.ancho || 1200), alto: opciones.alto === 'auto' || !opciones.alto ? null : Number(opciones.alto),
        alt: opciones.alt || 'Activo personalizado generado con el motor.', descripcion: 'Plantilla HTML propia renderizada por el motor.',
        fidelidad: fmtAnim ? 'sin verificar' : 'documentada', motor: `${motor.nombre} ${motor.version}` });
    }
  }
  if (!pendientes.length) throw new Error('Nada que generar: no hay recetas activas.');

  // Protección: no sobrescribir archivos ajenos al manifiesto.
  const previo = leerManifiesto(out);
  const permitidos = new Set((previo?.archivos || []).map(a => a.ruta));
  if (!opciones.forzar) {
    for (const p of pendientes) {
      const abs = path.join(out, p.ruta);
      if (fs.existsSync(abs) && !permitidos.has(p.ruta)) {
        throw new Error(`Ya existe ${path.join(out, p.ruta)} y no figura en activos.json. Usa --forzar solo si quieres reemplazarlo.`);
      }
    }
  }

  fs.mkdirSync(out, { recursive: true });
  const entradas = new Map((previo?.archivos || []).filter(a => fs.existsSync(path.join(out, a.ruta)) && !pendientes.some(p => p.ruta === a.ruta)).map(a => [a.ruta, a]));
  for (const p of pendientes) {
    const buf = Buffer.isBuffer(p.contenido) ? p.contenido : Buffer.from(String(p.contenido), 'utf8');
    fs.writeFileSync(path.join(out, p.ruta), buf);
    entradas.set(p.ruta, {
      ruta: p.ruta, receta: p.receta, formato: p.formato, tema: p.tema, ancho: p.ancho, alto: p.alto,
      bytes: buf.length, sha256: sha256(buf), alt: p.alt, descripcion: p.descripcion, fidelidad: p.fidelidad,
      ...(p.nota ? { nota: p.nota } : {}), ...(p.motor ? { motor: p.motor } : {}),
    });
  }
  const archivos = [...entradas.values()].sort((a, b) => (a.ruta < b.ruta ? -1 : a.ruta > b.ruta ? 1 : 0));

  let outRel = posix(path.relative(raiz, out));
  if (outRel.startsWith('..')) outRel = path.basename(out);
  const prefijo = outRel === '' || outRel === '.' ? '' : outRel.replace(/\/?$/, '/');
  const comando = ['node tools/activos/generar.mjs <proyecto>', opciones.recetas && opciones.recetas !== 'todas' ? `--recetas ${recetas.join(',')}` : null,
    opciones.out ? `--out ${outRel}` : null, opciones.temas ? `--temas ${temas.join(',')}` : null, opciones.paleta ? `--paleta ${opciones.paleta}` : null,
    opciones.tokens ? `--tokens ${opciones.tokens}` : null, opciones.motor ? `--motor ${opciones.motor}` : null,
    opciones.formato ? `--formato ${opciones.formato}` : null, opciones.anim ? `--anim ${opciones.anim}` : null,
    opciones.titulo ? `--titulo ${opciones.titulo}` : null, opciones.subtitulo ? `--subtitulo ${opciones.subtitulo}` : null,
    opciones.html ? `--html ${opciones.html}` : null].filter(Boolean).join(' ');

  const manifiesto = {
    esquema: 1,
    comando,
    proyecto: stats.proyecto.nombre,
    generador: { herramienta: 'sorena-activos', version: VERSION },
    generado_en: fecha,
    paleta: { nombre: paleta.nombre },
    motor: motorUsado && motor ? { nombre: motor.nombre, version: motor.version, via: motor.via } : null,
    estadisticas: {
      version: stats.proyecto.version, licencia: stats.proyecto.licencia,
      archivos: stats.archivos.total, bytes: stats.archivos.bytes, lineas: stats.lineas.codigo,
      lenguajes: stats.lenguajes.map(l => ({ nombre: l.nombre, porcentaje: l.porcentaje, bytes: l.bytes, archivos: l.archivos })),
      pruebas: stats.pruebas.casos, readme: stats.readme, git: stats.git, fuentes: stats.fuentes,
    },
    recetas: [...new Set(archivos.map(a => a.receta))],
    archivos,
    avisos,
  };
  fs.writeFileSync(path.join(out, 'activos.json'), JSON.stringify(manifiesto, null, 2) + '\n');
  fs.writeFileSync(path.join(out, 'activos.md'), generarGuia(manifiesto, prefijo, outRel));

  return { out, outRel, manifiesto, generados: pendientes.map(p => p.ruta), avisos };
}

// ---------- CLI ----------
async function cli(argv) {
  const args = { _: [] };
  const conValor = new Set(['--out', '--recetas', '--temas', '--paleta', '--tokens', '--motor', '--formato', '--anim', '--fps', '--duracion', '--html', '--ancho', '--alto', '--alt', '--fecha', '--titulo', '--subtitulo']);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--forzar') args.forzar = true;
    else if (a === '-h' || a === '--help') args.help = true;
    else if (conValor.has(a)) args[a.slice(2)] = argv[++i];
    else args._.push(a);
  }
  if (args.help || !args._.length) {
    console.log(`Uso: node tools/activos/generar.mjs <ruta> [opciones]

Recetas: ${Object.entries(RECETAS).map(([k, v]) => `${k} (${v.tipo})`).join(', ')} · todas
Opciones:
  --out <carpeta>        Destino (por defecto <ruta>/assets)
  --recetas <lista>      todas (default) o lista separada por comas
  --temas <lista>        claro, oscuro o claro,oscuro (default ambos)
  --paleta <nombre>      Paleta de tools/activos/temas.json (default sorena)
  --tokens <archivo>     Paleta propia {claro:{...}, oscuro:{...}}
  --motor <ruta|paquete> Motor de renderizado (auto: MINASUKI_RENDER_PATH, ~/Minasuki Render, minasuki-render)
  --formato <fmt>        Portada: png (default), webp, jpeg
  --anim <fmt>           Animación: gif (default), apng, svg-animado
  --fps <n> --duracion <s>  Parámetros de la animación (10, 2.4)
  --html <archivo>       Plantilla HTML propia para renderizar con el motor
  --titulo "texto"       Título de la receta cabecera (default: nombre del proyecto)
  --subtitulo "texto"    Subtítulo de la receta cabecera (default: descripción del proyecto)
  --ancho <px> --alto <px|auto> --alt "texto"  Para --html
  --fecha AAAA-MM-DD     Fecha del manifiesto (default hoy)
  --forzar               Sobrescribir archivos que no figuran en activos.json`);
    return args.help ? 0 : 1;
  }
  return generarActivos({
    raiz: args._[0], out: args.out, recetas: args.recetas, temas: args.temas, paleta: args.paleta, tokens: args.tokens,
    motor: args.motor, formato: args.formato, anim: args.anim, fps: args.fps, duracion: args.duracion, html: args.html,
    ancho: args.ancho, alto: args.alto, alt: args.alt, fecha: args.fecha, forzar: args.forzar, titulo: args.titulo, subtitulo: args.subtitulo,
  }).then(r => {
    const motor = r.manifiesto.motor;
    console.log(`Activos en ${r.out}${r.outRel ? ` (${r.outRel})` : ''}`);
    console.log(`Generados: ${r.generados.length} · Recetas: ${r.manifiesto.recetas.join(', ')}`);
    console.log(`Paleta: ${r.manifiesto.paleta.nombre} · Motor: ${motor ? `${motor.nombre} ${motor.version}` : 'nativo (SVG)'}`);
    for (const a of r.avisos) console.log(`Aviso: ${a}`);
    console.log('Manifiesto: activos.json · Guía: activos.md');
    return 0;
  }).catch(e => { console.error('Error:', e.message); return 1; });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) cli(process.argv.slice(2)).then(c => { process.exitCode = c; });
