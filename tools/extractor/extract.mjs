#!/usr/bin/env node
// SORENA — extractor de información y estructura de un proyecto.
// Solo lectura. Sin dependencias (probado con Node 22). Devuelve HECHOS con evidencia; no sugiere ni diseña.
// Uso: node extract.mjs <ruta> [--out carpeta] [--depth 3] [--max-files 5000] [--stdout]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const VERSION = '1.0.0';
const LIMITS = { maxFiles: 5000, maxRead: 256 * 1024, depth: 3 };
export const IGNORE_DIRS = new Set(['.git', 'node_modules', '.hg', '.svn', 'dist', 'build', 'target', '__pycache__', '.next', '.cache', '.venv', 'venv', 'coverage', '.idea', '.vscode', 'sorena-output']);

// Archivos que NUNCA se leen. Aviso aprendido de la referencia estudiada: no se veta "token" por nombre,
// porque ignoraría archivos legítimos de diseño como tokens.json.
const SECRET = [/^\.env(\..+)?$/i, /\.(pem|key|p12|pfx|jks|keystore|crt|cer|der|csr|gpg|asc)$/i, /^id_(rsa|ed25519|ecdsa)/i,
  /^credentials/i, /^\.(npmrc|pypirc|netrc|htpasswd)$/i, /service-account.*\.json$/i, /^kubeconfig$/i, /\.(tfstate|tfvars)$/i];
const ENV_EXAMPLE = /^\.env\.(example|sample|template)$/i;
export const isSecret = n => !ENV_EXAMPLE.test(n) && SECRET.some(r => r.test(n));

const ev = (valor, estado, fuente, razon) => ({ valor, estado, fuente, ...(razon ? { razon } : {}) });
const posix = p => p.split(path.sep).join('/');
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// ---------- .gitignore (subconjunto: patrones simples, ancla, dir, negación, * ** ?) ----------
function globToRe(g) {
  let r = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*') { if (g[i + 1] === '*') { r += '.*'; i++; if (g[i + 1] === '/') i++; } else r += '[^/]*'; }
    else if (c === '?') r += '[^/]';
    else r += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + r + '$');
}
function compileIgnore(text) {
  const rules = [];
  for (let line of text.split(/\r?\n/)) {
    line = line.replace(/\s+$/, '');
    if (!line || line.startsWith('#')) continue;
    let neg = false; if (line.startsWith('!')) { neg = true; line = line.slice(1); }
    const dirOnly = line.endsWith('/'); if (dirOnly) line = line.slice(0, -1);
    const anchored = line.includes('/'); line = line.replace(/^\//, '');
    rules.push({ neg, dirOnly, anchored, re: globToRe(line) });
  }
  return rules;
}
function gitIgnored(rules, rel, isDir) {
  let res = false;
  for (const r of rules) {
    if (r.dirOnly && !isDir) continue;
    const target = r.anchored ? rel : path.posix.basename(rel);
    if (r.re.test(target)) res = !r.neg;
  }
  return res;
}

// ---------- recorrido ----------
function scan(root, opts) {
  const gi = fs.existsSync(path.join(root, '.gitignore')) ? compileIgnore(fs.readFileSync(path.join(root, '.gitignore'), 'utf8')) : [];
  const files = []; // {rel, size}
  const omitidos = { gitignore: 0, carpetasPorDefecto: 0, seguridad: [], limite: false };
  let dirs = 0;
  function rec(abs, rel, depth) {
    const node = { nombre: rel === '' ? path.basename(root) : path.basename(rel), tipo: 'carpeta', hijos: [] };
    let entries; try { entries = fs.readdirSync(abs, { withFileTypes: true }); } catch { node.omitido = 'sin permiso'; return node; }
    entries.sort((a, b) => cmp(a.name, b.name));
    let ocultos = 0;
    for (const e of entries) {
      const r = rel ? rel + '/' + e.name : e.name;
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) {
        if (IGNORE_DIRS.has(e.name)) { omitidos.carpetasPorDefecto++; continue; }
        if (gitIgnored(gi, r, true)) { omitidos.gitignore++; continue; }
        dirs++;
        const child = rec(path.join(abs, e.name), r, depth + 1);
        if (depth + 1 > opts.depth) { ocultos += 1; } else node.hijos.push(child);
      } else if (e.isFile()) {
        if (isSecret(e.name)) { omitidos.seguridad.push(r); node.hijos.push({ nombre: e.name, tipo: 'archivo', omitido: 'seguridad' }); continue; }
        if (gitIgnored(gi, r, false)) { omitidos.gitignore++; continue; }
        if (files.length >= opts.maxFiles) { omitidos.limite = true; continue; }
        let size = 0; try { size = fs.statSync(path.join(abs, e.name)).size; } catch {}
        files.push({ rel: r, size });
        if (depth + 1 <= opts.depth) node.hijos.push({ nombre: e.name, tipo: 'archivo', tamano: size });
        else ocultos += 1;
      }
    }
    if (ocultos) node.masNiveles = ocultos;
    return node;
  }
  const tree = rec(root, '', 0);
  files.sort((a, b) => cmp(a.rel, b.rel));
  return { tree, files, omitidos, dirs };
}

// ---------- lectura segura ----------
function makeReader(root, omitidos) {
  const trunc = [];
  const read = rel => {
    if (isSecret(path.basename(rel))) return null;
    const abs = path.join(root, rel);
    try {
      const st = fs.statSync(abs); if (!st.isFile()) return null;
      if (st.size > LIMITS.maxRead) { trunc.push(rel); return null; }
      return fs.readFileSync(abs, 'utf8');
    } catch { return null; }
  };
  return { read, trunc };
}
const lineOf = (text, re) => { const i = text.split(/\r?\n/).findIndex(l => re.test(l)); return i < 0 ? null : i + 1; };
const src = (file, text, re) => { const n = text && re ? lineOf(text, re) : null; return n ? `${file}:${n}` : file; };

// ---------- enlaces del proyecto ----------
// Normaliza URLs de repositorio (git+, ssh, atajos de GitHub/GitLab/Codeberg) a https sin .git.
export function normalizarUrl(texto) {
  let t = String(texto || '').trim();
  if (!t) return null;
  t = t.replace(/^git\+/i, '')
    .replace(/^github:/i, 'https://github.com/')
    .replace(/^gitlab:/i, 'https://gitlab.com/')
    .replace(/^bitbucket:/i, 'https://bitbucket.org/')
    .replace(/^codeberg:/i, 'https://codeberg.org/')
    .replace(/^ssh:\/\/git@/i, 'https://')
    .replace(/^git:\/\//i, 'https://')
    .replace(/^git@([^:]+):/i, 'https://$1/');
  if (!/^https?:\/\//i.test(t)) return null;
  return t.replace(/\/+$/, '').replace(/\.git$/i, '');
}

export function proveedorDe(url) {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return null; }
}

// Deriva enlaces verificables a partir del brief: repositorio, última versión, releases, web e incidencias.
export function enlacesDeProyecto(brief = {}) {
  const id = brief.identidad || {};
  const valor = k => (id[k] && id[k].valor != null && String(id[k].valor).trim() ? String(id[k].valor).trim() : null);
  const repoUrl = normalizarUrl(valor('repositorio'));
  const web = normalizarUrl(valor('web')) || valor('web');
  const incidencias = valor('incidencias') || null;
  const version = valor('version');
  const proveedor = repoUrl ? proveedorDe(repoUrl) : null;
  let releases = null, ultimaVersion = null, versionTag = null, issues = incidencias;
  if (repoUrl) {
    const tag = version ? (/^v/i.test(version) ? version : `v${version}`) : null;
    if (proveedor === 'github.com') {
      releases = `${repoUrl}/releases`;
      ultimaVersion = `${repoUrl}/releases/latest`;
      issues = issues || `${repoUrl}/issues`;
      if (tag) versionTag = `${repoUrl}/releases/tag/${encodeURIComponent(tag)}`;
    } else if (proveedor === 'gitlab.com') {
      releases = `${repoUrl}/-/releases`;
      issues = issues || `${repoUrl}/-/issues`;
      if (tag) versionTag = `${repoUrl}/-/releases/${encodeURIComponent(tag)}`;
    } else if (proveedor === 'codeberg.org') {
      releases = `${repoUrl}/releases`;
      issues = issues || `${repoUrl}/issues`;
      if (tag) versionTag = `${repoUrl}/releases/tag/${encodeURIComponent(tag)}`;
    } else {
      issues = issues || `${repoUrl}/issues`;
    }
  }
  return {
    repositorio: repoUrl, proveedor, web, version, versionTag, releases, ultimaVersion, issues,
    fuente: repoUrl ? 'manifiesto' : 'no declarada',
  };
}

const normalizarCampo = (idn, clave, valor, archivo, texto, re) => {
  if (valor == null || valor === '') return;
  const limpio = normalizarUrl(valor) || String(valor).trim();
  if (limpio) idn(clave, limpio, archivo, texto, re);
};

// ---------- manifiestos ----------
function tomlSection(text, name) {
  const m = new RegExp('^\\[' + name.replace(/\./g, '\\.') + '\\]\\s*$', 'm').exec(text);
  if (!m) return '';
  const resto = text.slice(m.index + m[0].length);
  const fin = resto.search(/^\[/m);
  return fin < 0 ? resto : resto.slice(0, fin);
}
const tomlStr = (sec, key) => { const m = sec.match(new RegExp('^\\s*' + key + '\\s*=\\s*"([^"]*)"', 'm')); return m ? m[1] : null; };

function leerManifiestos(files, read) {
  const has = n => files.find(f => f.rel === n);
  const out = { identidad: {}, tecnologia: {}, uso: {}, tipos: [], manifiestos: [] };
  const idn = (k, v, f, t, re) => { if (v != null && v !== '' && !out.identidad[k]) out.identidad[k] = ev(v, 'observado', src(f, t, re)); };

  if (has('package.json')) {
    const t = read('package.json'); out.manifiestos.push('package.json');
    let p = null; try { p = JSON.parse(t); } catch { out.identidad.errores = [ev('package.json no es JSON válido', 'observado', 'package.json')]; }
    if (p) {
      idn('nombre', p.name, 'package.json', t, /"name"\s*:/); idn('descripcion', p.description, 'package.json', t, /"description"\s*:/);
      idn('version', p.version, 'package.json', t, /"version"\s*:/);
      const lic = typeof p.license === 'string' ? p.license : p.license && p.license.type; idn('licencia', lic, 'package.json', t, /"license"\s*:/);
      const aut = typeof p.author === 'string' ? p.author : p.author && p.author.name; idn('autoria', aut, 'package.json', t, /"author"\s*:/);
      const repo = typeof p.repository === 'string' ? p.repository : p.repository && p.repository.url; normalizarCampo(idn, 'repositorio', repo, 'package.json', t, /"repository"\s*:/);
      normalizarCampo(idn, 'web', p.homepage, 'package.json', t, /"homepage"\s*:/);
      const inc = typeof p.bugs === 'string' ? p.bugs : p.bugs && p.bugs.url; normalizarCampo(idn, 'incidencias', inc, 'package.json', t, /"bugs"\s*:/);
      const deps = Object.keys(p.dependencies || {}), dev = Object.keys(p.devDependencies || {});
      out.tecnologia.dependencias = ev(deps.slice(0, 20), 'observado', src('package.json', t, /"dependencies"\s*:/), deps.length > 20 ? `${deps.length} en total` : undefined);
      out.tecnologia.dependenciasDesarrollo = ev(dev.length, 'observado', 'package.json');
      if (p.engines) out.tecnologia.runtime = ev(p.engines, 'observado', src('package.json', t, /"engines"\s*:/));
      if (p.type) out.tecnologia.tipoModulo = ev(p.type, 'observado', src('package.json', t, /"type"\s*:/));
      if (p.scripts) out.uso.scripts = ev(p.scripts, 'observado', src('package.json', t, /"scripts"\s*:/));
      if (p.bin) out.uso.bin = ev(typeof p.bin === 'string' ? { [p.name]: p.bin } : p.bin, 'observado', src('package.json', t, /"bin"\s*:/));
      const entrada = p.main || p.module || (p.exports && 'exports'); if (entrada) out.uso.entrada = ev(entrada, 'observado', src('package.json', t, /"(main|module|exports)"\s*:/));
      out.uso.instalar = ev('npm install', 'inferido', 'package.json', 'hay package.json; el gestor real no consta');
      const all = new Set([...deps, ...dev]);
      if (p.bin) out.tipos.push({ tipo: 'herramienta de línea de comandos', razon: 'package.json declara "bin"', fuente: 'package.json' });
      if (p.main || p.exports || p.module) out.tipos.push({ tipo: 'biblioteca', razon: 'package.json declara punto de entrada main/exports/module', fuente: 'package.json' });
      const bot = ['discord.js', 'eris', 'telegraf', 'grammy', '@slack/bolt', 'node-telegram-bot-api'].find(x => all.has(x));
      if (bot) out.tipos.push({ tipo: 'bot o integración', razon: `depende de ${bot}`, fuente: 'package.json' });
      const app = ['express', 'fastify', 'koa', 'next', 'vite', 'react', 'vue', 'svelte', 'electron'].find(x => all.has(x));
      if (app) out.tipos.push({ tipo: 'aplicación o servicio', razon: `depende de ${app}`, fuente: 'package.json' });
    }
  }
  if (has('pyproject.toml')) {
    const t = read('pyproject.toml'); out.manifiestos.push('pyproject.toml');
    if (t) {
      const sec = tomlSection(t, 'project') || tomlSection(t, 'tool.poetry');
      idn('nombre', tomlStr(sec, 'name'), 'pyproject.toml', t, /^\s*name\s*=/); idn('descripcion', tomlStr(sec, 'description'), 'pyproject.toml', t, /^\s*description\s*=/);
      idn('version', tomlStr(sec, 'version'), 'pyproject.toml', t, /^\s*version\s*=/);
      const urls = tomlSection(t, 'project.urls') || tomlSection(t, 'tool.poetry.urls');
      if (urls) {
        normalizarCampo(idn, 'web', tomlStr(urls, 'Homepage') || tomlStr(urls, 'homepage'), 'pyproject.toml', t, /homepage/i);
        normalizarCampo(idn, 'repositorio', tomlStr(urls, 'Repository') || tomlStr(urls, 'Source') || tomlStr(urls, 'repository') || tomlStr(urls, 'source'), 'pyproject.toml', t, /repository|source/i);
        normalizarCampo(idn, 'incidencias', tomlStr(urls, 'Issues') || tomlStr(urls, 'issues'), 'pyproject.toml', t, /issues/i);
      }
      const rp = tomlStr(sec, 'requires-python'); if (rp) out.tecnologia.runtime = ev({ python: rp }, 'observado', src('pyproject.toml', t, /requires-python/));
      out.uso.instalar = out.uso.instalar || ev('pip install .', 'inferido', 'pyproject.toml', 'hay pyproject.toml');
      if (/^\[project\.scripts\]/m.test(t) || /^\[tool\.poetry\.scripts\]/m.test(t)) out.tipos.push({ tipo: 'herramienta de línea de comandos', razon: 'pyproject declara scripts', fuente: 'pyproject.toml' });
      else out.tipos.push({ tipo: 'biblioteca', razon: 'pyproject sin scripts', fuente: 'pyproject.toml' });
    }
  }
  if (has('Cargo.toml')) {
    const t = read('Cargo.toml'); out.manifiestos.push('Cargo.toml');
    if (t) {
      const sec = tomlSection(t, 'package');
      idn('nombre', tomlStr(sec, 'name'), 'Cargo.toml', t, /^\s*name\s*=/); idn('descripcion', tomlStr(sec, 'description'), 'Cargo.toml', t, /^\s*description\s*=/);
      idn('version', tomlStr(sec, 'version'), 'Cargo.toml', t, /^\s*version\s*=/); idn('licencia', tomlStr(sec, 'license'), 'Cargo.toml', t, /^\s*license\s*=/);
      normalizarCampo(idn, 'repositorio', tomlStr(sec, 'repository'), 'Cargo.toml', t, /^\s*repository\s*=/);
      normalizarCampo(idn, 'web', tomlStr(sec, 'homepage'), 'Cargo.toml', t, /^\s*homepage\s*=/);
      out.uso.instalar = out.uso.instalar || ev('cargo build', 'inferido', 'Cargo.toml', 'hay Cargo.toml');
      if (has('src/main.rs') || /^\[\[bin\]\]/m.test(t)) out.tipos.push({ tipo: 'herramienta de línea de comandos', razon: 'existe src/main.rs o [[bin]]', fuente: 'Cargo.toml' });
      if (has('src/lib.rs')) out.tipos.push({ tipo: 'biblioteca', razon: 'existe src/lib.rs', fuente: 'src/lib.rs' });
    }
  }
  if (has('go.mod')) {
    const t = read('go.mod'); out.manifiestos.push('go.mod');
    const m = t && t.match(/^module\s+(\S+)/m); if (m) idn('nombre', m[1], 'go.mod', t, /^module\s/);
    out.uso.instalar = out.uso.instalar || ev('go build ./...', 'inferido', 'go.mod', 'hay go.mod');
  }
  // addons/packs de Minecraft Bedrock (manifest.json con header y modules)
  for (const f of files.filter(f => /(^|\/)manifest\.json$/.test(f.rel)).slice(0, 5)) {
    const t = read(f.rel); let j = null; try { j = JSON.parse(t); } catch {}
    if (j && j.format_version && j.header && j.modules) { out.tipos.push({ tipo: 'contenido (pack o addon)', razon: 'manifest.json con header y modules', fuente: f.rel }); idn('nombre', j.header.name, f.rel, t, /"name"/); idn('version', Array.isArray(j.header.version) ? j.header.version.join('.') : j.header.version, f.rel, t, /"version"/); break; }
  }
  if (files.some(f => f.rel.endsWith('.ipynb'))) out.tipos.push({ tipo: 'investigación o experimento', razon: 'hay notebooks .ipynb', fuente: files.find(f => f.rel.endsWith('.ipynb')).rel });
  if (has('Dockerfile')) out.tipos.push({ tipo: 'aplicación o servicio', razon: 'existe Dockerfile', fuente: 'Dockerfile' });
  return out;
}

// ---------- README ----------
const limpia = s => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, '').replace(/[*_`~]/g, '').trim();
function slug(t) { return limpia(t).toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').trim().replace(/\s/g, '-'); }
const esExterna = t => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(t);
const attr = (tag, name) => { const m = tag.match(new RegExp('\\b' + name + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i')); return m ? (m[2] ?? m[3]) : null; };

function analizarReadme(root, rel, text) {
  const dir = path.posix.dirname(rel);
  const lines = text.split(/\r?\n/);
  const r = { archivo: rel, lineas: lines.length, encabezados: [], imagenes: [], enlacesRelativos: 0, insignias: 0, picture: { usa: false, fuentesTema: [] }, bloquesCodigo: { total: 0, lenguajes: [] },
    alertas: 0, plegables: 0, mermaid: 0, problemas: [] };
  const anchors = new Set(), seen = new Map(), linksInternos = [], linksRel = [];
  let fence = null, proposito = null;
  const langs = new Set();
  lines.forEach((ln, i) => {
    const n = i + 1;
    const f = ln.match(/^\s*(`{3,}|~{3,})\s*([\w+#.-]*)/);
    if (f) { if (!fence) { fence = f[1][0]; r.bloquesCodigo.total++; if (f[2]) langs.add(f[2].toLowerCase()); if (f[2] === 'mermaid') r.mermaid++; } else if (f[1][0] === fence) fence = null; return; }
    if (fence) return;
    const h = ln.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (h) { const s = slug(h[2]); const c = seen.get(s) || 0; seen.set(s, c + 1); anchors.add(c ? `${s}-${c}` : s); r.encabezados.push({ nivel: h[1].length, texto: limpia(h[2]), linea: n }); }
    const body = ln.replace(/`[^`]*`/g, m => ' '.repeat(m.length)); // el código en línea no cuenta como imagen, enlace ni HTML
    if (/^\s*>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i.test(ln)) r.alertas++;
    if (/<details\b/i.test(body)) r.plegables++;
    for (const m of body.matchAll(/<a\b[^>]*\b(?:name|id)\s*=\s*"([^"]+)"/gi)) anchors.add(m[1].toLowerCase());
    for (const m of body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) r.imagenes.push({ tipo: 'markdown', ruta: m[2], alt: m[1], linea: n });
    for (const m of body.matchAll(/<img\b[^>]*>/gi)) r.imagenes.push({ tipo: 'html', ruta: attr(m[0], 'src'), alt: attr(m[0], 'alt'), linea: n });
    for (const m of body.matchAll(/<source\b[^>]*>/gi)) { r.picture.usa = true; const media = attr(m[0], 'media'); if (media && /prefers-color-scheme/i.test(media)) r.picture.fuentesTema.push({ media, srcset: attr(m[0], 'srcset'), linea: n }); }
    for (const m of body.matchAll(/(?<!!)\[[^\]]+\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) (m[1].startsWith('#') ? linksInternos : linksRel).push({ t: m[1], linea: n });
    for (const m of body.matchAll(/<a\b[^>]*\bhref\s*=\s*"([^"]+)"/gi)) (m[1].startsWith('#') ? linksInternos : linksRel).push({ t: m[1], linea: n });
    if (!proposito && !r.encabezados.some(x => x.nivel === 1 && x.linea > n)) {
      const t = ln.trim();
      if (t && !/^(#|<|!|\[!\[|\||[-*+]\s|\d+\.\s|---|===|\[!|>\s*\[!)/.test(t) && !/^\[[^\]]+\]:\s/.test(t) && r.encabezados.length) {
        let k = i, acc = [];
        while (k < lines.length && lines[k].trim() && !/^(#|```|<|\|)/.test(lines[k].trim())) { acc.push(lines[k].trim().replace(/^>\s?/, '')); k++; }
        proposito = { valor: limpia(acc.join(' ')), linea: n };
      } else if (!proposito && /^>\s+[^[]/.test(t) && r.encabezados.length) proposito = { valor: limpia(t.replace(/^>\s*/, '')), linea: n };
    }
  });
  r.bloquesCodigo.lenguajes = [...langs].sort();
  r.proposito = proposito;
  const abs = ruta => { const clean = decodeURI(ruta.split('#')[0].split('?')[0]); return clean.startsWith('/') ? path.posix.normalize(clean.slice(1)) : path.posix.normalize(path.posix.join(dir, clean)); };
  const existe = ruta => { const p = abs(ruta); if (p.startsWith('..')) return 'fuera'; return fs.existsSync(path.join(root, p)) ? 'si' : 'no'; };
  for (const im of r.imagenes) {
    if (!im.ruta) { r.problemas.push({ tipo: 'imagen-sin-ruta', linea: im.linea }); continue; }
    if (/shields\.io|badge\.fury|badgen\.net|img\.shields|\/badge\//i.test(im.ruta)) r.insignias++;
    if (im.alt === null || im.alt === '') r.problemas.push({ tipo: 'imagen-sin-alt', ruta: im.ruta, linea: im.linea });
    if (!esExterna(im.ruta)) { const e = existe(im.ruta); if (e !== 'si') r.problemas.push({ tipo: e === 'fuera' ? 'imagen-fuera-del-proyecto' : 'imagen-rota', ruta: im.ruta, linea: im.linea }); }
  }
  for (const ft of r.picture.fuentesTema) {
    const ruta = (ft.srcset || '').split(',')[0].trim().split(/\s+/)[0];
    if (ruta && !esExterna(ruta)) { const e = existe(ruta); if (e !== 'si') r.problemas.push({ tipo: e === 'fuera' ? 'imagen-fuera-del-proyecto' : 'imagen-rota', ruta, linea: ft.linea, nota: 'srcset de <source>' }); }
  }
  for (const l of linksRel) {
    if (esExterna(l.t)) continue; r.enlacesRelativos++;
    const e = existe(l.t); if (e !== 'si') r.problemas.push({ tipo: e === 'fuera' ? 'enlace-fuera-del-proyecto' : 'enlace-roto', ruta: l.t, linea: l.linea });
  }
  for (const l of linksInternos) {
    const a = decodeURIComponent(l.t.slice(1)).toLowerCase(); if (a && !anchors.has(a)) r.problemas.push({ tipo: 'ancla-no-encontrada', ruta: l.t, linea: l.linea, nota: 'inferido: regla de anclas de la documentación de GitHub; guiones bajos sin verificar' });
  }
  r.problemas.sort((a, b) => a.linea - b.linea || cmp(a.tipo, b.tipo));
  return r;
}

// ---------- lenguajes ----------
export const LANG = { '.js': 'JavaScript', '.mjs': 'JavaScript', '.cjs': 'JavaScript', '.jsx': 'JavaScript', '.ts': 'TypeScript', '.tsx': 'TypeScript', '.py': 'Python', '.rs': 'Rust', '.go': 'Go', '.java': 'Java', '.kt': 'Kotlin', '.c': 'C', '.cpp': 'C++', '.cs': 'C#', '.rb': 'Ruby', '.php': 'PHP', '.sh': 'Shell', '.html': 'HTML', '.css': 'CSS', '.lua': 'Lua', '.swift': 'Swift' };
const IMG = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.avif']);
const ROLES = { src: 'código fuente', lib: 'código fuente', docs: 'documentación', doc: 'documentación', test: 'pruebas', tests: 'pruebas', scripts: 'scripts', assets: 'recursos', images: 'imágenes', img: 'imágenes', examples: 'ejemplos', example: 'ejemplos', bin: 'ejecutables', config: 'configuración', templates: 'plantillas', public: 'archivos públicos', fonts: 'fuentes' };

// ---------- marca e icono existentes ----------
const MARCA_IMG = new Set(['.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.avif']);
const RE_ICONO = /(?:^|[-_.])(favicon|icon|icono|isotipo|appicon|app-icon|symbol)(?:[-_.@]|$)/i;
const RE_LOGO = /(?:^|[-_.])(logo|logotipo|imagotipo|wordmark|brand|marca|emblema)(?:[-_.@]|$)/i;
const RE_BANNER = /(?:^|[-_.])(banner|portada|cover|hero|header)(?:[-_.@]|$)/i;

function detectarMarca(files, read) {
  const rutas = new Set(files.map(f => f.rel));
  const tam = new Map(files.map(f => [f.rel, f.size]));
  const generados = new Set();
  for (const f of files.filter(x => /(^|\/)activos\.json$/.test(x.rel))) {
    const t = read(f.rel); if (!t) continue;
    try {
      const j = JSON.parse(t); const dir = path.posix.dirname(f.rel);
      for (const a of j.archivos || []) if (a && typeof a.ruta === 'string' && !a.ruta.startsWith('/')) {
        generados.add(path.posix.normalize(dir === '.' ? a.ruta : dir + '/' + a.ruta));
      }
    } catch { /* manifiesto ajeno o inválido: se ignora */ }
  }
  const candidatos = new Map();
  const anotar = (ruta, tipo, razon, fuente, prioridad) => {
    const r = path.posix.normalize(String(ruta).replace(/^\.\//, ''));
    if (!rutas.has(r) || generados.has(r)) return;
    const ext = path.posix.extname(r).toLowerCase();
    if (!MARCA_IMG.has(ext)) return;
    const clave = r + '|' + tipo;
    if (candidatos.has(clave)) return;
    candidatos.set(clave, { ruta: r, tipo, formato: ext.slice(1), estado: 'observado', razon, fuente, prioridad });
  };

  // Lo declarado en manifiestos tiene prioridad.
  const pkgT = read('package.json');
  if (pkgT) {
    try {
      const p = JSON.parse(pkgT);
      for (const campo of ['icon', 'logo', 'favicon']) {
        if (typeof p[campo] === 'string') anotar(p[campo], campo === 'logo' ? 'logo' : 'icono', `package.json declara "${campo}"`, 'package.json', 100);
      }
    } catch { /* package.json inválido ya se avisa en identidad */ }
  }
  for (const f of files.filter(x => /(^|\/)(manifest\.json|site\.webmanifest)$/.test(x.rel)).slice(0, 10)) {
    const t = read(f.rel); if (!t) continue;
    try {
      const j = JSON.parse(t);
      if (Array.isArray(j.icons)) for (const ic of j.icons) {
        if (!ic || typeof ic.src !== 'string' || ic.src.includes('..')) continue;
        const dir = path.posix.dirname(f.rel);
        anotar(dir === '.' ? ic.src : dir + '/' + ic.src, 'icono', `${path.posix.basename(f.rel)} declara "icons"`, f.rel, 95);
      }
    } catch { /* no es un manifiesto web válido */ }
  }

  for (const f of files) {
    if (generados.has(f.rel)) continue;
    const ext = path.posix.extname(f.rel).toLowerCase();
    if (!MARCA_IMG.has(ext)) continue;
    const partes = f.rel.split('/');
    const base = partes[partes.length - 1].slice(0, -ext.length);
    const dirs = partes.slice(0, -1).map(s => s.toLowerCase());
    if (RE_ICONO.test(base) || (base.toLowerCase() === 'favicon' && ext === '.ico')) anotar(f.rel, 'icono', 'nombre de archivo de icono o favicon', f.rel, 60);
    else if (RE_LOGO.test(base)) anotar(f.rel, 'logo', 'nombre de archivo de logotipo o marca', f.rel, 60);
    else if (RE_BANNER.test(base)) anotar(f.rel, 'banner', 'nombre de archivo de portada o banner', f.rel, 50);
    else if (dirs.some(d => ['icon', 'icons', 'iconos', 'favicon'].includes(d))) anotar(f.rel, 'icono', 'carpeta de iconos', f.rel, 30);
    else if (dirs.some(d => ['brand', 'branding', 'marca', 'marcas', 'logo', 'logos', 'emblema', 'identity', 'identidad'].includes(d))) anotar(f.rel, 'logo', 'carpeta de marca o identidad', f.rel, 30);
  }

  const puntuar = c => {
    const partes = c.ruta.split('/');
    const nombre = partes[partes.length - 1].toLowerCase();
    let s = c.prioridad;
    if (c.formato === 'svg') s += 12;
    if (/(?:^|[-_.@])light(?:[-_.@]|$)/.test(nombre)) s += 6;
    if (/(?:^|[-_.@])dark(?:[-_.@]|$)/.test(nombre)) s -= 4;
    if (/@2x/.test(nombre)) s -= 2;
    if (/originales?/.test(c.ruta.toLowerCase())) s -= 1;
    return s - Math.min(partes.length, 8);
  };
  const orden = [...candidatos.values()].sort((a, b) => puntuar(b) - puntuar(a) || cmp(a.ruta, b.ruta));
  const resumen = c => ({ ruta: c.ruta, formato: c.formato, bytes: tam.get(c.ruta), estado: c.estado, razon: c.razon, fuente: c.fuente });
  const mejor = tipo => { const x = orden.find(c => c.tipo === tipo); return x ? resumen(x) : null; };
  return {
    estado: orden.length ? 'observado' : 'desconocido',
    icono: mejor('icono'),
    logo: mejor('logo'),
    banner: mejor('banner'),
    candidatos: orden.slice(0, 12).map(resumen),
  };
}

// ---------- web y funciones ----------
const EFECTOS_WEB = [
  ['webgl', /getContext\(\s*['"](?:webgl2?|experimental-webgl)['"]/],
  ['inclinación del teléfono', /deviceorientation/],
  ['animaciones por scroll', /IntersectionObserver|animation-timeline\s*:/],
  ['transiciones de página', /startViewTransition|@view-transition/],
  ['escena 3D', /from\s+['"]three['"]|three(?:\.min)?\.js|preserve-3d/],
  ['respeta movimiento reducido', /prefers-reduced-motion/],
];
function analizarWeb(files, read) {
  const paginas = [], efectos = new Map();
  const texto = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  for (const f of files) {
    if (!/\.(html?|css|m?js|jsx|tsx|vue|svelte)$/i.test(f.rel) || /(^|\/)(tests?|__tests__)\//.test(f.rel)) continue;
    const t = read(f.rel); if (t == null) continue;
    for (const [n, re] of EFECTOS_WEB) if (re.test(t) && !efectos.has(n)) efectos.set(n, src(f.rel, t, re));
    if (/\.html?$/i.test(f.rel)) paginas.push({
      ruta: f.rel,
      titulo: texto(t.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '') || null,
      descripcion: t.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)/i)?.[1] || null,
      secciones: [...t.matchAll(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/gi)].map(x => texto(x[1])).filter(Boolean).slice(0, 20),
    });
  }
  return { paginas: paginas.slice(0, 20), efectos: [...efectos].map(([efecto, fuente]) => ({ efecto, fuente })) };
}
function listarFunciones(files, read) {
  const out = [];
  for (const f of files) {
    if (out.length >= 60) break;
    if (!/\.(m?[jt]sx?|py)$/i.test(f.rel) || /(^|\/)(tests?|__tests__|examples?)\//.test(f.rel)) continue;
    const t = read(f.rel); if (t == null) continue;
    const lineas = t.split(/\r?\n/);
    lineas.forEach((l, i) => {
      const m = f.rel.endsWith('.py') ? l.match(/^(?:async\s+)?(?:def|class)\s+([A-Za-z]\w*)/)
        : l.match(/^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|class|const)\s+([A-Za-z_$][\w$]*)/);
      if (!m || out.length >= 60) return;
      const previa = (lineas[i - 1] || '').match(/^\s*(?:\/\/|\/\*\*?|#)\s*(.+?)\s*(?:\*\/)?$/);
      out.push({ nombre: m[1], fuente: `${f.rel}:${i + 1}`, ...(previa ? { comentario: previa[1].slice(0, 140) } : {}) });
    });
  }
  return out;
}

// ---------- principal ----------
export function extract(rootIn, options = {}) {
  const root = path.resolve(rootIn);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error(`No es una carpeta: ${rootIn}`);
  const opts = { depth: options.depth ?? LIMITS.depth, maxFiles: options.maxFiles ?? LIMITS.maxFiles };
  const { tree, files, omitidos, dirs } = scan(root, opts);
  const { read, trunc } = makeReader(root, omitidos);
  const has = n => files.some(f => f.rel === n);
  const find = re => files.filter(f => re.test(f.rel)).map(f => f.rel);
  const m = leerManifiestos(files, read);

  // README principal
  const readmeRel = ['README.md', 'readme.md', 'README.markdown', 'README.rst', 'README.txt', 'README'].find(has) || null;
  let readme = null;
  if (readmeRel && /\.(md|markdown)$/i.test(readmeRel)) { const t = read(readmeRel); if (t != null) readme = analizarReadme(root, readmeRel, t); }

  // licencia en archivo
  const licFile = files.map(f => f.rel).find(r => /^(LICENSE|LICENCE|COPYING)(\.[a-z]+)?$/i.test(r));
  if (licFile && !m.identidad.licencia) {
    const t = read(licFile) || ''; const first = t.split(/\r?\n/).find(l => l.trim()) || '';
    m.identidad.licencia = ev(first.trim().slice(0, 80) || '(archivo vacío)', 'observado', licFile + ':1', 'primera línea del archivo de licencia; no se identifica por SPDX');
  }
  const propositoReadme = readme && readme.proposito ? ev(readme.proposito.valor, 'observado', `${readmeRel}:${readme.proposito.linea}`) : null;
  const proposito = propositoReadme || (m.identidad.descripcion ? { ...m.identidad.descripcion, razon: 'descripción del manifiesto' } : null);

  // tipo dominante
  const ORDEN = ['bot o integración', 'herramienta de línea de comandos', 'biblioteca', 'aplicación o servicio', 'contenido (pack o addon)', 'investigación o experimento'];
  const tipos = [...new Map(m.tipos.map(t => [t.tipo, t])).values()].sort((a, b) => ORDEN.indexOf(a.tipo) - ORDEN.indexOf(b.tipo));
  const tipo = tipos.length ? { dominante: ev(tipos[0].tipo, 'inferido', tipos[0].fuente, tipos[0].razon), candidatos: tipos.map(t => ({ ...t, estado: 'inferido' })) }
    : { dominante: ev('sin determinar', 'desconocido', null, 'ninguna regla coincidió'), candidatos: [] };

  const web = analizarWeb(files, read);
  const funciones = listarFunciones(files, read);
  if (web.paginas.some(p => /(^|\/)index\.html?$/i.test(p.ruta)) && !tipos.length)
    tipo.dominante = ev('sitio o página web', 'inferido', web.paginas[0].ruta, 'hay un index.html y ninguna regla de mayor prioridad');

  // lenguajes por número de archivos
  const cuenta = {}; for (const f of files) { const l = LANG[path.extname(f.rel).toLowerCase()]; if (l) cuenta[l] = (cuenta[l] || 0) + 1; }
  const total = Object.values(cuenta).reduce((a, b) => a + b, 0);
  const lenguajes = Object.entries(cuenta).sort((a, b) => b[1] - a[1] || cmp(a[0], b[0])).map(([lenguaje, archivos]) => ({ lenguaje, archivos, porcentaje: Math.round(archivos / total * 100) }));

  // variables de entorno (solo nombres)
  const envFile = files.map(f => f.rel).find(r => ENV_EXAMPLE.test(path.posix.basename(r)));
  let envVars = null;
  if (envFile) { const t = read(envFile) || ''; envVars = ev([...t.matchAll(/^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=/gm)].map(x => x[1]), 'observado', envFile, 'solo nombres; nunca valores'); }

  // documentación y automatización
  const docs = {
    readme: readmeRel ? ev(readmeRel, 'observado', readmeRel) : ev(null, 'desconocido', null, 'no hay README'),
    analisisReadme: readme,
    carpetaDocs: ev(files.some(f => /^docs?\//i.test(f.rel)), 'observado', 'estructura'),
    archivos: Object.fromEntries(['CHANGELOG', 'CONTRIBUTING', 'SECURITY', 'CODE_OF_CONDUCT', 'CITATION'].map(k => [k.toLowerCase(), find(new RegExp('^' + k + '(\\.[a-z]+)?$', 'i'))[0] || null])),
    licencia: licFile || null,
  };
  const automatizacion = { workflows: find(/^\.github\/workflows\/.+\.ya?ml$/), dockerfile: has('Dockerfile'), plantillasIssues: find(/^\.github\/ISSUE_TEMPLATE\//).length > 0, dependabot: has('.github/dependabot.yml') };

  // recursos visuales
  const imagenes = files.filter(f => IMG.has(path.extname(f.rel).toLowerCase())).map(f => ({ ruta: f.rel, bytes: f.size }));
  const marca = detectarMarca(files, read);
  const visuales = { total: imagenes.length, lista: imagenes.slice(0, 40), marca, nota: imagenes.length > 40 ? `se muestran 40 de ${imagenes.length}` : undefined };

  // estructura: roles de carpetas de primer nivel
  const roles = (tree.hijos || []).filter(n => n.tipo === 'carpeta').map(n => ({ carpeta: n.nombre, rol: ROLES[n.nombre.toLowerCase()] || null, estado: ROLES[n.nombre.toLowerCase()] ? 'inferido' : 'desconocido', fuente: 'nombre de la carpeta' }));
  const entradas = []; if (m.uso.entrada) entradas.push({ ruta: m.uso.entrada.valor, ...m.uso.entrada }); if (m.uso.bin) entradas.push({ ruta: 'bin', ...m.uso.bin });

  // preguntas para la persona
  const preguntas = [];
  if (!proposito) preguntas.push('¿Qué hace el proyecto, en una frase?');
  preguntas.push('¿Quién es el público objetivo?'); // nunca es extraíble
  if (!docs.licencia && !m.identidad.licencia) preguntas.push('¿Qué licencia tiene o debería tener?');
  if (!m.uso.instalar) preguntas.push('¿Cómo se instala o se ejecuta?');
  if (!readmeRel) preguntas.push('No hay README: ¿se crea desde cero?');
  if (!m.identidad.nombre) preguntas.push('¿Cuál es el nombre oficial del proyecto?');
  if (visuales.total === 0) preguntas.push('¿Hay capturas, logotipo o arte que deba usarse?');

  const brief = {
    extractor: { version: VERSION, esquema: 1 },
    proyecto: path.basename(root),
    identidad: { nombre: m.identidad.nombre || ev(path.basename(root), 'inferido', 'nombre de la carpeta'), ...Object.fromEntries(Object.entries(m.identidad).filter(([k]) => k !== 'nombre')) },
    proposito: proposito || ev(null, 'desconocido', null, 'sin README con descripción ni manifiesto con descripción'),
    tipoDeProyecto: tipo,
    uso: { ...m.uso, variablesDeEntorno: envVars || undefined },
    tecnologia: { lenguajes: ev(lenguajes, 'observado', 'extensiones de archivo', 'cuenta de archivos, no de líneas'), manifiestos: m.manifiestos, ...m.tecnologia },
    estructura: { carpetas: roles, entradas, archivos: files.length, carpetasContadas: dirs },
    documentacion: docs,
    web,
    funciones,
    resumen: ev(`${tipo.dominante.valor}${proposito ? ': ' + proposito.valor : ''}`, 'inferido', proposito?.fuente || tipo.dominante.fuente, 'tipo detectado más propósito declarado'),
    automatizacion,
    recursosVisuales: visuales,
    preguntas,
    omitidos: { porGitignore: omitidos.gitignore, carpetasPorDefecto: omitidos.carpetasPorDefecto, porSeguridad: omitidos.seguridad.sort(), archivosDemasiadoGrandes: trunc.sort(), limiteDeArchivosAlcanzado: omitidos.limite },
  };
  const structure = { raiz: tree, profundidad: opts.depth, archivosContados: files.length };
  return { brief, structure };
}

// ---------- CLI ----------
function cli(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--stdout') args.stdout = true; else if (a === '--out') args.out = argv[++i]; else if (a === '--depth') args.depth = +argv[++i]; else if (a === '--max-files') args.maxFiles = +argv[++i]; else if (a === '-h' || a === '--help') args.help = true; else args._.push(a); }
  if (args.help || !args._.length) { console.log('Uso: node extract.mjs <ruta> [--out carpeta] [--depth 3] [--max-files 5000] [--stdout]'); return args.help ? 0 : 1; }
  let res; try { res = extract(args._[0], { depth: args.depth, maxFiles: args.maxFiles }); } catch (e) { console.error('Error:', e.message); return 1; }
  const json = o => JSON.stringify(o, null, 2) + '\n';
  if (args.stdout) { process.stdout.write(json(res.brief)); return 0; }
  const out = path.resolve(args.out || 'sorena-output');
  if (out.startsWith(path.resolve(args._[0]) + path.sep)) console.error('Aviso: la salida queda dentro del proyecto analizado.');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'project-brief.json'), json(res.brief));
  fs.writeFileSync(path.join(out, 'structure.json'), json(res.structure));
  const b = res.brief;
  console.log(`${b.identidad.nombre.valor}: ${b.tipoDeProyecto.dominante.valor}`);
  console.log(`Archivos: ${b.estructura.archivos} · Preguntas pendientes: ${b.preguntas.length} · Problemas en README: ${b.documentacion.analisisReadme ? b.documentacion.analisisReadme.problemas.length : 'sin README'}`);
  console.log(`Escrito en ${out}`);
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = cli(process.argv.slice(2));
