#!/usr/bin/env node
// SORENA — selector del "guiño" (marca discreta con uno o los tres iconos).
// Decide qué icono y dónde, de forma elegida o aleatoria-con-semilla, y produce el fragmento de Markdown + un informe.
// Reglas: ver references/marca-y-personajes.md. Sin dependencias.
// Uso: node elegir.mjs --proyecto NOMBRE [--es-mio] [--brief project-brief.json]
//        [--icono soi|rena|nagi|los-tres|aleatorio|ninguno] [--ubicacion pie|separador|secreto|aleatoria]
//        [--semilla TEXTO] [--ruta-recursos assets/sorena] [--ancho N] [--pista TEXTO] [--config marca.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = path.resolve(AQUI, '../../identity/marca/marca.json');

// FNV-1a de 32 bits: simple, estable y sin dependencias. Misma semilla, misma elección.
export function hash32(texto) {
  let h = 0x811c9dc5;
  for (const b of Buffer.from(String(texto), 'utf8')) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

const esc = c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function esPropietario(cfg, o) {
  if (o.esMio) return { valor: true, fuente: 'declarado por la persona' };
  const t = cfg.titulares, id = (o.brief && o.brief.identidad) || {};
  const val = k => (id[k] && id[k].valor != null ? String(id[k].valor).toLowerCase() : null);
  let visto = false;
  // 1) cuenta de GitHub en repositorio, autoría o web
  for (const cuenta of (t.cuentas_github || []).map(c => c.toLowerCase())) {
    for (const k of ['repositorio', 'autoria', 'web']) {
      const v = val(k); if (v == null) continue; visto = true;
      if (new RegExp(`(github\\.com[/:]|^|[^a-z0-9-])${esc(cuenta)}([/.\\s<]|$)`).test(v)) return { valor: true, fuente: `detectado en ${k} (${cuenta})` };
    }
  }
  // 2) alias en la autoría, o como ámbito npm del nombre (@alias/paquete)
  for (const alias of (t.alias || []).map(a => a.toLowerCase())) {
    const a = val('autoria'), n = val('nombre'); if (a != null || n != null) visto = true;
    if (a != null && new RegExp(`(^|[^a-z0-9-])${esc(alias)}([^a-z0-9-]|$)`).test(a)) return { valor: true, fuente: `detectado en autoria (alias ${alias})` };
    if (n != null && n.startsWith(`@${alias}/`)) return { valor: true, fuente: `detectado en el ámbito npm @${alias}/` };
  }
  return { valor: false, fuente: visto ? 'ninguna cuenta ni alias titular coincide' : 'sin información de autoría' };
}

const picture = (cfg, id, ruta, ancho, estilo) => {
  const ic = vista(cfg, id, estilo), base = path.posix.basename;
  return `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="${ruta}/${base(ic.png.dark)}">\n  <img alt="${ic.alt}" src="${ruta}/${base(ic.png.light)}" width="${ancho}">\n</picture>`;
};

// El sub-icono representa al personaje sin nombrarlo: su texto alternativo es solo el símbolo.
function vista(cfg, id, estilo) {
  const i = cfg.iconos[id];
  if (estilo !== 'subicono') return i;
  if (!i.subicono) throw new Error(`«${id}» no tiene sub-icono.`);
  return { alt: i.subicono.alt, png: i.subicono };
}

const DONDE = {
  pie: 'Al final del README, después de la última sección.',
  separador: 'Entre dos secciones; la persona decide cuáles.',
  secreto: 'Cerca del final, antes del pie. Queda plegado y se abre al pulsarlo.',
};

// Personajes propios: carpeta con imágenes del usuario. Admite nombre.png o nombre-light.png + nombre-dark.png.
export function cargarPropios(carpeta) {
  const iconos = {};
  for (const f of fs.readdirSync(carpeta).sort()) {
    const m = f.match(/^(.+?)(?:-(light|dark))?\.(png|svg|webp|jpg|jpeg|gif)$/i);
    if (!m) continue;
    const i = (iconos[m[1]] ||= { personaje: m[1], alt: m[1], archivos: {} });
    i.archivos[(m[2] || 'base').toLowerCase()] = f;
  }
  if (!Object.keys(iconos).length) throw new Error(`No hay imágenes en ${carpeta}`);
  for (const i of Object.values(iconos)) {
    const a = i.archivos, l = a.light || a.base || a.dark, d = a.dark || a.base || a.light;
    i.png = { light: l, dark: d };
  }
  return iconos;
}

export function elegir(opts, cfg = JSON.parse(fs.readFileSync(CONFIG, 'utf8'))) {
  const modo = opts.personajes;
  if (modo && !['sorena', 'propios', 'ninguno'].includes(modo)) throw new Error(`Modo de personajes desconocido: ${modo}`);
  if (modo === 'ninguno') return { estado: 'sin-marca', motivo: 'la persona eligió no usar personajes' };
  let origenBase = 'identity/marca/';
  if (modo === 'propios') {
    if (!opts.carpetaPropios) throw new Error('Falta la carpeta de tus personajes (--propios).');
    cfg = { ...cfg, iconos: cargarPropios(opts.carpetaPropios) };
    origenBase = opts.carpetaPropios.replace(/\/+$/, '') + '/';
  }
  const ids = Object.keys(cfg.iconos), avisos = [];
  const proyecto = opts.proyecto || (opts.brief && opts.brief.proyecto);
  if (!proyecto) throw new Error('Falta el nombre del proyecto (--proyecto o --brief).');
  if (opts.icono === 'ninguno') return { estado: 'sin-marca', motivo: 'la persona eligió no poner marca' };

  const prop = modo === 'propios' ? { valor: true, fuente: 'personajes del propio usuario' } : esPropietario(cfg, opts);
  if (!prop.valor && !modo) {
    return { estado: 'preguntar', propietario: prop, opciones: ['sorena', 'propios', 'ninguno'],
      motivo: 'Pregunta qué personajes usar: los de SORENA (opcionales), los propios o ninguno.' };
  }
  if (!prop.valor && !cfg.terceros_permitidos) {
    return { estado: 'no-autorizado', propietario: prop, licencia: cfg.licencia,
      motivo: 'El proyecto no es del titular y la licencia de los personajes sigue pendiente; no se coloca ninguna marca.' };
  }
  if (modo !== 'propios' && !prop.valor && opts.comercial) {
    return { estado: 'requiere-permiso', propietario: prop, licencia: cfg.licencia,
      motivo: 'Los personajes SORENA son de uso no comercial. Para un proyecto comercial hay que pedir permiso antes al titular.' };
  }
  const estilo = opts.estilo || 'icono';
  if (!['icono', 'subicono'].includes(estilo)) throw new Error(`Estilo desconocido: ${estilo}`);
  const semilla = opts.semilla || proyecto;
  const modoIcono = opts.icono || 'aleatorio';
  let iconos;
  if (modoIcono === 'los-tres') iconos = ids;
  else if (modoIcono === 'aleatorio') iconos = [ids[hash32(semilla + '|icono') % ids.length]];
  else if (ids.includes(modoIcono)) iconos = [modoIcono];
  else throw new Error(`Icono desconocido: ${modoIcono}`);

  let ubic = opts.ubicacion || 'aleatoria';
  if (ubic === 'aleatoria') ubic = cfg.ubicaciones[hash32(semilla + '|ubicacion') % cfg.ubicaciones.length];
  if (!cfg.ubicaciones.includes(ubic)) throw new Error(`Ubicación desconocida: ${ubic}`);

  let ancho = opts.ancho ?? (estilo === 'subicono' ? cfg.tamano_minimo_px : cfg.ancho_por_defecto_px[ubic]);
  if (ancho < cfg.tamano_minimo_px) { avisos.push(`El ancho pedido (${ancho}px) es menor que el mínimo legible (${cfg.tamano_minimo_px}px); se usó el mínimo.`); ancho = cfg.tamano_minimo_px; }
  const ruta = (opts.rutaRecursos || 'assets/sorena').replace(/\/+$/, '');
  const pics = iconos.map(id => picture(cfg, id, ruta, ancho, estilo)).join('\n');
  const pista = opts.pista || '·';
  const markdown = ubic === 'secreto' ? `<details>\n<summary>${pista}</summary>\n\n${pics}\n\n</details>` : pics;

  const archivos = iconos.flatMap(id => ['light', 'dark'].map(t => ({ origen: `${origenBase}${vista(cfg, id, estilo).png[t]}`, destino: `${ruta}/${path.posix.basename(vista(cfg, id, estilo).png[t])}` })));
  avisos.push('El atributo width de <img> figura como "sin verificar" en references/github-markdown.md.');
  if (ubic === 'secreto' && pista.length < 3) avisos.push('El texto del plegable es mínimo; un lector de pantalla lo anunciará de forma poco útil. Considera una pista con palabras.');
  if (modo !== 'propios' && cfg.licencia.estado !== 'definitiva') avisos.push('Licencia de los personajes SORENA: uso no comercial. Para uso comercial, pedir permiso al titular. Condiciones provisionales.');
  if (modo !== 'propios' && cfg.titulares.estado !== 'confirmado') avisos.push('La lista de cuentas titulares está por confirmar.');

  const unicos = [...new Map(archivos.map(a => [a.destino, a])).values()];
  const nombres = iconos.map(id => cfg.iconos[id].personaje).join(', ');
  const como = opts.ubicacion && opts.ubicacion !== 'aleatoria' ? 'elegida' : 'por semilla';
  return {
    estado: 'ok', propietario: prop, semilla, iconos, ubicacion: ubic, ancho, markdown, archivos_a_copiar: unicos, avisos,
    informe: `${modo === 'propios' ? 'Personajes propios' : 'Marca SORENA'}: ${nombres} · ubicación «${ubic}» (${como}). ${DONDE[ubic]} Recursos a copiar: ${unicos.length} archivos en ${ruta}/.`,
  };
}

function cli(argv) {
  const o = {}; const flag = { '--es-mio': 'esMio', '--comercial': 'comercial' };
  const val = { '--proyecto': 'proyecto', '--icono': 'icono', '--ubicacion': 'ubicacion', '--semilla': 'semilla', '--ruta-recursos': 'rutaRecursos', '--pista': 'pista', '--ancho': 'ancho', '--brief': 'brief', '--config': 'config', '--personajes': 'personajes', '--estilo': 'estilo', '--propios': 'carpetaPropios' };
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (flag[a]) o[flag[a]] = true; else if (val[a]) o[val[a]] = argv[++i]; else { console.error(`Argumento desconocido: ${a}`); return 1; } }
  try {
    if (o.ancho != null) o.ancho = +o.ancho;
    if (o.brief) o.brief = JSON.parse(fs.readFileSync(o.brief, 'utf8'));
    const cfg = o.config ? JSON.parse(fs.readFileSync(o.config, 'utf8')) : undefined;
    const r = elegir(o, cfg);
    process.stdout.write(JSON.stringify(r, null, 2) + '\n');
    return ['no-autorizado', 'preguntar', 'requiere-permiso'].includes(r.estado) ? 3 : 0;
  } catch (e) { console.error('Error:', e.message); return 1; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = cli(process.argv.slice(2));
