#!/usr/bin/env node
// SORENA — verificador de procedencia de imágenes. Solo lectura. Sin dependencias.
// Comprueba que toda imagen del proyecto está registrada en identity/procedencia.json, que no cambió desde el registro
// y si lleva credenciales de contenido C2PA. No genera, edita ni elimina metadatos de ningún archivo.
// Uso: node verificar.mjs [--raiz .] [--registro identity/procedencia.json] [--json]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

const IMG = new Set(['.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif']);
const SKIP = new Set(['node_modules', '.git', 'sorena-output']);
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const posix = p => p.split(path.sep).join('/');

function listar(raiz, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(path.join(raiz, rel), { withFileTypes: true })) {
    if (e.isSymbolicLink() || SKIP.has(e.name)) continue;
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) {
      const hijo = rel ? `${rel}/${e.name}` : e.name;
      // Las carpetas con manifiesto propio de activos generados las verifica tools/activos/verificar.mjs.
      if (fs.existsSync(path.join(raiz, hijo, 'activos.json'))) continue;
      out.push(...listar(raiz, hijo));
    }
    else if (e.isFile() && IMG.has(path.extname(e.name).toLowerCase())) out.push(r);
  }
  return out.sort();
}

export function verificar(raiz, regPath) {
  const reg = JSON.parse(fs.readFileSync(path.resolve(raiz, regPath), 'utf8'));
  const porRuta = new Map(reg.archivos.map(a => [a.ruta, a]));
  const reales = listar(raiz), vistos = new Set(reales);
  const r = { total: reales.length, noListadas: [], hashDistinto: [], faltantes: [], copiasDistintas: [], conC2pa: [], originalesConC2pa: [], porEstado: {} };
  for (const ruta of reales) {
    const a = porRuta.get(ruta);
    const buf = fs.readFileSync(path.join(raiz, ruta));
    const tiene = (ruta.endsWith('.svg') ? buf.toString('utf8').replace(/xmlns:c2pa="[^"]*"/g, '') : buf).includes('c2pa'); // declarar el espacio de nombres no es una credencial
    if (tiene) r.conC2pa.push(ruta);
    if (!a) { r.noListadas.push(ruta); continue; }
    r.porEstado[a.estado] = (r.porEstado[a.estado] || 0) + 1;
    if (sha(buf) !== a.sha256) r.hashDistinto.push(ruta);
    if (tiene && a.estado === 'original') r.originalesConC2pa.push(ruta);
    if (a.copiaDe) { const o = porRuta.get(a.copiaDe); if (!o || !vistos.has(a.copiaDe) || sha(buf) !== o.sha256) r.copiasDistintas.push(ruta); }
  }
  for (const a of reg.archivos) if (!vistos.has(a.ruta)) r.faltantes.push(a.ruta);
  r.ok = !(r.noListadas.length || r.hashDistinto.length || r.faltantes.length || r.copiasDistintas.length || r.originalesConC2pa.length);
  return r;
}

function cli(argv) {
  let raiz = '.', reg = 'identity/procedencia.json', json = false;
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--raiz') raiz = argv[++i]; else if (a === '--registro') reg = argv[++i]; else if (a === '--json') json = true; else { console.error(`Argumento desconocido: ${a}`); return 1; } }
  let r; try { r = verificar(raiz, reg); } catch (e) { console.error('Error:', e.message); return 1; }
  if (json) { console.log(JSON.stringify(r, null, 2)); return r.ok ? 0 : 1; }
  const est = Object.entries(r.porEstado).map(([k, v]) => `${v} ${k}`).join(' · ');
  console.log(`Imágenes: ${r.total} (${est || 'ninguna registrada'})`);
  console.log(`Con credenciales C2PA: ${r.conC2pa.length}`);
  const lista = (t, a) => a.length && console.log(`\n${t}:\n` + a.map(x => '  - ' + x).join('\n'));
  lista('SIN REGISTRAR (añádelas a identity/procedencia.json)', r.noListadas);
  lista('CAMBIARON desde el registro', r.hashDistinto);
  lista('REGISTRADAS PERO AUSENTES', r.faltantes);
  lista('COPIAS que ya no coinciden con su origen', r.copiasDistintas);
  lista('ORIGINALES con credenciales (alguien los volvió a guardar)', r.originalesConC2pa);
  console.log(r.ok ? '\nProcedencia en orden.' : '\nHay diferencias que revisar.');
  return r.ok ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = cli(process.argv.slice(2));
