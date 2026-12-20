#!/usr/bin/env node
// SORENA — verificador del manifiesto de activos generados. Solo lectura.
// Comprueba que cada archivo listado en activos.json existe y conserva su hash,
// y que no hay imágenes sin registrar en la carpeta.
// Uso: node tools/activos/verificar.mjs <carpeta-activos> [--json]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

const IMG = new Set(['.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.apng']);
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

export function verificarActivos(carpeta) {
  const dir = path.resolve(carpeta);
  const manPath = path.join(dir, 'activos.json');
  if (!fs.existsSync(manPath)) throw new Error(`No existe ${manPath}`);
  const manifiesto = JSON.parse(fs.readFileSync(manPath, 'utf8'));
  if (!Array.isArray(manifiesto.archivos)) throw new Error('activos.json no tiene la lista «archivos».');
  const r = { total: manifiesto.archivos.length, hashDistinto: [], faltantes: [], noListados: [] };
  const listados = new Set(manifiesto.archivos.map(a => a.ruta));
  for (const a of manifiesto.archivos) {
    const abs = path.join(dir, a.ruta);
    if (!fs.existsSync(abs)) { r.faltantes.push(a.ruta); continue; }
    if (sha256(fs.readFileSync(abs)) !== a.sha256) r.hashDistinto.push(a.ruta);
  }
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isFile()) continue;
    const ext = path.extname(e.name).toLowerCase();
    if (IMG.has(ext) && !listados.has(e.name)) r.noListados.push(e.name);
  }
  r.noListados.sort(); r.faltantes.sort(); r.hashDistinto.sort();
  r.ok = !(r.hashDistinto.length || r.faltantes.length || r.noListados.length);
  return r;
}

function cli(argv) {
  const json = argv.includes('--json');
  const ayuda = argv.includes('-h') || argv.includes('--help');
  const carpeta = argv.find(a => !a.startsWith('--'));
  if (ayuda || !carpeta) {
    console.log('Uso: node verificar.mjs <carpeta-activos> [--json]');
    return ayuda ? 0 : 1;
  }
  let r;
  try { r = verificarActivos(carpeta); } catch (e) { console.error('Error:', e.message); return 1; }
  if (json) { console.log(JSON.stringify(r, null, 2)); return r.ok ? 0 : 1; }
  console.log(`Activos registrados: ${r.total}`);
  const lista = (t, a) => a.length && console.log(`\n${t}:\n` + a.map(x => '  - ' + x).join('\n'));
  lista('CAMBIARON desde el manifiesto', r.hashDistinto);
  lista('REGISTRADOS PERO AUSENTES', r.faltantes);
  lista('IMÁGENES SIN REGISTRAR', r.noListados);
  console.log(r.ok ? '\nActivos en orden.' : '\nHay diferencias que revisar.');
  return r.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = cli(process.argv.slice(2));
