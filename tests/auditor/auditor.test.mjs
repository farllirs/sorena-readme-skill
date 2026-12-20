import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { auditarReadme, auditarTexto, informeMarkdown, VERSION, CATEGORIAS } from '../../tools/auditor/auditar.mjs';

function carpeta(nombre) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `sorena-aud-${nombre}-`));
}
function escribir(raiz, rel, contenido) {
  const abs = path.join(raiz, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, contenido);
}
const cli = path.resolve('tools/auditor/auditar.mjs');

function proyectoBueno() {
  const d = carpeta('bueno');
  escribir(d, 'package.json', JSON.stringify({ name: 'demo-tool', version: '1.0.0', license: 'MIT' }));
  escribir(d, 'assets/captura.png', 'PNG');
  escribir(d, 'README.md', [
    '# Demo Tool',
    '',
    'Demo Tool convierte notas sueltas en un informe navegable para equipos pequeños en menos de un minuto.',
    '',
    '![Captura de la salida de Demo Tool](assets/captura.png)',
    '',
    '## Instalación',
    '',
    '```bash',
    'npm install demo-tool',
    '```',
    '',
    '## Uso',
    '',
    'Ejecuta `demo-tool informe.md` y obtén la salida en `salida/`.',
    '',
    '## Licencia',
    '',
    'MIT.',
    '',
  ].join('\n'));
  return d;
}

function proyectoMalo() {
  const d = carpeta('malo');
  escribir(d, 'package.json', JSON.stringify({ name: 'malo', version: '0.0.1' }));
  escribir(d, 'assets/sin-alt.png', 'PNG');
  escribir(d, 'README.md', [
    '# README',
    '',
    '## Overview',
    '',
    '![imagen rota](assets/roto.png)',
    '',
    '![](assets/sin-alt.png)',
    '',
    'Este proyecto es potente, rápido y fácil.',
    '',
    '![a](https://img.shields.io/badge/a-b-c)',
    '![b](https://img.shields.io/badge/a-b-c)',
    '![c](https://img.shields.io/badge/a-b-c)',
    '![d](https://img.shields.io/badge/a-b-c)',
    '![e](https://img.shields.io/badge/a-b-c)',
    '![f](https://img.shields.io/badge/a-b-c)',
    '![g](https://img.shields.io/badge/a-b-c)',
    '',
    '[enlace roto](no-existe.md)',
    '',
    '<script>alert(1)</script>',
    '',
    'Ruta /home/usuario/secreto/demo',
    '',
    '<!-- pendiente: logo -->',
    '',
    '# Otro título',
    '',
    '#### Salto',
    '',
    'TODO',
    '',
  ].join('\n'));
  return d;
}

test('auditoría: un README claro, probado y portable obtiene puntuación alta', () => {
  const d = proyectoBueno();
  const r = auditarReadme(d);
  assert.equal(r.version, VERSION);
  assert.equal(r.proyecto, 'demo-tool');
  assert.equal(r.nivel, 'excelente');
  assert.ok(r.puntuacion >= 85, `puntuación ${r.puntuacion}: ${JSON.stringify(r.hallazgos)}`);
  assert.equal(r.hallazgos.filter(h => h.severidad === 'alta').length, 0);
  assert.deepEqual(Object.keys(r.categorias), Object.keys(CATEGORIAS));
  assert.ok(!r.hallazgos.some(h => h.codigo === 'sin-primera-pantalla'));
  assert.ok(!r.hallazgos.some(h => h.codigo === 'prueba-tarde'));
  assert.ok(!r.hallazgos.some(h => h.codigo === 'sin-comando'));
  assert.match(r.resumen, /\/100 · excelente/);
});

test('auditoría: detecta problemas de claridad, prueba, estructura, accesibilidad, portabilidad e higiene', () => {
  const d = proyectoMalo();
  const r = auditarReadme(d);
  const codigos = new Set(r.hallazgos.map(h => h.codigo));
  assert.ok(r.puntuacion < 60, `puntuación ${r.puntuacion}`);
  assert.ok(['mejorable', 'floja'].includes(r.nivel));
  for (const c of ['titulo-generico', 'valor-generico', 'afirmacion-sin-prueba', 'muro-insignias', 'varios-h1', 'salto-encabezado', 'marcadores', 'sin-licencia', 'rutas-absolutas', 'html-activo', 'sin-comando']) {
    assert.ok(codigos.has(c), `falta el código ${c}: ${[...codigos].join(', ')}`);
  }
  assert.ok(r.hallazgos.some(h => h.codigo.startsWith('extractor-imagen-rota')));
  assert.ok(r.hallazgos.some(h => h.codigo.startsWith('extractor-imagen-sin-alt')));
  assert.ok(r.hallazgos.some(h => h.codigo.startsWith('extractor-enlace-roto')));
  const severidades = r.hallazgos.map(h => ({ alta: 0, media: 1, baja: 2 })[h.severidad]);
  assert.deepEqual(severidades, [...severidades].sort((a, b) => a - b), 'hallazgos ordenados por severidad');
  for (const h of r.hallazgos) {
    assert.ok(h.mensaje && h.sugerencia && h.categoria && Number.isFinite(h.puntos) && h.puntos < 0);
  }
  for (const c of Object.values(r.categorias)) {
    assert.ok(c.puntos >= 0 && c.puntos <= c.max);
  }
});

test('auditoría: revisa SVG referenciados (viewBox, title, texto, scripts, animación y peso)', () => {
  const d = carpeta('svg');
  escribir(d, 'README.md', [
    '# Figuras Demo',
    '',
    'Figuras Demo genera diagramas de flujo para documentación técnica sin depender de servicios externos.',
    '',
    '![Diagrama de flujo](fig.svg)',
    '',
    '## Licencia',
    '',
    'MIT.',
    '',
  ].join('\n'));
  escribir(d, 'fig.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400"><script>alert(1)</script><text x="10" y="50" font-size="10">hola</text><animate attributeName="opacity" dur="1s"/></svg>');
  const r = auditarReadme(d);
  const porCodigo = new Map(r.hallazgos.map(h => [h.codigo, h]));
  for (const c of ['svg-titulo', 'svg-activo', 'svg-texto-pequeno', 'svg-animado']) {
    assert.ok(porCodigo.has(c), `falta ${c}`);
    assert.equal(porCodigo.get(c).archivo, 'fig.svg');
  }
  assert.equal(porCodigo.get('svg-activo').severidad, 'alta');
  assert.equal(porCodigo.get('svg-activo').categoria, 'portabilidad');

  const bueno = carpeta('svg-bueno');
  escribir(bueno, 'README.md', '# Figuras Buenas\n\nFiguras Buenas genera diagramas claros para documentación técnica sin servicios externos.\n\n![Diagrama](fig.svg)\n\n## Licencia\n\nMIT.\n');
  escribir(bueno, 'fig.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300" role="img" aria-labelledby="t"><title id="t">Diagrama</title><text x="20" y="60" font-size="24">Hola</text></svg>');
  const rb = auditarReadme(bueno);
  assert.ok(!rb.hallazgos.some(h => h.codigo.startsWith('svg-')), JSON.stringify(rb.hallazgos));

  const sinViewBox = carpeta('svg-sin-viewbox');
  escribir(sinViewBox, 'README.md', '# Mínimo\n\nMínimo resume notas del equipo en una página navegable sin instalar nada.\n\n![Logo](logo.svg)\n\n## Licencia\n\nMIT.\n');
  escribir(sinViewBox, 'logo.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><title>Logo</title></svg>');
  const rs = auditarReadme(sinViewBox);
  assert.ok(rs.hallazgos.some(h => h.codigo === 'svg-sin-viewbox'));
});

test('auditoría: texto suelto sin proyecto funciona y es determinista', () => {
  const md = '# Demo\n\nDemo convierte datos en tablas legibles para cualquier equipo en segundos.\n\n```js\nconsole.log(1)\n```\n';
  const a = auditarTexto(md, { raiz: os.tmpdir(), proyecto: 'demo' });
  const b = auditarTexto(md, { raiz: os.tmpdir(), proyecto: 'demo' });
  assert.deepEqual(a, b);
  assert.equal(a.proyecto, 'demo');
  assert.equal(a.readme, 'README.md');
  const vacio = auditarTexto('', { raiz: os.tmpdir(), proyecto: 'vacio' });
  assert.ok(vacio.puntuacion < 50);
  assert.ok(vacio.hallazgos.some(h => h.codigo === 'sin-titulo'));
  assert.ok(vacio.hallazgos.some(h => h.codigo === 'sin-primera-pantalla'));
});

test('auditoría: informe Markdown y CLI (ayuda, JSON, mínimo y errores)', () => {
  const d = proyectoBueno();
  const r = auditarReadme(d);
  const md = informeMarkdown(r);
  assert.match(md, /^# Auditoría de demo-tool/);
  assert.match(md, /\| claridad \| \d+\/25 \|/);
  assert.match(md, /## Hallazgos/);

  const help = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /^Uso:/);

  const json = spawnSync(process.execPath, [cli, d, '--json'], { encoding: 'utf8' });
  assert.equal(json.status, 0, json.stderr);
  const dato = JSON.parse(json.stdout);
  assert.equal(dato.proyecto, 'demo-tool');
  assert.ok(dato.puntuacion >= 85);

  const justo = spawnSync(process.execPath, [cli, d, '--minimo', String(dato.puntuacion)], { encoding: 'utf8' });
  assert.equal(justo.status, 0, justo.stderr);
  const alto = spawnSync(process.execPath, [cli, d, '--minimo', '101'], { encoding: 'utf8' });
  assert.equal(alto.status, 1);
  assert.match(alto.stderr, /por debajo del mínimo 101/);

  const sinArgs = spawnSync(process.execPath, [cli], { encoding: 'utf8' });
  assert.equal(sinArgs.status, 1);
  const faltante = spawnSync(process.execPath, [cli, path.join(d, 'no-existe')], { encoding: 'utf8' });
  assert.equal(faltante.status, 1);
  assert.match(faltante.stderr, /No es una carpeta/);
  const minimoMalo = spawnSync(process.execPath, [cli, d, '--minimo', 'x'], { encoding: 'utf8' });
  assert.equal(minimoMalo.status, 1);
  assert.match(minimoMalo.stderr, /minimo inválido/);
  const sinReadme = carpeta('sin-readme');
  const noReadme = spawnSync(process.execPath, [cli, sinReadme], { encoding: 'utf8' });
  assert.equal(noReadme.status, 1);
  assert.match(noReadme.stderr, /No se pudo leer README\.md/);
});
