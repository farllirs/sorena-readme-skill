import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

import { calcularEstadisticas } from '../../tools/activos/estadisticas.mjs';
import { svgEstadisticas, svgLenguajes, svgInsignias, svgSeparador, svgCabecera, formatoNumero, formatoVersion, altEstadisticas, altCabecera } from '../../tools/activos/svg.mjs';
import { htmlHero, htmlAnimacion, HERO, ANIMACION, altHero, altAnimacion } from '../../tools/activos/html.mjs';
import { cargarPaleta, generarActivos, RECETAS } from '../../tools/activos/generar.mjs';
import { verificarActivos } from '../../tools/activos/verificar.mjs';
import { detectarMotor, cargarMotor, renderizar } from '../../tools/activos/motor.mjs';

const RAIZ = path.resolve('.');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'sorena-activos-'));
test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const escribir = (base, rel, contenido) => {
  const abs = path.join(base, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, contenido);
};
const carpeta = nombre => {
  const d = path.join(TMP, nombre);
  fs.mkdirSync(d, { recursive: true });
  return d;
};

const README = '# Demo\n\nProyecto de prueba.\n\n![captura](x.png)\n\n[guía](docs/guia.md)\n\n## Uso\n\nEjecuta la app.\n';

function proyectoDemo(nombre = 'proyecto-demo') {
  const p = carpeta(nombre);
  escribir(p, 'package.json', JSON.stringify({
    name: 'demo-app', version: '1.2.3', description: 'Demo para pruebas', license: 'MIT',
    repository: 'https://example.com/demo', dependencies: { a: '1' }, devDependencies: { b: '1', c: '2' },
  }) + '\n');
  escribir(p, 'README.md', README);
  escribir(p, 'src/index.js', 'export const x = 1;\nexport const y = 2;\n');
  escribir(p, 'src/estilos.css', 'body { margin: 0; }\n');
  escribir(p, 'test/index.test.js', "test('x', () => {});\nit('y', () => {});\n");
  escribir(p, 'config/datos.json', '{\n  "a": 1\n}\n');
  escribir(p, '.env', 'SECRETO=1\n');
  escribir(p, 'node_modules/x.js', 'module.exports = 1;\n');
  return p;
}

function motorFalso(nombre = 'motor-falso', conAnimacion = true) {
  const d = carpeta(nombre);
  escribir(d, 'package.json', JSON.stringify({ name: 'motor-falso', version: '9.9.9', type: 'module', main: 'index.js', exports: { '.': { import: './index.js' } } }) + '\n');
  escribir(d, 'index.js', `export async function render(html, opts = {}) {
  return Buffer.from(['R', opts.format, opts.width + 'x' + opts.height, opts.background || '', html.length].join('|'));
}
${conAnimacion ? `export async function renderAnimation(html, opts = {}) {
  return Buffer.from(['A', opts.format, opts.width + 'x' + opts.height, opts.fps, opts.duration, opts.loop, opts.background || ''].join('|'));
}` : ''}
`);
  return d;
}

const lum = h => {
  const c = h.replace('#', '').match(/\w\w/g).map(x => parseInt(x, 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contraste = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// ---------- estadísticas ----------

test('estadísticas: cuenta archivos, líneas, lenguajes, pruebas y README del proyecto', () => {
  const p = proyectoDemo('estadisticas');
  const s = calcularEstadisticas(p);
  assert.equal(s.esquema, 1);
  assert.equal(s.proyecto.nombre, 'demo-app');
  assert.equal(s.proyecto.version, '1.2.3');
  assert.equal(s.proyecto.licencia, 'MIT');
  assert.equal(s.proyecto.descripcion, 'Demo para pruebas');

  assert.equal(s.archivos.total, 6);
  assert.equal(s.archivos.secretosOmitidos, 1);
  assert.equal(s.archivos.carpetasOmitidas, 1);
  assert.equal(s.archivos.enlacesOmitidos, 0);

  assert.deepEqual(s.lineas, { codigo: 5, documentacion: 11, datos: 4, total: 20 });
  assert.deepEqual(s.lenguajes.map(l => l.nombre), ['JavaScript', 'CSS']);
  assert.equal(s.lenguajes[0].archivos, 2);
  assert.equal(s.lenguajes[0].lineas, 4);
  assert.equal(s.lenguajes[1].lineas, 1);
  assert.ok(!s.lenguajes.some(l => l.nombre === 'JSON' || l.nombre === 'Markdown'));

  assert.equal(s.pruebas.archivos, 1);
  assert.equal(s.pruebas.casos, 2);
  assert.deepEqual(s.readme, { ruta: 'README.md', lineas: 11, palabras: 12, secciones: 2, imagenes: 1, enlaces: 1 });
  assert.deepEqual(s.dependencias, { total: 3, produccion: 1, desarrollo: 2, fuente: 'package.json' });
  assert.equal(s.git.disponible, false);
  assert.equal(s.extensiones[0].extension, '.js');
  assert.equal(s.extensiones[0].archivos, 2);
  assert.ok(s.lenguajes.every(l => l.porcentaje > 0));
});

test('estadísticas: deterministas y sin fecha; carpeta inválida falla', () => {
  const p = proyectoDemo('determinismo');
  const a = JSON.stringify(calcularEstadisticas(p));
  const b = JSON.stringify(calcularEstadisticas(p));
  assert.equal(a, b);
  assert.ok(!/\d{4}-\d{2}-\d{2}T/.test(a), 'no debe incluir marcas de tiempo');
  assert.throws(() => calcularEstadisticas(path.join(p, 'no-existe')), /No es una carpeta/);
});

test('estadísticas: sin package.json usa el nombre de la carpeta y no inventa datos', () => {
  const p = carpeta('sin-manifiesto');
  escribir(p, 'README.md', '# Hola\n');
  const s = calcularEstadisticas(p);
  assert.equal(s.proyecto.nombre, 'sin-manifiesto');
  assert.equal(s.proyecto.version, null);
  assert.equal(s.dependencias.total, null);
  assert.equal(s.lenguajes.length, 0);
  assert.equal(s.lineas.documentacion, 1);
  assert.equal(formatoNumero(s.archivos.total), '1');
});

test('estadísticas: lee versión y licencia también de pyproject.toml y Cargo.toml', () => {
  const py = carpeta('proyecto-py');
  escribir(py, 'pyproject.toml', '[project]\nname = "demo-py"\nversion = "2.4.0"\ndescription = "Demo Python"\nlicense = "MIT"\ndependencies = [\n  "requests>=2",\n  "click",\n]\n');
  const s = calcularEstadisticas(py);
  assert.equal(s.proyecto.nombre, 'demo-py');
  assert.equal(s.proyecto.version, '2.4.0');
  assert.equal(s.proyecto.licencia, 'MIT');
  assert.equal(s.proyecto.descripcion, 'Demo Python');
  assert.equal(s.proyecto.fuente, 'pyproject.toml');
  assert.equal(s.dependencias.total, 2);

  const rs = carpeta('proyecto-rs');
  escribir(rs, 'Cargo.toml', '[package]\nname = "demo-rs"\nversion = "0.9.1"\ndescription = "Demo Rust"\nlicense = "Apache-2.0"\n');
  const c = calcularEstadisticas(rs);
  assert.equal(c.proyecto.nombre, 'demo-rs');
  assert.equal(c.proyecto.version, '0.9.1');
  assert.equal(c.proyecto.licencia, 'Apache-2.0');
  assert.equal(c.proyecto.fuente, 'Cargo.toml');
});

// ---------- SVG nativo y HTML ----------

test('formatoNumero agrupa miles con punto', () => {
  assert.equal(formatoNumero(0), '0');
  assert.equal(formatoNumero(1234), '1.234');
  assert.equal(formatoNumero(1234567), '1.234.567');
});

test('SVG nativo: estructura accesible, sin scripts, determinista y escapa XML', () => {
  const p = proyectoDemo('svg');
  const s = calcularEstadisticas(p);
  const clon = JSON.parse(JSON.stringify(s));
  clon.proyecto.nombre = '<Demo & "Cía">';
  clon.proyecto.descripcion = '<script>alert(1)</script>';
  const t = cargarPaleta({ paleta: 'sorena' }).tokens.claro;

  for (const [nombre, svg] of [
    ['stats', svgEstadisticas(clon, t)],
    ['lenguajes', svgLenguajes(clon, t)],
    ['separador', svgSeparador(t)],
    ['insignia', svgInsignias(clon, t)[0].svg],
  ]) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+" viewBox="0 0 \d+ \d+" role="img" aria-labelledby="titulo">/, nombre);
    assert.match(svg, /<title id="titulo">[^<]+<\/title>/, `${nombre}: title`);
    assert.ok(!/<script/i.test(svg) && !/\son\w+\s*=/i.test(svg) && !/javascript:/i.test(svg), `${nombre}: sin código`);
    assert.ok(!/\sfill="rgba\(/i.test(svg), `${nombre}: usa fill sólido`);
  }
  const svg = svgEstadisticas(clon, t);
  assert.ok(svg.includes('&lt;Demo &amp; &quot;Cía&quot;&gt;'), 'nombre escapado');
  assert.ok(!svg.includes('<Demo'), 'sin marcado crudo');
  assert.ok(!svg.includes('<script>alert'), 'descripción escapada');
  assert.match(svg, /aria-labelledby="titulo"/);

  const igual = svgEstadisticas(s, t);
  assert.equal(igual, svgEstadisticas(s, t), 'determinista');
  assert.equal(altEstadisticas(s), `Tarjeta de estadísticas de demo-app (versión v1.2.3): 6 archivos, 5 líneas de código, 2 lenguajes y 2 casos de prueba detectados.`);
  assert.equal(formatoVersion('1.2.3'), 'v1.2.3');
  assert.equal(formatoVersion('v2.0.0'), 'v2.0.0');
  assert.equal(formatoVersion(''), '');
  assert.match(svgEstadisticas(s, t), />v1\.2\.3 · MIT</);

  const sinLenguajes = calcularEstadisticas(carpeta('vacio'));
  const svgVacio = svgLenguajes(sinLenguajes, t);
  assert.match(svgVacio, /Sin lenguajes detectados/);
  const insignias = svgInsignias(s, t);
  assert.equal(insignias.length, 6, 'archivos, líneas, lenguajes, pruebas, versión y licencia');
  assert.equal(insignias.find(b => b.clave === 'version').valor, 'v1.2.3');
  assert.match(insignias.find(b => b.clave === 'version').svg, />v1\.2\.3</);
  assert.equal(svgInsignias(sinLenguajes, t).length, 4, 'sin versión ni licencia');
});

test('cabecera de sección: canvas de 1200, texto legible, XML escapado y determinista', () => {
  const t = cargarPaleta({ paleta: 'sorena' }).tokens.claro;
  const svg = svgCabecera('<Demo & "Cía">', 'Uso <b>diario</b> & salida', t);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="1200" height="180" viewBox="0 0 1200 180" role="img" aria-labelledby="titulo">/);
  assert.match(svg, /<title id="titulo">Cabecera de sección: &lt;Demo &amp; &quot;Cía&quot;&gt;/);
  assert.ok(svg.includes('&lt;Demo &amp; &quot;Cía&quot;&gt;'));
  assert.ok(!svg.includes('<Demo') && !svg.includes('<b>diario</b>') && !/<script/i.test(svg));
  const tamanos = [...svg.matchAll(/font-size="([\d.]+)"/g)].map(m => Number(m[1]));
  assert.ok(tamanos.length >= 2 && Math.min(...tamanos) >= 20, `tamaños: ${tamanos}`);
  assert.equal(svg, svgCabecera('<Demo & "Cía">', 'Uso <b>diario</b> & salida', t), 'determinista');
  const sinSub = svgCabecera('Solo título', '', t);
  assert.ok(!/<text[^>]*font-size="20"/.test(sinSub));
  assert.equal(altCabecera('Hola', 'Mundo'), 'Cabecera de sección: Hola. Mundo');
  assert.equal(altCabecera('Hola', ''), 'Cabecera de sección: Hola');
  assert.equal(altCabecera('', ''), 'Cabecera de sección: sin título');
});

test('generador: receta cabecera con título y subtítulo propios en la guía', async () => {
  const p = proyectoDemo('demo-cabecera');
  const out = path.join(p, 'assets');
  const r = await generarActivos({ raiz: p, out, recetas: ['cabecera'], temas: ['claro', 'oscuro'], fecha: '2026-12-20', titulo: 'Cómo empezar & probar', subtitulo: 'Tres pasos' });
  assert.deepEqual(r.generados, ['cabecera-claro.svg', 'cabecera-oscuro.svg']);
  for (const a of r.manifiesto.archivos) {
    assert.equal(a.receta, 'cabecera');
    assert.equal(a.ancho, 1200);
    assert.equal(a.alto, 180);
    assert.equal(a.fidelidad, 'documentada');
    assert.match(a.alt, /Cabecera de sección: Cómo empezar & probar/);
  }
  const guia = fs.readFileSync(path.join(out, 'activos.md'), 'utf8');
  assert.match(guia, /### Cabecera de sección/);
  assert.match(guia, /cabecera-claro\.svg/);
  assert.match(r.manifiesto.comando, /--titulo Cómo empezar & probar/);
  assert.equal(verificarActivos(out).ok, true);
});

test('temas: contraste suficiente de texto y gráficas en claro y oscuro', () => {
  const temas = JSON.parse(fs.readFileSync(path.join(RAIZ, 'tools/activos/temas.json'), 'utf8')).temas;
  assert.ok(temas.sorena, 'debe existir la paleta sorena');
  for (const [nombreTema, tema] of Object.entries(temas)) {
    for (const modo of ['claro', 'oscuro']) {
      const t = tema[modo];
      const c = (a, b) => contraste(a, b);
      assert.ok(c(t.tinta, t.fondo) >= 7, `${nombreTema}.${modo} tinta/fondo`);
      assert.ok(c(t.tinta, t.tarjeta) >= 7, `${nombreTema}.${modo} tinta/tarjeta`);
      assert.ok(c(t.tenue, t.fondo) >= 4.5, `${nombreTema}.${modo} tenue/fondo`);
      assert.ok(c(t.tenue, t.tarjeta) >= 4.5, `${nombreTema}.${modo} tenue/tarjeta`);
      assert.ok(t.acentos.length >= 3 && t.grafica.length >= 5, `${nombreTema}.${modo} listas de color`);
      for (const col of t.acentos) {
        assert.ok(c(col, t.fondo) >= 3 && c(col, t.tarjeta) >= 3, `${nombreTema}.${modo} acento ${col} sobre fondos`);
      }
      for (const col of t.grafica) {
        assert.ok(c(col, t.fondo) >= 3, `${nombreTema}.${modo} gráfica ${col}/fondo`);
        assert.ok(c(col, t.tarjeta) >= 4.5, `${nombreTema}.${modo} gráfica ${col}/tarjeta`);
      }
      assert.ok(c(t.fondo, t.tinta) >= 7, 'texto de insignia (fondo sobre tinta)');
    }
  }
});

test('paleta personalizada: carga tokens propios y rechaza estructuras inválidas', () => {
  const tokens = {
    claro: { fondo: '#FFFFFF', tarjeta: '#F7F7F7', linea: '#DDDDDD', tinta: '#111111', tenue: '#555555', acentos: ['#000000'], grafica: ['#123456'] },
    oscuro: { fondo: '#000000', tarjeta: '#111111', linea: '#333333', tinta: '#FFFFFF', tenue: '#BBBBBB', acentos: ['#FFFFFF'], grafica: ['#ABCDEF'] },
  };
  const ruta = path.join(carpeta('tokens'), 'paleta.json');
  fs.writeFileSync(ruta, JSON.stringify({ nombre: 'Mía', ...tokens }));
  const p = cargarPaleta({ tokens: ruta });
  assert.equal(p.nombre, 'Mía');
  assert.equal(p.tokens.claro.fondo, '#FFFFFF');

  const mala = path.join(carpeta('tokens-malos'), 'mala.json');
  fs.writeFileSync(mala, JSON.stringify({ claro: tokens.claro }));
  assert.throws(() => cargarPaleta({ tokens: mala }), /no define «oscuro»/);
  assert.throws(() => cargarPaleta({ paleta: 'inexistente' }), /Paleta desconocida/);
  const sinAcentos = path.join(carpeta('tokens-sin-acentos'), 'sin.json');
  fs.writeFileSync(sinAcentos, JSON.stringify({ ...tokens, claro: { ...tokens.claro, acentos: [] } }));
  assert.throws(() => cargarPaleta({ tokens: sinAcentos }), /acentos/);
});

test('plantillas HTML: hero y animación con cifras, texto escapado y medidas fijas', () => {
  const s = calcularEstadisticas(proyectoDemo('html'));
  s.proyecto.descripcion = '<b>Demo</b> & "prueba"';
  const t = cargarPaleta({ paleta: 'sorena' }).tokens.claro;
  const hero = htmlHero(s, t);
  assert.match(hero, new RegExp(`width:${HERO.ancho}px;height:${HERO.alto}px`));
  assert.ok(hero.includes('&lt;b&gt;Demo&lt;/b&gt; &amp; &quot;prueba&quot;'), 'descripción escapada');
  assert.ok(!hero.includes('<b>Demo</b>'));
  assert.ok(hero.includes('demo-app') && hero.includes('>6<') && hero.includes('>5<'));
  assert.ok(hero.includes('v1.2.3 · MIT'), 'la portada muestra versión y licencia');
  assert.ok(!/<script/i.test(hero), 'sin scripts');

  const anim = htmlAnimacion(s, t);
  assert.match(anim, new RegExp(`width:${ANIMACION.ancho}px;height:${ANIMACION.alto}px`));
  assert.match(anim, /@keyframes/);
  assert.ok(!/<script/i.test(anim));
  assert.match(altHero(s), /Portada de demo-app/);
  assert.match(altAnimacion(s), /Animación de demo-app/);
});

// ---------- generador y verificador ----------

test('generador: recetas nativas en carpeta propia con manifiesto, guía y verificación', async () => {
  const p = proyectoDemo('generado');
  const out = path.join(TMP, 'salida-nativa');
  const r = await generarActivos({ raiz: p, out, recetas: ['stats', 'lenguajes', 'insignias', 'separador'], fecha: '2026-12-20' });
  assert.equal(r.generados.length, 18);
  assert.deepEqual(r.manifiesto.recetas, ['insignias', 'lenguajes', 'separador', 'stats']);
  assert.equal(r.manifiesto.generado_en, '2026-12-20');
  assert.equal(r.manifiesto.motor, null);
  assert.equal(r.manifiesto.paleta.nombre, 'SORENA');
  assert.match(r.manifiesto.comando, /^node tools\/activos\/generar\.mjs <proyecto>/);
  assert.ok(r.manifiesto.comando.includes('--recetas stats,lenguajes,insignias,separador'));

  const man = JSON.parse(fs.readFileSync(path.join(out, 'activos.json'), 'utf8'));
  assert.equal(man.archivos.length, 18);
  const stats = man.archivos.find(a => a.ruta === 'stats-claro.svg');
  assert.equal(stats.tema, 'claro');
  assert.equal(stats.formato, 'svg');
  assert.equal(stats.fidelidad, 'documentada');
  assert.match(stats.sha256, /^[0-9a-f]{64}$/);
  assert.ok(stats.alt.length > 20);
  assert.ok(man.estadisticas.fuentes.conteo);
  assert.equal(man.estadisticas.archivos, 6);
  assert.deepEqual(man.estadisticas.lineas, 5);
  assert.equal(man.estadisticas.version, '1.2.3');
  assert.equal(man.estadisticas.licencia, 'MIT');

  const guia = fs.readFileSync(path.join(out, 'activos.md'), 'utf8');
  assert.match(guia, /^# Activos generados — demo-app/);
  assert.match(guia, /no son arte original/);
  assert.match(guia, /<picture>/);
  assert.match(guia, /stats-claro\.svg/);
  assert.match(guia, /\| Versión \| v1\.2\.3 \|/);
  assert.match(guia, /\| Licencia \| MIT \|/);
  assert.match(guia, /## Datos contados/);
  assert.match(guia, /## Regenerar/);
  assert.ok(guia.includes('node tools/activos/verificar.mjs'));

  const v = verificarActivos(out);
  assert.equal(v.ok, true);
  assert.deepEqual(v, { total: 18, hashDistinto: [], faltantes: [], noListados: [], ok: true });
});

test('generador: las recetas nativas son deterministas byte a byte', async () => {
  const p = proyectoDemo('determinismo-svg');
  const a = path.join(TMP, 'det-a', 'activos'), b = path.join(TMP, 'det-b', 'activos');
  const opts = { raiz: p, recetas: ['stats', 'insignias'], temas: ['claro'], fecha: '2026-12-20' };
  await generarActivos({ ...opts, out: a });
  await generarActivos({ ...opts, out: b });
  for (const f of ['stats-claro.svg', 'badge-lineas-claro.svg', 'activos.json', 'activos.md']) {
    assert.deepEqual(fs.readFileSync(path.join(a, f)), fs.readFileSync(path.join(b, f)), f);
  }
});

test('generador: protege archivos ajenos al manifiesto salvo --forzar', async () => {
  const p = proyectoDemo('proteccion');
  const out = path.join(TMP, 'salida-protegida');
  escribir(out, 'stats-claro.svg', 'archivo ajeno');
  const base = { raiz: p, out, recetas: ['stats'], temas: ['claro'], fecha: '2026-12-20' };
  await assert.rejects(generarActivos(base), /Ya existe/);
  assert.equal(fs.readFileSync(path.join(out, 'stats-claro.svg'), 'utf8'), 'archivo ajeno');
  const r = await generarActivos({ ...base, forzar: true });
  assert.ok(fs.readFileSync(path.join(out, 'stats-claro.svg'), 'utf8').startsWith('<svg'));
  assert.equal(r.manifiesto.archivos.length, 1);
  assert.equal(verificarActivos(out).ok, true);
});

test('generador: valida receta, tema, fecha y raíz', async () => {
  const p = proyectoDemo('validaciones');
  const out = path.join(TMP, 'salida-validaciones');
  await assert.rejects(generarActivos({ raiz: p, out, recetas: ['no-existe'] }), /Receta desconocida/);
  await assert.rejects(generarActivos({ raiz: p, out, recetas: ['stats'], temas: ['mediodía'] }), /Tema desconocido/);
  await assert.rejects(generarActivos({ raiz: p, out, recetas: ['stats'], fecha: '20-12-2026' }), /Fecha inválida/);
  await assert.rejects(generarActivos({ raiz: path.join(p, 'falta'), out }), /No es una carpeta/);
  await assert.rejects(generarActivos({ raiz: p, out, recetas: ['hero'], formato: 'gif', motor: motorFalso('m-formato') }), /Formato de portada no soportado/);
});

test('verificador de activos: detecta cambios, ausencias e imágenes sin registrar', async () => {
  const p = proyectoDemo('verificar');
  const out = path.join(TMP, 'salida-verificar');
  await generarActivos({ raiz: p, out, recetas: ['stats'], temas: ['claro', 'oscuro'], fecha: '2026-12-20' });
  assert.equal(verificarActivos(out).ok, true);

  fs.appendFileSync(path.join(out, 'stats-claro.svg'), '<!-- cambio -->');
  fs.rmSync(path.join(out, 'stats-oscuro.svg'));
  fs.writeFileSync(path.join(out, 'intruso.png'), 'no es una imagen real');
  const v = verificarActivos(out);
  assert.equal(v.ok, false);
  assert.deepEqual(v.hashDistinto, ['stats-claro.svg']);
  assert.deepEqual(v.faltantes, ['stats-oscuro.svg']);
  assert.deepEqual(v.noListados, ['intruso.png']);
  assert.throws(() => verificarActivos(carpeta('sin-manifiesto')), /No existe/);
});

// ---------- adaptador del motor ----------

test('motor: detecta un módulo local, expone su versión y renderiza formatos', async () => {
  const dir = motorFalso('motor-dir');
  const motor = await cargarMotor(dir);
  assert.equal(motor.nombre, 'motor-falso');
  assert.equal(motor.version, '9.9.9');
  assert.equal(motor.animacion, true);
  assert.ok(motor.entrada.endsWith('index.js'));

  const detectado = await detectarMotor({ preferido: dir, raiz: RAIZ });
  assert.ok(detectado.motor);

  const html = '<div>hola</div>';
  const png = await renderizar(motor, html, { formato: 'png', ancho: 1200, alto: 420, fondo: '#F5F2EB' });
  assert.ok(Buffer.isBuffer(png));
  assert.equal(png.toString(), `R|png|1200x420|#F5F2EB|${html.length}`);

  const gif = await renderizar(motor, '<div>hola</div>', { formato: 'gif', ancho: 960, alto: 260, fps: 8, duracion: 1.5, fondo: '#0D0E14' });
  assert.equal(gif.toString(), 'A|gif|960x260|8|1.5|0|#0D0E14');

  const svgAnim = await renderizar(motor, '<div>hola</div>', { formato: 'svg-animado', ancho: 100, alto: 50, fps: 4, duracion: 1 });
  assert.equal(svgAnim.toString(), 'A|svg|100x50|4|1|0|');

  await assert.rejects(renderizar({ nombre: 'sin-animacion', version: '1', api: { render: async () => Buffer.from('x') } }, '<p>x</p>', { formato: 'gif' }), /no expone renderAnimation/);
  await assert.rejects(renderizar({ nombre: 'roto', version: '1', api: {} }, '<p>x</p>', { formato: 'png' }), /no expone render/);
});

test('motor: sin motor disponible devuelve null con intentos registrados', async () => {
  const vacio = carpeta('home-vacio');
  const r = await detectarMotor({ raiz: RAIZ, env: {}, homedir: vacio });
  assert.equal(r.motor, null);
  assert.ok(r.intentos.length >= 1);
  assert.ok(r.intentos.every(i => typeof i.origen === 'string' && typeof i.error === 'string'));
});

test('motor: la ruta pedida inválida falla con mensaje claro', async () => {
  const r = await detectarMotor({ preferido: path.join(TMP, 'no-existe'), raiz: RAIZ });
  assert.equal(r.motor, null);
  assert.match(r.intentos[0].error, /no existe/);
  const p = proyectoDemo('motor-malo');
  await assert.rejects(
    generarActivos({ raiz: p, out: path.join(TMP, 'salida-mala'), recetas: ['hero'], motor: path.join(TMP, 'no-existe') }),
    /No se pudo cargar el motor/,
  );
});

test('generador con motor: portada y animación pasan por render/renderAnimation con el fondo del tema', async () => {
  const p = proyectoDemo('con-motor');
  const dir = motorFalso('motor-render');
  const out = path.join(TMP, 'salida-motor');
  const r = await generarActivos({
    raiz: p, out, motor: dir, recetas: ['hero', 'animacion'], temas: ['claro', 'oscuro'],
    formato: 'webp', anim: 'gif', fps: 8, duracion: 1.5, fecha: '2026-12-20',
  });
  assert.equal(r.generados.length, 4);
  assert.deepEqual(r.avisos, []);
  assert.equal(r.manifiesto.motor.nombre, 'motor-falso');
  assert.equal(r.manifiesto.motor.version, '9.9.9');
  assert.ok(r.manifiesto.motor.via.endsWith('motor-render'));

  assert.equal(fs.readFileSync(path.join(out, 'hero-claro.webp'), 'utf8').startsWith('R|webp|1200x420|#F5F2EB|'), true);
  assert.equal(fs.readFileSync(path.join(out, 'hero-oscuro.webp'), 'utf8').startsWith('R|webp|1200x420|#0D0E14|'), true);
  assert.equal(fs.readFileSync(path.join(out, 'animacion-claro.gif'), 'utf8'), `A|gif|960x260|8|1.5|0|#F5F2EB`);
  assert.equal(fs.readFileSync(path.join(out, 'animacion-oscuro.gif'), 'utf8'), `A|gif|960x260|8|1.5|0|#0D0E14`);

  const hero = r.manifiesto.archivos.find(a => a.ruta === 'hero-claro.webp');
  assert.equal(hero.formato, 'webp');
  assert.equal(hero.fidelidad, 'documentada');
  assert.equal(hero.motor, 'motor-falso 9.9.9');
  assert.equal(hero.ancho, HERO.ancho);
  assert.equal(hero.alto, HERO.alto);
  const anim = r.manifiesto.archivos.find(a => a.ruta === 'animacion-claro.gif');
  assert.equal(anim.fidelidad, 'sin verificar');
  assert.match(anim.alt, /Animación de demo-app/);
  assert.match(anim.nota, /GitHub/);
  assert.match(fs.readFileSync(path.join(out, 'activos.md'), 'utf8'), /con motor-falso 9\.9\.9/);
  assert.equal(verificarActivos(out).ok, true);
});

test('generador con motor: plantilla HTML propia (--html) con alt y medidas declaradas', async () => {
  const p = proyectoDemo('html-propio');
  const dir = motorFalso('motor-html');
  const out = path.join(TMP, 'salida-html');
  const plantilla = path.join(TMP, 'plantilla.html');
  fs.writeFileSync(plantilla, '<div style="width:640px;height:320px;background:#F5F2EB;">Hola SORENA</div>');
  const r = await generarActivos({
    raiz: p, out, motor: dir, recetas: ['personalizado'], html: plantilla, formato: 'webp',
    ancho: 640, alto: 320, alt: 'Mi tarjeta', fecha: '2026-12-20',
  });
  assert.deepEqual(r.generados, ['personalizado.webp']);
  const a = r.manifiesto.archivos[0];
  assert.equal(a.receta, 'personalizado');
  assert.equal(a.alt, 'Mi tarjeta');
  assert.equal(a.ancho, 640);
  assert.equal(a.alto, 320);
  assert.equal(a.formato, 'webp');
  assert.equal(fs.readFileSync(path.join(out, 'personalizado.webp'), 'utf8').startsWith('R|webp|640x320|'), true);
  const guia = fs.readFileSync(path.join(out, 'activos.md'), 'utf8');
  assert.match(guia, /### Activo personalizado/);
  assert.match(guia, /!\[Mi tarjeta\]\([^)]*personalizado\.webp\)/);
  assert.equal(verificarActivos(out).ok, true);
});

test('CLI: la ayuda de las tres herramientas sale con código 0', () => {
  for (const script of ['generar.mjs', 'estadisticas.mjs', 'verificar.mjs']) {
    const r = spawnSync(process.execPath, [path.join(RAIZ, 'tools/activos', script), '--help'], { encoding: 'utf8' });
    assert.equal(r.status, 0, `${script}: ${r.stderr}`);
    assert.match(r.stdout, /^Uso:/, script);
  }
});

test('recetas declaradas: las nativas no dependen del motor y las de motor sí lo anuncian', () => {
  for (const id of ['stats', 'lenguajes', 'insignias', 'separador', 'cabecera']) {
    assert.equal(RECETAS[id].tipo, 'nativo');
    assert.deepEqual(RECETAS[id].formatos, ['svg']);
  }
  for (const id of ['hero', 'animacion']) {
    assert.equal(RECETAS[id].tipo, 'motor');
    assert.ok(RECETAS[id].formatos.length >= 1);
  }
});

// Integración real: solo si Minasuki Render está instalado en el entorno.
test('integración real con Minasuki Render: renderiza un PNG pequeño si está instalado', async t => {
  const { motor } = await detectarMotor({ raiz: RAIZ });
  if (!motor) return t.skip('Minasuki Render no está instalado en este entorno');
  const png = await motor.api.render('<div style="width:100%;height:100%;background:#12103B;color:#F5F2EB;font-family:sans-serif;">SORENA</div>', { width: 96, height: 32, format: 'png' });
  assert.ok(Buffer.isBuffer(png));
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(motor.animacion, 'el motor debe exponer renderAnimation');
});
