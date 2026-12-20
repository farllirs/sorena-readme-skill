import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const raw = fs.readFileSync('SKILL.md', 'utf8');
const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
const bruto = k => { const r = m[1].match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return r ? r[1].trim() : null; };
const campo = k => { const v = bruto(k); return v && /^"[\s\S]*"$/.test(v) ? v.slice(1, -1) : v; };

test('frontmatter válido según la especificación Agent Skills', () => {
  assert.ok(m, 'SKILL.md debe empezar con frontmatter');
  const name = campo('name'), desc = campo('description');
  assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/); assert.ok(name.length <= 64);
  assert.equal(name, 'sorena-readme-skill');
  assert.ok(desc.length > 0 && desc.length <= 1024, `descripción de ${desc.length} caracteres`);
});

test('la descripción va entre comillas si contiene ": " (YAML válido)', () => {
  const v = bruto('description');
  if (/: | #/.test(v.replace(/^"|"$/g, ''))) assert.ok(/^"[\s\S]*"$/.test(v), 'sin comillas, un ": " rompe el YAML');
  assert.ok(!/["\\]/.test(campo('description')), 'sin comillas ni barras dentro de la descripción');
});

test('la descripción contiene las palabras con las que se pide', () => {
  const d = campo('description').toLowerCase();
  for (const t of ['readme', 'repositorio', 'perfil', '.md', 'banner', 'crear', 'crea el md', 'aunque no nombren']) assert.ok(d.includes(t), `falta «${t}»`);
});

test('el cuerpo es breve (menos de 500 líneas)', () => { assert.ok(m[2].split('\n').length < 500); });

test('toda ruta mencionada en SKILL.md existe', () => {
  const faltan = [];
  for (const x of m[2].matchAll(/`((?:references|tools|identity|docs)\/[^`\s]+|RECURSOS-PENDIENTES\.md)`/g)) {
    const p = x[1].replace(/[.,;:]$/, ''); if (/[<*]/.test(p)) continue;
    if (!fs.existsSync(p)) faltan.push(p);
  }
  assert.deepEqual(faltan, []);
});

test('casos de activación bien formados', () => {
  const c = JSON.parse(fs.readFileSync('tests/skill/casos-activacion.json', 'utf8'));
  assert.ok(c.debe_activar.length >= 5 && c.no_debe_activar.length >= 5);
  assert.ok(new Set([...c.debe_activar, ...c.no_debe_activar]).size === c.debe_activar.length + c.no_debe_activar.length, 'sin repetidos');
});

test('la política de imágenes y de metadatos está escrita', () => {
  assert.match(m[2], /No generes, edites, recolorees/);
  assert.match(m[2], /no elimines, reescribas ni añadas credenciales/i);
});
