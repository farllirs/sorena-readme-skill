import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { crearServidor } from '../../tools/preview/serve.mjs';
import { catalogo } from '../../tools/pagina/plan.mjs';

test('cada función del catálogo tiene ficha', () => {
  const t = fs.readFileSync(new URL('../../references/fichas-funciones.md', import.meta.url), 'utf8');
  assert.deepEqual(catalogo().filter(f => !t.includes(`| ${f} |`)), []);
});

test('web y multimedia: otro origen, sin secretos, cambios detectados y video por tramos', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'st-'));
  fs.writeFileSync(path.join(d, 'README.md'), '# x\n![a](demo.mp4)');
  fs.writeFileSync(path.join(d, 'index.html'), '<h1>a</h1>');
  fs.writeFileSync(path.join(d, 'demo.mp4'), '0123456789');
  fs.writeFileSync(path.join(d, '.env'), 'A=1');
  const s = crearServidor({ raiz: d, motor: null });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  const u = `http://127.0.0.1:${s.address().port}`;
  const j = async r => (await fetch(u + r)).json();
  await new Promise(ok => setTimeout(ok, 100));
  const info = await j('/api/sitio');
  assert.notEqual(info.origenSitio, u);
  assert.ok(info.medios.find(m => m.ruta === 'demo.mp4').enlazado);
  assert.ok(!info.medios.some(m => m.ruta === '.env'));
  const antes = (await j('/api/firma')).firma;
  fs.writeFileSync(path.join(d, 'index.html'), '<h1>cambio</h1>');
  assert.notEqual((await j('/api/firma')).firma, antes);
  const r = await fetch(info.origenSitio + '/demo.mp4', { headers: { Range: 'bytes=2-4' } });
  assert.equal(r.status, 206); assert.equal(await r.text(), '234');
  assert.throws(() => crearServidor({ raiz: d, web: 'https://example.com' }), /locales/);
  s.closeAllConnections(); s.close();
});
