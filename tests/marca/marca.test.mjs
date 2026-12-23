import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { elegir, hash32 } from '../../tools/marca/elegir.mjs';

const CFG_PATH = path.resolve('identity/marca/marca.json');
const cfg = () => JSON.parse(fs.readFileSync(CFG_PATH, 'utf8'));

test('hash32 es estable', () => { assert.equal(hash32('abc'), hash32('abc')); assert.notEqual(hash32('abc'), hash32('abd')); });

test('proyecto ajeno: sin elección explícita se pregunta, nunca se impone', () => {
  const r = elegir({ proyecto: 'x' });
  assert.equal(r.estado, 'preguntar');
  assert.ok(!('markdown' in r));
});

test('proyecto propio: por declaración y por detección en el brief', () => {
  assert.equal(elegir({ proyecto: 'x', esMio: true }).estado, 'ok');
  const brief = { proyecto: 'p', identidad: { repositorio: { valor: 'git+https://github.com/farllirs/p.git' } } };
  const r = elegir({ brief });
  assert.equal(r.estado, 'ok'); assert.match(r.propietario.fuente, /repositorio/);
  const ajeno = { proyecto: 'p', identidad: { repositorio: { valor: 'https://github.com/otra-persona/p' } } };
  assert.equal(elegir({ brief: ajeno }).estado, 'preguntar');
  const parecido = { proyecto: 'p', identidad: { repositorio: { valor: 'https://github.com/farllirs-fan/p' } } };
  assert.equal(elegir({ brief: parecido }).estado, 'preguntar', 'una cuenta de nombre parecido no cuenta');
});

test('alias: autoría y ámbito npm del titular; sin falsos positivos por parecido', () => {
  const b = (id) => ({ proyecto: 'p', identidad: id });
  assert.equal(elegir({ brief: b({ autoria: { valor: 'nyxur' } }) }).estado, 'ok');
  assert.equal(elegir({ brief: b({ autoria: { valor: 'xzp <correo@ejemplo.com>' } }) }).estado, 'ok');
  assert.match(elegir({ brief: b({ nombre: { valor: '@nyxur/opencode' } }) }).propietario.fuente, /@nyxur\//);
  assert.equal(elegir({ brief: b({ nombre: { valor: '@nyxurfake/x' } }) }).estado, 'preguntar');
  assert.equal(elegir({ brief: b({ autoria: { valor: 'xzpfan' } }) }).estado, 'preguntar');
  assert.equal(elegir({ brief: b({ nombre: { valor: 'opencode' } }) }).estado, 'preguntar', 'un nombre sin ámbito no cuenta');
});

test('personajes opcionales: sorena, propios o ninguno', () => {
  assert.equal(elegir({ proyecto: 'x', personajes: 'sorena' }).estado, 'ok');
  assert.equal(elegir({ proyecto: 'x', personajes: 'ninguno' }).estado, 'sin-marca');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pj-'));
  for (const f of ['gato-light.png', 'gato-dark.png']) fs.writeFileSync(path.join(d, f), 'x');
  const r = elegir({ proyecto: 'x', personajes: 'propios', carpetaPropios: d });
  assert.deepEqual(r.iconos, ['gato']); assert.match(r.markdown, /gato-dark\.png/);
  assert.ok(r.archivos_a_copiar.every(a => a.origen.startsWith(d)));
  assert.throws(() => elegir({ proyecto: 'x', personajes: 'propios' }), /--propios/);
});

test('misma semilla, misma elección; semillas distintas cubren los tres iconos y las tres ubicaciones', () => {
  const a = elegir({ proyecto: 'demo', esMio: true }), b = elegir({ proyecto: 'demo', esMio: true });
  assert.deepEqual(a, b);
  const iconos = new Set(), ubic = new Set();
  for (let i = 0; i < 60; i++) { const r = elegir({ proyecto: 'p' + i, esMio: true }); iconos.add(r.iconos[0]); ubic.add(r.ubicacion); }
  assert.equal(iconos.size, 3); assert.equal(ubic.size, 3);
});

test('la elección explícita manda sobre el azar', () => {
  const r = elegir({ proyecto: 'x', esMio: true, icono: 'rena', ubicacion: 'secreto' });
  assert.deepEqual(r.iconos, ['rena']); assert.equal(r.ubicacion, 'secreto');
  assert.match(r.markdown, /^<details>\n<summary>·<\/summary>/);
  assert.match(r.informe, /elegida/);
  const tres = elegir({ proyecto: 'x', esMio: true, icono: 'los-tres', ubicacion: 'pie' });
  assert.equal(tres.iconos.length, 3); assert.equal((tres.markdown.match(/<picture>/g) || []).length, 3);
  assert.equal(elegir({ proyecto: 'x', icono: 'ninguno' }).estado, 'sin-marca');
});

test('el fragmento usa <picture> con tema, alt descriptivo y recursos que existen', () => {
  const r = elegir({ proyecto: 'x', esMio: true, icono: 'soi', ubicacion: 'pie', rutaRecursos: 'docs/img/' });
  assert.match(r.markdown, /prefers-color-scheme: dark/);
  assert.match(r.markdown, /alt="Soi Karuse, personaje de SORENA"/);
  assert.match(r.markdown, /srcset="docs\/img\/soi\.svg"/);
  for (const f of r.archivos_a_copiar) assert.ok(fs.existsSync(f.origen), f.origen);
  assert.ok(r.archivos_a_copiar.every(f => f.destino.startsWith('docs/img/')));
});

test('transparencia: siempre se informa dónde va la marca y qué falta verificar', () => {
  const r = elegir({ proyecto: 'x', esMio: true });
  assert.match(r.informe, /ubicación «(pie|separador|secreto)»/);
  assert.ok(r.avisos.some(a => /licencia/i.test(a)) && r.avisos.some(a => /width/.test(a)));
  assert.ok(!r.avisos.some(a => /por confirmar/.test(a)), 'las cuentas titulares ya están confirmadas');
});

test('ancho menor al mínimo legible sube al mínimo y avisa', () => {
  const r = elegir({ proyecto: 'x', esMio: true, ancho: 16 });
  assert.equal(r.ancho, cfg().tamano_minimo_px); assert.ok(r.avisos.some(a => /mínimo/.test(a)));
});

test('valores inválidos dan error claro', () => {
  assert.throws(() => elegir({ proyecto: 'x', esMio: true, icono: 'zzz' }), /Icono desconocido/);
  assert.throws(() => elegir({ proyecto: 'x', esMio: true, ubicacion: 'zzz' }), /Ubicación desconocida/);
  assert.throws(() => elegir({ esMio: true }), /Falta el nombre/);
});

test('CLI: código 3 si no está autorizado, 0 si todo bien', () => {
  const bin = path.resolve('tools/marca/elegir.mjs');
  assert.equal(spawnSync('node', [bin, '--proyecto', 'x']).status, 3);
  const ok = JSON.parse(execFileSync('node', [bin, '--proyecto', 'x', '--es-mio', '--icono', 'nagi', '--ubicacion', 'separador']));
  assert.equal(ok.estado, 'ok'); assert.deepEqual(ok.iconos, ['nagi']);
});

test('los recursos registrados existen y los PNG son válidos', () => {
  for (const ic of Object.values(cfg().iconos)) for (const rel of [...Object.values(ic.svg), ...Object.values(ic.png)]) {
    const f = path.resolve('identity/marca', rel); assert.ok(fs.existsSync(f), rel);
    if (f.endsWith('.png')) assert.equal(fs.readFileSync(f).subarray(1, 4).toString(), 'PNG');
  }
});

test('uso comercial: los personajes SORENA piden permiso; los propios no', () => {
  assert.equal(elegir({ proyecto: 'x', personajes: 'sorena', comercial: true }).estado, 'requiere-permiso');
  assert.equal(elegir({ proyecto: 'x', esMio: true, comercial: true }).estado, 'ok');
});

test('sub-icono: discreto, sin nombrar al personaje', () => {
  const r = elegir({ proyecto: 'x', personajes: 'sorena', icono: 'soi', estilo: 'subicono', ubicacion: 'pie' });
  assert.match(r.markdown, /alt="gato"/); assert.ok(!/Soi Karuse/.test(r.markdown));
  for (const a of r.archivos_a_copiar) assert.ok(fs.existsSync(a.origen));
});
