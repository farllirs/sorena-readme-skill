import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { crear, EFECTOS } from '../../tools/pagina/crear.mjs';
import { auditarPagina } from '../../tools/pagina/auditar.mjs';
import { crearServidor } from '../../tools/pagina/serve.mjs';
import { planificar, catalogo } from '../../tools/pagina/plan.mjs';
import { extract } from '../../tools/extractor/extract.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pg-'));

test('crea la página, declara imágenes pendientes y no sobrescribe', () => {
  const d = tmp(), r = crear(d, { efectos: EFECTOS, titulo: '<x>' });
  assert.equal(r.pendientes.length, 6);
  assert.match(fs.readFileSync(path.join(d, 'index.html'), 'utf8'), /&lt;x&gt;/);
  assert.throws(() => crear(d), /sobrescribe/);
  assert.equal(auditarPagina(d).ok, false, 'faltan las imágenes');
  for (const f of ['foto.jpg', 'depth.png', 'antes.jpg', 'despues.jpg', 'video.mp4', 'captura.jpg']) fs.writeFileSync(path.join(d, 'img', f), 'x');
  assert.deepEqual(auditarPagina(d).hallazgos, []);
});
test('presentación y errores de opciones', () => {
  const d = tmp(); crear(d, { modo: 'presentacion' });
  assert.match(fs.readFileSync(path.join(d, 'estilos.css'), 'utf8'), /scroll-snap/);
  assert.throws(() => crear(tmp(), { tema: 'z' }), /Tema/);
  assert.throws(() => crear(tmp(), { efectos: ['z'] }), /Efecto/);
});
test('el extractor entiende una página', () => {
  const d = tmp(); crear(d, { efectos: ['hero-profundidad'] });
  const { brief } = extract(d);
  assert.equal(brief.tipoDeProyecto.dominante.valor, 'sitio o página web');
  assert.ok(brief.web.efectos.some(e => e.efecto === 'webgl'));
  assert.ok(brief.web.paginas[0].secciones.length >= 3);
});
test('el servidor no entrega secretos ni sale de la carpeta', async () => {
  const d = tmp(); crear(d); fs.writeFileSync(path.join(d, '.env'), 'A=1');
  const s = crearServidor(d); await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  const u = `http://127.0.0.1:${s.address().port}`;
  assert.equal((await fetch(u + '/')).status, 200);
  assert.equal((await fetch(u + '/.env')).status, 403);
  assert.notEqual((await fetch(u + '/..%2f..%2fetc%2fpasswd')).status, 200);
  s.close();
});

test('firma opcional y efectos nuevos', () => {
  const a = tmp(), b = tmp();
  assert.equal(crear(a, { efectos: ['comparador', 'video-scroll', 'progreso'] }).pendientes.length, 3);
  assert.match(fs.readFileSync(path.join(a, 'index.html'), 'utf8'), /name="generator"/);
  crear(b, { firma: false });
  assert.doesNotMatch(fs.readFileSync(path.join(b, 'index.html'), 'utf8'), /generator/);
});

test('catálogo, plan por tecnología y bases React/Next', () => {
  assert.ok(catalogo().includes('Gooey blob') && !catalogo().includes('Popover anclado'));
  assert.equal(planificar('readme', ['Scramble'])[0].estado, 'adaptar');
  assert.match(planificar('next', ['Transiciones entre páginas'])[0].nota, /startViewTransition/);
  assert.throws(() => planificar('vue'), /desconocida/);
  for (const t of ['react', 'next']) { const d = tmp(); crear(d, { tecnologia: t, efectos: ['draggable-cards'] });
    assert.ok(fs.existsSync(path.join(d, 'public/draggable-cards.js'))); assert.throws(() => crear(d), /sobrescribe/); }
});
