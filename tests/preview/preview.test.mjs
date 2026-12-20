import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { renderMarkdown, ancla, FIDELIDAD, VERSION } from '../../tools/preview/render.mjs';
import { crearServidor } from '../../tools/preview/serve.mjs';
import { enlacesDeProyecto } from '../../tools/extractor/extract.mjs';
import { buscarEnProyecto } from '../../tools/preview/buscar.mjs';
import { sugerenciasDeMotor } from '../../tools/preview/sugerencias.mjs';

const r = (md, tema = 'claro') => renderMarkdown(md, { tema, baseDir: '' });

test('encabezados con ancla y duplicados -1, -2', () => {
  const { html, encabezados } = r('# Uno\n\n## Dos\n\n## Dos\n\n## Dos');
  assert.match(html, /<h1 id="uno">Uno<\/h1>/);
  assert.match(html, /<h2 id="dos">Dos<\/h2>/);
  assert.match(html, /<h2 id="dos-1">Dos<\/h2>/);
  assert.match(html, /<h2 id="dos-2">Dos<\/h2>/);
  assert.equal(encabezados.length, 4);
});

test('ancla quita puntuación y conserva acentos', () => {
  assert.equal(ancla('¿Qué hace? ¡Ya!'), 'qué-hace-ya');
  assert.equal(ancla('A_b y C-d'), 'a_b-y-c-d');
});

test('alertas con título y clase', () => {
  const { html } = r('> [!WARNING]\n> Cuidado con esto.');
  assert.match(html, /class="alerta alerta-warning"/);
  assert.match(html, /Warning/);
  assert.match(html, /Cuidado con esto\./);
});

test('cita normal y plegable', () => {
  const { html } = r('> una cita\n\n<details>\n<summary>Ver</summary>\n\nDentro **fuerte**\n\n</details>');
  assert.match(html, /<blockquote>/);
  assert.match(html, /<details>/);
  assert.match(html, /<summary>Ver<\/summary>/);
  assert.match(html, /<strong>fuerte<\/strong>/);
});

test('<picture> resuelve la fuente según el tema', () => {
  const md = '<picture>\n<source media="(prefers-color-scheme: dark)" srcset="oscuro.png">\n<img src="claro.png" alt="banner">\n</picture>';
  const claro = r(md, 'claro').html;
  const oscuro = r(md, 'oscuro').html;
  assert.ok(!claro.includes('oscuro.png'), 'en claro no debe quedar la fuente oscura');
  assert.match(claro, /src="\/archivo\/claro\.png"/);
  assert.match(oscuro, /srcset="\/archivo\/oscuro\.png"/);
});

test('rutas relativas y de raíz se sirven desde /archivo', () => {
  const { html } = renderMarkdown('![a](img/x.png) ![b](/docs/y.png)', { tema: 'claro', baseDir: 'guia' });
  assert.match(html, /src="\/archivo\/guia\/img\/x\.png"/);
  assert.match(html, /src="\/archivo\/docs\/y\.png"/);
});

test('saneado: elimina script, style, eventos y javascript:', () => {
  const { html, avisos } = r('<script>alert(1)</script>\n\n<style>p{color:red}</style>\n\n<img src="x.png" onerror="alert(1)">\n\n<a href="javascript:alert(1)">malo</a>');
  assert.ok(!html.includes('<script'));
  assert.ok(!html.includes('<style'));
  assert.ok(!html.includes('onerror'));
  assert.ok(!html.includes('javascript:'));
  assert.ok(avisos.length >= 3);
});

test('saneado: elimina atributos style y etiquetas no permitidas', () => {
  const { html, avisos } = r('<div style="color:red">texto</div>\n\n<iframe src="x"></iframe>');
  assert.ok(!html.includes('style='));
  assert.ok(!html.includes('<iframe'));
  assert.ok(avisos.some(a => /style/.test(a)));
});

test('saneado: bloquea URLs peligrosas, datos SVG y avisa de imágenes sin alt', () => {
  const { html, avisos } = r([
    '<img src="x.png">',
    '<img src="x.png" alt="ok" onerror="alert(1)">',
    '<a href="  java&#115;cript:alert(1)">x</a>',
    '<a href="java\nscript:alert(1)">y</a>',
    '<img src="data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+" alt="svg">',
    '<img src="data:image/png;base64,iVBORw0KGgo=" alt="pixel">',
    '<picture><source srcset="javascript:alert(1)"><img src="ok.png" alt="b"></picture>',
    '<svg onload="alert(1)"><text>hola</text></svg>',
  ].join('\n\n'));
  assert.ok(!/onerror|onload|javascript:|data:image\/svg/i.test(html));
  assert.match(html, /data:image\/png;base64,iVBORw0KGgo=/);
  assert.ok(avisos.some(a => /texto alternativo/.test(a)), 'avisa de alt ausente');
  assert.ok(avisos.filter(a => /URL/.test(a)).length >= 3, 'avisa de cada URL bloqueada');
});

test('picture: descarta siempre la fuente del tema contrario', () => {
  const md = '<picture>\n<source media="(prefers-color-scheme: light)" srcset="claro.png">\n<source media="(prefers-color-scheme: dark)" srcset="oscuro.png">\n<img alt="x" src="base.png">\n</picture>';
  const claro = r(md, 'claro').html;
  assert.ok(claro.includes('claro.png') && !claro.includes('oscuro.png'));
  const oscuro = r(md, 'oscuro').html;
  assert.ok(oscuro.includes('oscuro.png') && !oscuro.includes('claro.png'));
});

test('render: casos límite (vacío, CRLF, listas, tabla escapada, código) sin romper el HTML', () => {
  assert.equal(r('').html, '');
  const { html } = r('# T\r\n\r\nTexto con < & > y **negrita**\r\n\r\n1. uno\r\n2. dos\r\n\r\n```js\r\nconst x = "<script>";\r\n```\r\n\r\n| a | b |\r\n|---|---|\r\n| x \\| y | z |\r\n');
  assert.match(html, /<h1 id="t">T<\/h1>/);
  assert.match(html, /&lt; &amp; &gt;/);
  assert.match(html, /<ol>/);
  assert.match(html, /<pre><code class="language-js">/);
  assert.match(html, /x \| y/);
  assert.ok(!/<script>/.test(html));
});

test('UI: HTML, CSS y JS coherentes, sin recursos externos y con todos los ids usados', () => {
  const html = fs.readFileSync(new URL('../../tools/preview/ui/index.html', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../../tools/preview/ui/estilos.css', import.meta.url), 'utf8');
  const js = fs.readFileSync(new URL('../../tools/preview/ui/app.js', import.meta.url), 'utf8');
  assert.match(html, /<html lang="es"/);
  assert.match(html, /<meta name="viewport"/);
  assert.match(html, /<link rel="stylesheet" href="\/ui\/estilos\.css">/);
  assert.match(html, /<script src="\/ui\/app\.js"><\/script>/);
  assert.ok(!/<script(?![^>]*\bsrc=)/i.test(html), 'sin scripts en línea');
  assert.ok(!/(?:src|href)=["']https?:/i.test(html), 'sin recursos externos');
  assert.ok(!/url\(\s*["']?https?:/i.test(css), 'CSS sin recursos externos');
  assert.ok(!/@import/i.test(css));
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const usados = new Set([...js.matchAll(/\$\(['"]#([\w-]+)['"]\)/g)].map(m => m[1]));
  for (const id of usados) assert.ok(ids.has(id), `app.js usa #${id} y no existe en index.html`);
  for (const id of ['vista', 'tema', 'ancho', 'recargar', 'logo-repo', 'icono-repo', 'version-repo', 'estado-preview', 'archivos', 'readme', 'readme-perfil', 'outline', 'fidelidad', 'problemas', 'avisos', 'btn-outline', 'btn-codigo', 'btn-copiar', 'puntuacion', 'nivel-auditoria', 'barra-puntuacion', 'auditoria-categorias', 'auditoria']) {
    assert.ok(ids.has(id), `falta #${id}`);
  }
  assert.match(css, /html\[data-tema="oscuro"\]/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media \(max-width: 600px\)/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /\.barra-puntuacion/);
  assert.match(css, /\.hallazgo\.alta/);
  assert.ok(!/onclick=|onerror=/i.test(html + js), 'sin manejadores inline');
});

test('comentarios fuera del render', () => {
  const { html } = r('Antes <!-- oculto --> después');
  assert.ok(!html.includes('oculto'));
  assert.match(html, /Antes\s+después/);
});

test('listas, tareas y anidación', () => {
  const { html } = r('- [x] hecha\n- [ ] pendiente\n  - anidada');
  assert.match(html, /<input type="checkbox" disabled checked>/);
  assert.match(html, /<input type="checkbox" disabled>/);
  assert.match(html, /<ul>[\s\S]*<li>[\s\S]*anidada/);
});

test('tablas con alineación', () => {
  const { html } = r('| A | B |\n|:--|--:|\n| 1 | 2 |');
  assert.match(html, /<table>/);
  assert.match(html, /<th align="left">A<\/th>/);
  assert.match(html, /<td align="right">2<\/td>/);
});

test('pies de nota', () => {
  const { html } = r('Texto[^1]\n\n[^1]: La nota.');
  assert.match(html, /id="fnref-1"/);
  assert.match(html, /id="fn-1"/);
  assert.match(html, /La nota\./);
});

test('código en bloque se escapa y no se interpreta', () => {
  const { html } = r('```html\n<script>alert(1)</script>\n```');
  assert.ok(!html.includes('<script>'));
  assert.match(html, /&lt;script&gt;/);
});

test('mermaid se declara no emulado', () => {
  const { html, funciones } = r('```mermaid\ngraph TD; A-->B\n```');
  assert.match(html, /no-emulado/);
  assert.ok(funciones.some(f => f.id === 'mermaid' && f.estado === 'no emulado'));
});

test('resultado estable para la misma entrada', () => {
  const md = '# T\n\n- a\n- b\n\n| x | y |\n|---|---|\n| 1 | 2 |';
  assert.equal(r(md).html, r(md).html);
});

test('fidelidad.json coincide con la matriz de referencias', () => {
  const ref = fs.readFileSync(new URL('../../references/github-markdown.md', import.meta.url), 'utf8');
  const filas = new Map();
  for (const linea of ref.split('\n')) {
    if (!linea.startsWith('|')) continue;
    const celdas = linea.replace(/\\\|/g, '\u0001').split('|').slice(1, -1).map(c => c.trim().replace(/\u0001/g, '\\|'));
    if (celdas.length < 2) continue;
    if (/^:?-{2,}:?$/.test(celdas[0].replace(/\s/g, ''))) continue;
    if (['Función', 'Regla'].includes(celdas[0])) continue;
    filas.set(celdas[0], celdas[1]);
  }
  const norm = s => s.replace(/\\\|/g, '|');
  const estadoDe = celda => {
    if (/no aplica/i.test(celda)) return 'no aplica';
    if (/^Documentado/i.test(celda)) return 'documentada';
    if (/^(Tercero|Inferido)/i.test(celda)) return 'tercero';
    if (/^Sin verificar/i.test(celda)) return 'sin verificar';
    return 'desconocido';
  };
  for (const f of FIDELIDAD.funciones) {
    if (f.fila === null) { assert.equal(f.estado, 'sin verificar', `${f.id} sin fila debe ser sin verificar`); continue; }
    const fila = [...filas.keys()].find(k => norm(k) === norm(f.fila));
    assert.ok(fila, `La fila de ${f.id} no existe en la matriz: ${f.fila}`);
    const esperado = estadoDe(filas.get(fila));
    if (f.estado === 'no emulado' || f.estado === 'obsoleta') continue;
    assert.equal(f.estado, esperado, `${f.id}: estado ${f.estado} no coincide con la matriz (${esperado})`);
  }
});

// ---------- servidor ----------
function proyectoPrueba() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sorena-prev-'));
  fs.writeFileSync(path.join(d, 'README.md'), '# Hola\n\n![logo](img/logo.png)\n\n![fuera](../../etc/passwd)\n');
  fs.mkdirSync(path.join(d, 'img'), { recursive: true });
  fs.writeFileSync(path.join(d, 'img', 'logo.png'), Buffer.from('PNG'));
  fs.writeFileSync(path.join(d, '.env'), 'TOKEN=secreto');
  fs.mkdirSync(path.join(d, '.git'), { recursive: true });
  fs.writeFileSync(path.join(d, '.git', 'config'), '[core]');
  return d;
}

async function conServidor(fn) {
  const d = proyectoPrueba();
  const s = crearServidor({ raiz: d, readme: 'README.md' });
  await new Promise(res => s.listen(0, '127.0.0.1', res));
  const { port } = s.address();
  const base = `http://127.0.0.1:${port}`;
  try { await fn(base, d); } finally { await new Promise(res => s.close(res)); }
}

test('servidor: escucha en 127.0.0.1 y sirve datos y render', async () => {
  await conServidor(async base => {
    const dir = (await (await fetch(`${base}/api/datos`)).json());
    assert.match(dir.proyecto, /^sorena-prev-/);
    assert.ok(dir.estructura.hijos.some(h => h.nombre === 'README.md'));
    const rend = await (await fetch(`${base}/api/render?tema=claro`)).json();
    assert.match(rend.html, /<h1 id="hola">Hola<\/h1>/);
    assert.match(rend.html, /src="\/archivo\/img\/logo\.png"/);
    const html = await (await fetch(`${base}/`)).text();
    assert.match(html, /Vista previa/);
  });
});

test('servidor: bloquea secretos, .git y traversal codificado', async () => {
  await conServidor(async base => {
    assert.equal((await fetch(`${base}/archivo/.env`)).status, 403);
    assert.equal((await fetch(`${base}/archivo/.git/config`)).status, 403);
    assert.ok([403, 404].includes((await fetch(`${base}/archivo/%2e%2e/%2e%2e/etc/passwd`)).status));
    assert.equal((await fetch(`${base}/archivo/no-existe.png`)).status, 403);
    assert.equal((await fetch(`${base}/archivo/img/logo.png`)).status, 200);
  });
});

test('servidor: solo lectura', async () => {
  await conServidor(async base => {
    const r = await fetch(`${base}/api/datos`, { method: 'POST' });
    assert.equal(r.status, 405);
    assert.equal(r.headers.get('allow'), 'GET, HEAD');
  });
});

test('servidor: no sirve archivos fuera de ui/', async () => {
  await conServidor(async base => {
    assert.equal((await fetch(`${base}/ui/../serve.mjs`)).status, 404);
    assert.equal((await fetch(`${base}/ui/SPEC.md`)).status, 404);
  });
});

function proyectoConMarca() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sorena-prev-marca-'));
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ name: 'demo-marca', version: '2.1.0', icon: 'public/icon.svg' }));
  fs.mkdirSync(path.join(d, 'public'), { recursive: true });
  fs.writeFileSync(path.join(d, 'public', 'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  fs.mkdirSync(path.join(d, 'brand'), { recursive: true });
  fs.writeFileSync(path.join(d, 'brand', 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  fs.writeFileSync(path.join(d, 'README.md'), '# Demo\n\nVersión 2.\n');
  return d;
}

test('servidor: expone versión, marca detectada, vista y tema iniciales', async () => {
  const d = proyectoConMarca();
  const s = crearServidor({ raiz: d, vista: 'perfil', tema: 'oscuro' });
  await new Promise(res => s.listen(0, '127.0.0.1', res));
  const base = `http://127.0.0.1:${s.address().port}`;
  try {
    const datos = await (await fetch(`${base}/api/datos`)).json();
    assert.equal(datos.nombre, 'demo-marca');
    assert.equal(datos.proyectoVersion, '2.1.0');
    assert.equal(datos.marca.icono, 'public/icon.svg');
    assert.equal(datos.marca.logo, 'brand/logo.svg');
    assert.equal(datos.vistaInicial, 'perfil');
    assert.equal(datos.temaInicial, 'oscuro');
    assert.match(datos.version, /^\d+\.\d+\.\d+$/);
    assert.ok(datos.auditoria && Number.isFinite(datos.auditoria.puntuacion), 'la vista previa incluye la auditoría');
    assert.ok(Array.isArray(datos.auditoria.hallazgos));
    const audit = await (await fetch(`${base}/api/auditoria`)).json();
    assert.equal(audit.proyecto, 'demo-marca');
    assert.equal(audit.puntuacion, datos.auditoria.puntuacion);
    const icono = await fetch(`${base}/archivo/public/icon.svg`);
    assert.equal(icono.status, 200);
    assert.match(icono.headers.get('content-type'), /image\/svg\+xml/);
  } finally { await new Promise(res => s.close(res)); }
  assert.throws(() => crearServidor({ raiz: d, vista: 'otra' }), /Vista inválida/);
  assert.throws(() => crearServidor({ raiz: d, tema: 'azul' }), /Tema inválido/);
});

test('servidor: cabeceras de seguridad, HEAD sin cuerpo, estáticos con lista blanca y traversal', async () => {
  await conServidor(async base => {
    const raiz = await fetch(`${base}/`);
    assert.equal(raiz.status, 200);
    const csp = raiz.headers.get('content-security-policy');
    assert.match(csp, /default-src 'none'/);
    assert.match(csp, /script-src 'self'/);
    assert.match(csp, /frame-ancestors 'none'/);
    assert.equal(raiz.headers.get('x-content-type-options'), 'nosniff');
    const html = await raiz.text();
    assert.match(html, /id="version-repo"/);
    assert.match(html, /id="logo-repo"/);

    const head = await fetch(`${base}/`, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');

    const css = await fetch(`${base}/ui/estilos.css`);
    assert.equal(css.status, 200);
    assert.match(css.headers.get('content-type'), /text\/css/);
    const js = await fetch(`${base}/ui/app.js`);
    assert.equal(js.status, 200);
    assert.match(js.headers.get('content-type'), /javascript/);

    assert.equal((await fetch(`${base}/api/render?tema=oscuro`)).status, 200);
    assert.equal((await fetch(`${base}/archivo/`)).status, 403);
    assert.equal((await fetch(`${base}/archivo/.env`)).status, 403);
    assert.equal((await fetch(`${base}/archivo/.git%2Fconfig`)).status, 403);
    assert.equal((await fetch(`${base}/archivo/%2e%2e%2f%2e%2e%2fetc%2fpasswd`)).status, 403);
    assert.equal((await fetch(`${base}/archivo/..%5C..%5Cetc%5Cpasswd`)).status, 403);
  });
});

test('servidor: sin README responde 404 claro y no rompe el render', async () => {
  const d = proyectoPrueba();
  const s = crearServidor({ raiz: d, readme: 'NO-EXISTE.md' });
  await new Promise(res => s.listen(0, '127.0.0.1', res));
  const base = `http://127.0.0.1:${s.address().port}`;
  try {
    const r = await fetch(`${base}/api/render`);
    assert.equal(r.status, 404);
    assert.match((await r.json()).error, /NO-EXISTE\.md/);
    assert.equal((await fetch(`${base}/api/estado`)).status, 404);
    assert.equal((await fetch(`${base}/api/datos`)).status, 200);
    assert.equal((await fetch(`${base}/api/auditoria`)).status, 404);
  } finally { await new Promise(res => s.close(res)); }
});

test('servidor: un enlace simbólico que sale de la raíz no se sirve', async t => {
  const fuera = fs.mkdtempSync(path.join(os.tmpdir(), 'sorena-fuera-'));
  fs.writeFileSync(path.join(fuera, 'secreto.txt'), 'no debe leerse');
  const d = proyectoPrueba();
  try { fs.symlinkSync(path.join(fuera, 'secreto.txt'), path.join(d, 'enlace.txt')); }
  catch { return t.skip('el sistema no permite crear enlaces simbólicos'); }
  const s = crearServidor({ raiz: d });
  await new Promise(res => s.listen(0, '127.0.0.1', res));
  const base = `http://127.0.0.1:${s.address().port}`;
  try {
    const r = await fetch(`${base}/archivo/enlace.txt`);
    assert.ok([403, 404].includes(r.status));
    assert.ok(!(await r.text()).includes('no debe leerse'));
  } finally { await new Promise(res => s.close(res)); }
});

test('CLI de la vista previa: ayuda y rechazo de opciones inválidas', () => {
  const script = path.resolve('tools/preview/serve.mjs');
  const help = spawnSync(process.execPath, [script, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /^Uso:/);
  for (const [args, re] of [
    [['.', '--vista', 'otra'], /vista inválida/i],
    [['.', '--tema', 'azul'], /tema inválido/i],
    [['.', '--puerto', 'abc'], /puerto inválido/i],
  ]) {
    const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', timeout: 5000 });
    assert.equal(r.status, 1, `${args.join(' ')}: ${r.stderr}`);
    assert.match(r.stderr, re);
  }
});

// ---------- enlaces, búsqueda y sugerencias del motor ----------
test('enlacesDeProyecto: normaliza el repositorio y deriva última versión, releases e incidencias', () => {
  const e = enlacesDeProyecto({
    identidad: {
      repositorio: { valor: 'git+https://github.com/farllirs/sorena-readme-skill.git' },
      web: { valor: 'https://github.com/farllirs/sorena-readme-skill#readme' },
      version: { valor: '0.5.0' },
    },
  });
  assert.equal(e.proveedor, 'github.com');
  assert.equal(e.repositorio, 'https://github.com/farllirs/sorena-readme-skill');
  assert.equal(e.ultimaVersion, 'https://github.com/farllirs/sorena-readme-skill/releases/latest');
  assert.equal(e.versionTag, 'https://github.com/farllirs/sorena-readme-skill/releases/tag/v0.5.0');
  assert.equal(e.releases, 'https://github.com/farllirs/sorena-readme-skill/releases');
  assert.equal(e.issues, 'https://github.com/farllirs/sorena-readme-skill/issues');
  assert.equal(e.fuente, 'manifiesto');
  assert.equal(e.version, '0.5.0');
});

test('enlacesDeProyecto: sin URL válida no inventa enlaces', () => {
  const e = enlacesDeProyecto({ identidad: { repositorio: { valor: 'solo-un-texto' } } });
  assert.equal(e.repositorio, null);
  assert.equal(e.ultimaVersion, null);
  assert.equal(e.releases, null);
  assert.equal(e.fuente, 'no declarada');
});

test('buscarEnProyecto: encuentra encabezados, líneas, archivos y hallazgos sin distinguir acentos', () => {
  const raiz = { nombre: '', hijos: [
    { nombre: 'docs', tipo: 'carpeta', hijos: [{ nombre: 'Diseno.md', tipo: 'archivo', hijos: [] }] },
    { nombre: 'README.md', tipo: 'archivo', hijos: [] },
  ] };
  const md = '# Diseño visual\n\nTexto con diseño y más.\n\n## Diseño visual\n\nOtra línea diseño.\n';
  const auditoria = { hallazgos: [{ codigo: 'A1', severidad: 'baja', mensaje: 'Falta diseño comprobable', archivo: 'README.md', linea: 2 }] };
  const r = buscarEnProyecto({ consulta: 'diseno', texto: md, estructura: raiz, auditoria });
  assert.equal(r.total, 6);
  assert.equal(r.ambitos.encabezados, 2);
  assert.equal(r.ambitos.readme, 2);
  assert.equal(r.ambitos.archivos, 1);
  assert.equal(r.ambitos.auditoria, 1);
  assert.equal(r.resultados[0].tipo, 'encabezado');
  assert.equal(r.resultados[0].ancla, 'diseño-visual');
  assert.equal(r.resultados[1].ancla, 'diseño-visual-1');
  assert.ok(r.resultados.some(x => x.tipo === 'archivo' && x.ruta === 'docs/Diseno.md'));
  assert.ok(r.resultados.some(x => x.tipo === 'auditoria' && x.linea === 2));
});

test('buscarEnProyecto: consulta vacía y límites', () => {
  assert.equal(buscarEnProyecto({ consulta: '   ', texto: '# Hola' }).total, 0);
  assert.throws(() => buscarEnProyecto({ consulta: 'x'.repeat(121), texto: '' }), /120/);
  const r = buscarEnProyecto({ consulta: 'a', texto: Array.from({ length: 30 }, (_, i) => `línea a ${i}`).join('\n'), limite: 5 });
  assert.equal(r.resultados.length, 5);
  assert.ok(r.total >= 30);
});

test('sugerenciasDeMotor: distingue recetas nativas de las que exigen motor', () => {
  const sin = sugerenciasDeMotor(null);
  assert.equal(sin.disponible, false);
  assert.equal(sin.sugerencias.find(x => x.id === 'tarjetas').requiereMotor, false);
  assert.equal(sin.sugerencias.find(x => x.id === 'portada').requiereMotor, true);
  assert.match(sin.aviso, /No se detectó Minasuki Render/);
  const con = sugerenciasDeMotor({ nombre: 'minasuki-render', version: '1.2.0', via: 'local', animacion: true }, { intentos: 1 });
  assert.equal(con.disponible, true);
  assert.equal(con.motor.version, '1.2.0');
  assert.equal(con.intentos, 1);
  assert.match(con.aviso, /permiso expreso/);
});

test('servidor: enlaces, búsqueda y motor expuestos por la API de solo lectura', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sorena-prev-busca-'));
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({
    name: 'demo-busca', version: '1.2.3', description: 'Demo de búsqueda',
    repository: { type: 'git', url: 'git+https://github.com/farllirs/demo-busca.git' },
    homepage: 'https://github.com/farllirs/demo-busca#readme',
  }));
  fs.writeFileSync(path.join(d, 'README.md'), '# Demo\n\n## Instalación\n\nUsa el comando de instalación.\n');
  const s = crearServidor({ raiz: d, motor: null });
  await new Promise(res => s.listen(0, '127.0.0.1', res));
  const base = `http://127.0.0.1:${s.address().port}`;
  try {
    const enlaces = await (await fetch(`${base}/api/enlaces`)).json();
    assert.equal(enlaces.repositorio, 'https://github.com/farllirs/demo-busca');
    assert.equal(enlaces.ultimaVersion, 'https://github.com/farllirs/demo-busca/releases/latest');
    assert.equal(enlaces.versionTag, 'https://github.com/farllirs/demo-busca/releases/tag/v1.2.3');
    const datos = await (await fetch(`${base}/api/datos`)).json();
    assert.equal(datos.enlaces.repositorio, enlaces.repositorio);
    const r = await (await fetch(`${base}/api/buscar?q=instalaci`)).json();
    assert.ok(r.total > 0);
    assert.ok(r.resultados.some(x => x.tipo === 'encabezado' && x.ancla === 'instalación'));
    assert.equal((await fetch(`${base}/api/buscar?q=`)).status, 400);
    assert.equal((await fetch(`${base}/api/buscar?q=${'x'.repeat(121)}`)).status, 400);
    const motor = await (await fetch(`${base}/api/motor`)).json();
    assert.equal(motor.disponible, false);
    assert.equal(motor.sugerencias.length, 4);
    assert.match(await (await fetch(`${base}/`)).text(), /id="buscar"/);
  } finally { await new Promise(res => s.close(res)); }
});

test('servidor: /api/motor informa el motor disponible cuando se le indica', async () => {
  const d = proyectoPrueba();
  const s = crearServidor({ raiz: d, motor: { nombre: 'minasuki-render', version: '1.2.0', via: 'local', animacion: true } });
  await new Promise(res => s.listen(0, '127.0.0.1', res));
  const base = `http://127.0.0.1:${s.address().port}`;
  try {
    const motor = await (await fetch(`${base}/api/motor`)).json();
    assert.equal(motor.disponible, true);
    assert.equal(motor.motor.nombre, 'minasuki-render');
    assert.equal(motor.motor.animacion, true);
  } finally { await new Promise(res => s.close(res)); }
});
