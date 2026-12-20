import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { extract } from '../../tools/extractor/extract.mjs';

function fixture() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sorena-fx-'));
  const w = (rel, txt) => { const f = path.join(d, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); };
  w('package.json', JSON.stringify({ name: 'demo', version: '1.2.3', description: 'Demo de prueba', license: 'MIT', bin: { demo: 'cli.js' }, scripts: { test: 'node --test' }, dependencies: { chalk: '^5' } }, null, 2));
  w('cli.js', 'console.log(1)\n');
  w('README.md', [
    '# Demo', '', 'Demo convierte A en B sin dependencias.', '',
    '<picture>', '<source media="(prefers-color-scheme: dark)" srcset="img/dark.png">', '<img alt="logo" src="img/light.png">', '</picture>', '',
    '## Uso', '', '![](img/sin-alt.png)', '', '[guía](docs/guia.md) y [ancla buena](#uso) y [ancla mala](#no-existe)', '',
    'Se usa con `<img>` o `<picture>` y `![x](nada.png)` en línea.', '', '```bash', '# Esto no es un encabezado', 'npm i', '```', '', '> [!NOTE]', '> hola', ''].join('\n'));
  w('img/light.png', 'x'); // dark.png NO existe a propósito
  w('.env', 'TOKEN_SECRETO=abc123valorprivado');
  w('.env.example', 'TOKEN=\nPREFIX=!\n');
  w('tokens.json', '{"color":"#fff"}'); // un archivo de diseño legítimo: NO debe tratarse como secreto
  w('node_modules/x/index.js', 'x');
  w('.gitignore', 'ignorado.txt\nbuild-local/\n');
  w('ignorado.txt', 'x'); w('build-local/a.txt', 'x');
  return d;
}

test('identidad, tipo y propósito con evidencia', () => {
  const { brief } = extract(fixture());
  assert.equal(brief.identidad.nombre.valor, 'demo');
  assert.equal(brief.identidad.nombre.estado, 'observado');
  assert.match(brief.identidad.nombre.fuente, /^package\.json:\d+$/);
  assert.equal(brief.tipoDeProyecto.dominante.valor, 'herramienta de línea de comandos');
  assert.equal(brief.tipoDeProyecto.dominante.estado, 'inferido');
  assert.equal(brief.proposito.valor, 'Demo convierte A en B sin dependencias.');
  assert.equal(brief.proposito.fuente, 'README.md:3');
  assert.equal(brief.uso.instalar.estado, 'inferido');
});

test('seguridad: no lee secretos, sí los nombres de .env.example, y no veta tokens.json', () => {
  const d = fixture(); const { brief, structure } = extract(d);
  const todo = JSON.stringify(brief) + JSON.stringify(structure);
  assert.ok(!todo.includes('abc123valorprivado'));
  assert.deepEqual(brief.omitidos.porSeguridad, ['.env']);
  assert.deepEqual(brief.uso.variablesDeEntorno.valor, ['TOKEN', 'PREFIX']);
  assert.ok(todo.includes('tokens.json'));
});

test('respeta .gitignore y carpetas por defecto', () => {
  const { brief, structure } = extract(fixture());
  const nombres = JSON.stringify(structure);
  assert.ok(!nombres.includes('ignorado.txt') && !nombres.includes('build-local') && !nombres.includes('node_modules'));
  assert.ok(brief.omitidos.porGitignore >= 2);
  assert.ok(brief.omitidos.carpetasPorDefecto >= 1);
});

test('README: detecta imágenes rotas, alt ausente, enlaces y anclas rotas', () => {
  const r = extract(fixture()).brief.documentacion.analisisReadme;
  const tipos = r.problemas.map(p => p.tipo);
  assert.ok(tipos.includes('imagen-rota'));          // srcset de <source> inexistente
  assert.ok(tipos.includes('imagen-sin-alt'));
  assert.ok(tipos.includes('enlace-roto'));
  assert.equal(tipos.filter(t => t === 'ancla-no-encontrada').length, 1);
  assert.equal(r.problemas.find(p => p.tipo === 'ancla-no-encontrada').ruta, '#no-existe');
  assert.equal(r.alertas, 1);
  assert.ok(!r.problemas.some(p => p.tipo === 'imagen-sin-ruta' || p.ruta === 'nada.png'), 'ignora imágenes y HTML dentro de código en línea');
  assert.equal(r.picture.fuentesTema.length, 1);
  assert.ok(!r.encabezados.some(h => h.texto.includes('no es un encabezado')), 'ignora # dentro de bloques de código');
});

test('marca: detecta icono, logo y banner existentes con evidencia y omite activos generados', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sorena-marca-'));
  const w = (rel, txt) => { const f = path.join(d, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); };
  w('package.json', JSON.stringify({ name: 'con-marca', version: '1.0.0', icon: 'public/icon.svg', logo: 'marca/logo-claro.svg' }, null, 2));
  w('public/icon.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  w('marca/logo-claro.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  w('marca/logo-oscuro.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  w('docs/banner-portada.png', 'PNG');
  w('web/manifest.json', JSON.stringify({ icons: [{ src: 'icons/app.png', sizes: '192x192' }] }));
  w('web/icons/app.png', 'PNG');
  w('identity/marca/extra.png', 'PNG');
  w('assets/hero-claro.png', 'PNG');
  w('assets/activos.json', JSON.stringify({ archivos: [{ ruta: 'hero-claro.png' }, { ruta: 'stats-claro.svg' }] }));
  const { brief } = extract(d);
  const marca = brief.recursosVisuales.marca;
  assert.equal(marca.estado, 'observado');
  assert.equal(marca.icono.ruta, 'public/icon.svg');
  assert.equal(marca.icono.fuente, 'package.json');
  assert.match(marca.icono.razon, /declara "icon"/);
  assert.equal(marca.logo.ruta, 'marca/logo-claro.svg');
  assert.equal(marca.logo.fuente, 'package.json');
  assert.equal(marca.banner.ruta, 'docs/banner-portada.png');
  assert.ok(marca.candidatos.some(c => c.ruta === 'web/icons/app.png'), 'detecta manifest web');
  assert.ok(!marca.candidatos.some(c => c.ruta === 'assets/hero-claro.png'), 'ignora activos generados');
  assert.equal(marca.candidatos.find(c => c.ruta === 'marca/logo-claro.svg').formato, 'svg');
  assert.equal(typeof marca.icono.bytes, 'number');

  const sin = extract(fixture()).brief.recursosVisuales.marca;
  assert.equal(sin.estado, 'desconocido');
  assert.equal(sin.icono, null);
  assert.equal(sin.logo, null);
  assert.deepEqual(sin.candidatos, []);
});

test('determinista: misma entrada, misma salida', () => {
  const d = fixture();
  assert.equal(JSON.stringify(extract(d)), JSON.stringify(extract(d)));
});

test('solo lectura: no modifica el proyecto', () => {
  const d = fixture(); const antes = fs.readdirSync(d).sort();
  extract(d); assert.deepEqual(fs.readdirSync(d).sort(), antes);
});

test('CLI escribe project-brief.json y structure.json fuera del proyecto', () => {
  const d = fixture(), out = fs.mkdtempSync(path.join(os.tmpdir(), 'sorena-out-'));
  execFileSync('node', [path.resolve('tools/extractor/extract.mjs'), d, '--out', out]);
  assert.ok(fs.existsSync(path.join(out, 'project-brief.json')) && fs.existsSync(path.join(out, 'structure.json')));
});

test('carpeta inexistente da error claro', () => {
  assert.throws(() => extract('/ruta/que/no/existe'), /No es una carpeta/);
});
