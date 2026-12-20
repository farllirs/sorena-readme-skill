import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { verificar } from '../../tools/recursos/verificar.mjs';

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function proyecto() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sorena-rec-'));
  const w = (rel, data) => { const f = path.join(d, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); return data; };
  const a = w('img/a.png', Buffer.from('PNG-A')), b = w('img/b.svg', '<svg/>'), c = w('img/copia.svg', '<svg/>');
  const reg = { esquema: 1, archivos: [
    { ruta: 'img/a.png', autoria: 'titular', tratamiento: 'ninguno', estado: 'original', sha256: sha(a) },
    { ruta: 'img/b.svg', autoria: 'titular', tratamiento: 'ninguno', estado: 'original', sha256: sha(Buffer.from(b)) },
    { ruta: 'img/copia.svg', autoria: 'titular', tratamiento: 'copia exacta', estado: 'original', copiaDe: 'img/b.svg', sha256: sha(Buffer.from(c)) }] };
  w('reg.json', JSON.stringify(reg));
  return { d, w, reg };
}

test('todo en orden', () => { const { d } = proyecto(); const r = verificar(d, 'reg.json'); assert.ok(r.ok); assert.equal(r.total, 3); assert.equal(r.porEstado.original, 3); });

test('imagen sin registrar', () => { const { d, w } = proyecto(); w('img/nueva.png', 'x'); const r = verificar(d, 'reg.json'); assert.deepEqual(r.noListadas, ['img/nueva.png']); assert.ok(!r.ok); });

test('imagen modificada desde el registro', () => { const { d, w } = proyecto(); w('img/a.png', Buffer.from('PNG-A-editada')); assert.deepEqual(verificar(d, 'reg.json').hashDistinto, ['img/a.png']); });

test('registrada pero ausente', () => { const { d } = proyecto(); fs.rmSync(path.join(d, 'img/a.png')); assert.deepEqual(verificar(d, 'reg.json').faltantes, ['img/a.png']); });

test('una copia que deja de coincidir con su origen se detecta', () => {
  const { d, w, reg } = proyecto(); const nuevo = w('img/copia.svg', '<svg><g/></svg>');
  reg.archivos[2].sha256 = sha(Buffer.from(nuevo)); w('reg.json', JSON.stringify(reg));
  assert.deepEqual(verificar(d, 'reg.json').copiasDistintas, ['img/copia.svg']);
});

test('detecta credenciales C2PA y avisa si un original las lleva', () => {
  const { d, w, reg } = proyecto(); const dato = w('img/a.png', Buffer.from('PNG-A c2pa manifest'));
  reg.archivos[0].sha256 = sha(dato); w('reg.json', JSON.stringify(reg));
  const r = verificar(d, 'reg.json'); assert.deepEqual(r.conC2pa, ['img/a.png']); assert.deepEqual(r.originalesConC2pa, ['img/a.png']); assert.ok(!r.ok);
});

test('no modifica ningún archivo (solo lectura)', () => {
  const { d } = proyecto(); const antes = fs.readFileSync(path.join(d, 'img/a.png')); verificar(d, 'reg.json');
  assert.deepEqual(fs.readFileSync(path.join(d, 'img/a.png')), antes);
});

test('las carpetas con manifiesto de activos generados quedan para tools/activos/verificar.mjs', () => {
  const { d, w } = proyecto();
  w('assets/hero-claro.png', 'PNG generado');
  w('assets/activos.json', JSON.stringify({ esquema: 1, archivos: [] }));
  const r = verificar(d, 'reg.json');
  assert.ok(r.ok, 'no debe marcar los activos como sin registrar');
  assert.equal(r.total, 3);
  w('otra/foto.png', 'PNG de la persona sin registrar');
  assert.deepEqual(verificar(d, 'reg.json').noListadas, ['otra/foto.png']);
});

test('el registro real del repositorio está en orden', () => {
  const r = spawnSync('node', ['tools/recursos/verificar.mjs'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Con credenciales C2PA: 0/);
});
