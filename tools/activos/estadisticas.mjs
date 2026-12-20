#!/usr/bin/env node
// SORENA — estadísticas verificables de un proyecto para activos de README.
// Solo lectura, determinista (sin fechas salvo --fecha) y sin dependencias.
// Uso: node tools/activos/estadisticas.mjs <ruta> [--out stats.json] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { IGNORE_DIRS, LANG, isSecret } from '../extractor/extract.mjs';

export const VERSION = '0.1.0';
const MAX_LECTURA = 512 * 1024;

const EXTRA_LANG = {
  '.md': 'Markdown', '.markdown': 'Markdown', '.mdx': 'Markdown',
  '.json': 'JSON', '.jsonc': 'JSON', '.yml': 'YAML', '.yaml': 'YAML', '.toml': 'TOML',
  '.txt': 'Texto', '.xml': 'XML', '.sql': 'SQL', '.graphql': 'GraphQL', '.astro': 'Astro', '.vue': 'Vue',
};
const LENGUAJE = ext => LANG[ext] || EXTRA_LANG[ext] || null;
const NO_CODIGO = new Set(['Markdown', 'Texto', 'XML']);
const ES_DATOS = new Set(['JSON', 'YAML', 'TOML']);
const ES_LENGUAJE = lang => !NO_CODIGO.has(lang) && !ES_DATOS.has(lang);
const RE_PRUEBA = /(?:\.(?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)test_[^/]+\.py$|_test\.go$|Test\.java$)/;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const posix = p => p.split(path.sep).join('/');
const contarLineas = t => (t === '' ? 0 : t.split('\n').length - (t.endsWith('\n') ? 1 : 0));

function recorrer(raiz) {
  const out = [];
  const omitidos = { porCarpeta: 0, porSeguridad: [], porEnlace: 0, porTamano: 0 };
  function rec(abs, rel) {
    let entradas;
    try { entradas = fs.readdirSync(abs, { withFileTypes: true }); } catch { return; }
    entradas.sort((a, b) => cmp(a.name, b.name));
    for (const e of entradas) {
      const r = rel ? rel + '/' + e.name : e.name;
      const a = path.join(abs, e.name);
      if (e.isSymbolicLink()) { omitidos.porEnlace++; continue; }
      if (e.isDirectory()) {
        if (IGNORE_DIRS.has(e.name)) { omitidos.porCarpeta++; continue; }
        rec(a, r);
      } else if (e.isFile()) {
        if (isSecret(e.name)) { omitidos.porSeguridad.push(r); continue; }
        let size = 0;
        try { size = fs.statSync(a).size; } catch { continue; }
        out.push({ rel: r, abs: a, bytes: size, ext: path.extname(e.name).toLowerCase() });
      }
    }
  }
  rec(raiz, '');
  out.sort((a, b) => cmp(a.rel, b.rel));
  return { archivos: out, omitidos };
}

function contarCasos(texto, ext) {
  if (/\.py$/.test(ext)) return (texto.match(/^\s*def\s+test_\w+/gm) || []).length;
  if (/\.go$/.test(ext)) return (texto.match(/\bfunc\s+Test\w+\s*\(/g) || []).length;
  if (/\.java$/.test(ext)) return (texto.match(/@Test\b/g) || []).length;
  return (texto.match(/\b(?:test|it)\s*\(/g) || []).length;
}

function leerManifiesto(root) {
  const leer = rel => { try { return fs.readFileSync(path.join(root, rel), 'utf8'); } catch { return null; } };
  const tomlSeccion = (texto, nombre) => {
    const m = new RegExp('^\\[' + nombre.replace(/\./g, '\\.') + '\\]\\s*$', 'm').exec(texto);
    if (!m) return '';
    const resto = texto.slice(m.index + m[0].length);
    const fin = resto.search(/^\[/m);
    return fin < 0 ? resto : resto.slice(0, fin);
  };
  const tomlCadena = (seccion, clave) => {
    const m = seccion.match(new RegExp('^\\s*' + clave + '\\s*=\\s*["\']([^"\']*)["\']', 'm'));
    return m ? m[1] : null;
  };
  const contarListaToml = (seccion, clave) => {
    const m = seccion.match(new RegExp('^\\s*' + clave + '\\s*=\\s*\\[([\\s\\S]*?)\\]', 'm'));
    return m ? (m[1].match(/["'][^"']+["']/g) || []).length : 0;
  };

  const pkg = leer('package.json');
  if (pkg) {
    try {
      const j = JSON.parse(pkg);
      return {
        nombre: j.name || null, version: j.version || null,
        descripcion: j.description || null, licencia: typeof j.license === 'string' ? j.license : (j.license?.type || null),
        repositorio: typeof j.repository === 'string' ? j.repository : (j.repository?.url || null),
        dependencias: Object.keys(j.dependencies || {}).length,
        dependenciasDesarrollo: Object.keys(j.devDependencies || {}).length,
        fuente: 'package.json',
      };
    } catch { /* se intenta con otros manifiestos */ }
  }
  const py = leer('pyproject.toml');
  if (py) {
    const sec = tomlSeccion(py, 'project') || tomlSeccion(py, 'tool.poetry');
    if (sec) return {
      nombre: tomlCadena(sec, 'name'), version: tomlCadena(sec, 'version'),
      descripcion: tomlCadena(sec, 'description'), licencia: tomlCadena(sec, 'license'),
      repositorio: null, dependencias: contarListaToml(sec, 'dependencies'), dependenciasDesarrollo: 0,
      fuente: 'pyproject.toml',
    };
  }
  const cargo = leer('Cargo.toml');
  if (cargo) {
    const sec = tomlSeccion(cargo, 'package');
    if (sec) return {
      nombre: tomlCadena(sec, 'name'), version: tomlCadena(sec, 'version'),
      descripcion: tomlCadena(sec, 'description'), licencia: tomlCadena(sec, 'license'),
      repositorio: tomlCadena(sec, 'repository'), dependencias: 0, dependenciasDesarrollo: 0,
      fuente: 'Cargo.toml',
    };
  }
  return null;
}

function leerGit(root) {
  if (!fs.existsSync(path.join(root, '.git'))) return { disponible: false, razon: 'no hay carpeta .git' };
  const git = args => {
    const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', timeout: 3000 });
    return r.status === 0 ? r.stdout.trim() : null;
  };
  const commits = git(['rev-list', '--count', 'HEAD']);
  if (commits === null) return { disponible: false, razon: 'git no respondió o el repositorio no tiene commits' };
  return {
    disponible: true,
    commits: Number(commits) || 0,
    rama: git(['rev-parse', '--abbrev-ref', 'HEAD']),
    ultimoCommit: git(['log', '-1', '--format=%cs']),
    fuente: 'git (solo lectura)',
  };
}

function leerReadme(root) {
  const rel = ['README.md', 'readme.md', 'README.markdown'].find(n => fs.existsSync(path.join(root, n)));
  if (!rel) return { ruta: null, lineas: 0, palabras: 0, secciones: 0, imagenes: 0, enlaces: 0 };
  const t = fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n?/g, '\n');
  return {
    ruta: rel,
    lineas: contarLineas(t),
    palabras: (t.match(/\S+/g) || []).length,
    secciones: (t.match(/^#{1,6}\s+/gm) || []).length,
    imagenes: (t.match(/!\[[^\]]*\]\([^)]*\)|<img\b/gi) || []).length,
    enlaces: (t.match(/(?<!!)\[[^\]]+\]\([^)]*\)|<a\b[^>]*\bhref\s*=/gi) || []).length,
  };
}

export function calcularEstadisticas(raiz) {
  const root = path.resolve(raiz);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error(`No es una carpeta: ${raiz}`);
  const { archivos, omitidos } = recorrer(root);
  const lenguajes = new Map();
  const porExtension = new Map();
  const lineas = { codigo: 0, documentacion: 0, datos: 0, total: 0 };
  const pruebas = { archivos: 0, casos: 0, lista: [] };
  let bytes = 0;

  for (const f of archivos) {
    bytes += f.bytes;
    const pe = porExtension.get(f.ext) || { extension: f.ext || '(sin extensión)', archivos: 0, bytes: 0 };
    pe.archivos++; pe.bytes += f.bytes; porExtension.set(f.ext, pe);

    const lang = LENGUAJE(f.ext);
    let texto = null;
    if (lang || RE_PRUEBA.test(f.rel)) {
      if (f.bytes > MAX_LECTURA) omitidos.porTamano++;
      else { try { texto = fs.readFileSync(f.abs, 'utf8'); } catch { texto = null; } }
    }
    if (lang) {
      if (texto !== null) {
        const n = contarLineas(texto);
        lineas.total += n;
        if (NO_CODIGO.has(lang)) lineas.documentacion += n;
        else if (ES_DATOS.has(lang)) lineas.datos += n;
        else lineas.codigo += n;
      }
      if (ES_LENGUAJE(lang)) {
        const l = lenguajes.get(lang) || { nombre: lang, archivos: 0, bytes: 0, lineas: 0 };
        l.archivos++; l.bytes += f.bytes;
        if (texto !== null) l.lineas += contarLineas(texto);
        lenguajes.set(lang, l);
      }
    }
    if (RE_PRUEBA.test(f.rel)) {
      pruebas.archivos++;
      if (texto !== null) { const c = contarCasos(texto, f.ext); pruebas.casos += c; pruebas.lista.push({ ruta: f.rel, casos: c }); }
    }
  }

  const totalBytesLenguajes = [...lenguajes.values()].reduce((a, l) => a + l.bytes, 0) || 1;
  const lenguajesOrdenados = [...lenguajes.values()]
    .sort((a, b) => b.bytes - a.bytes || cmp(a.nombre, b.nombre))
    .map(l => ({ ...l, porcentaje: Math.round((l.bytes / totalBytesLenguajes) * 1000) / 10 }));
  const extensiones = [...porExtension.values()].sort((a, b) => b.archivos - a.archivos || cmp(a.extension, b.extension));

  const manifiesto = leerManifiesto(root);
  const nombre = manifiesto?.nombre || path.basename(root);

  return {
    esquema: 1,
    generador: { herramienta: 'sorena-estadisticas', version: VERSION },
    proyecto: { nombre, carpeta: path.basename(root), descripcion: manifiesto?.descripcion || null, version: manifiesto?.version || null, licencia: manifiesto?.licencia || null, repositorio: manifiesto?.repositorio || null, fuente: manifiesto?.fuente || 'nombre de la carpeta' },
    archivos: { total: archivos.length, bytes, carpetasOmitidas: omitidos.porCarpeta, enlacesOmitidos: omitidos.porEnlace, secretosOmitidos: omitidos.porSeguridad.length, demasiadoGrandes: omitidos.porTamano },
    lineas,
    lenguajes: lenguajesOrdenados,
    extensiones: extensiones.slice(0, 12),
    pruebas,
    readme: leerReadme(root),
    dependencias: manifiesto ? { total: manifiesto.dependencias + manifiesto.dependenciasDesarrollo, produccion: manifiesto.dependencias, desarrollo: manifiesto.dependenciasDesarrollo, fuente: 'package.json' } : { total: null, fuente: null },
    git: leerGit(root),
    fuentes: {
      conteo: 'recorrido de archivos; excluye .git, node_modules, dist, build, coverage y similares',
      lenguajes: 'extensión de archivo; porcentaje por bytes',
      lineas: 'líneas de archivos de texto de hasta 512 kB; Markdown y texto van a documentación',
      pruebas: 'archivos *.test.*, *.spec.*, test_*.py, *_test.go, Test.java; casos por test( e it( u homólogos',
      readme: 'README.md en la raíz',
    },
  };
}

function cli(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') args.out = argv[++i];
    else if (a === '--json') args.json = true;
    else if (a === '-h' || a === '--help') args.help = true;
    else args._.push(a);
  }
  if (args.help || !args._.length) {
    console.log('Uso: node estadisticas.mjs <ruta> [--out archivo.json] [--json]');
    return args.help ? 0 : 1;
  }
  let s;
  try { s = calcularEstadisticas(args._[0]); } catch (e) { console.error('Error:', e.message); return 1; }
  const texto = JSON.stringify(s, null, 2) + '\n';
  if (args.out) { fs.writeFileSync(args.out, texto); console.log(`Estadísticas escritas en ${args.out}`); }
  if (args.json || !args.out) process.stdout.write(texto);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = cli(process.argv.slice(2));
