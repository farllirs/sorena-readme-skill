#!/usr/bin/env node
// SORENA — auditor estático de páginas. Revisa lo comprobable leyendo archivos; no sustituye probar en un teléfono.
// Uso: node auditar.mjs <carpeta|index.html>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function auditarPagina(entrada) {
  const archivo = fs.statSync(entrada).isDirectory() ? path.join(entrada, 'index.html') : entrada;
  const dir = path.dirname(archivo), html = fs.readFileSync(archivo, 'utf8'), hallazgos = [];
  const fallo = (nivel, texto) => hallazgos.push({ nivel, texto });
  const locales = [...html.matchAll(/(?:src|href|data-profundidad)=["']([^"'#]+)["']/g)].map(m => m[1]).filter(u => !/^(?:[a-z]+:|\/\/)/i.test(u));
  let codigo = html;
  for (const u of locales) {
    const f = path.join(dir, u.split('?')[0]);
    if (!fs.existsSync(f)) { fallo('error', `Falta el archivo ${u}`); continue; }
    if (/\.(css|m?js)$/i.test(f)) codigo += '\n' + fs.readFileSync(f, 'utf8');
    if (/\.(png|jpe?g|webp|avif|gif)$/i.test(f) && fs.statSync(f).size > 500 * 1024) fallo('aviso', `Imagen pesada (más de 500 KB): ${u}`);
  }
  if (!/<html[^>]+lang=/i.test(html)) fallo('error', 'Falta lang en <html>');
  if (!/<meta[^>]+name=["']viewport/i.test(html)) fallo('error', 'Falta la etiqueta viewport');
  if (!/<title>\s*\S/i.test(html)) fallo('error', 'Falta el título');
  if (!/name=["']description["']/i.test(html)) fallo('aviso', 'Falta la descripción');
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) if (!/\balt=/i.test(m[0])) fallo('error', 'Imagen sin alt');
  if (/requestAnimationFrame|@keyframes|transition\s*:/.test(codigo) && !/prefers-reduced-motion/.test(codigo)) fallo('error', 'Hay movimiento y no se atiende prefers-reduced-motion');
  if (/deviceorientation/.test(codigo) && !/requestPermission/.test(codigo)) fallo('error', 'Inclinación sin pedir permiso: no funcionará en iPhone');
  if (/getContext\(\s*['"]webgl/.test(codigo) && !/<img\b/i.test(html)) fallo('aviso', 'WebGL sin imagen de respaldo');
  for (const m of html.matchAll(/<script[^>]+src=["'](https?:[^"']+)/gi)) if (!/\d+\.\d+\.\d+/.test(m[1])) fallo('aviso', `Script externo sin versión fija: ${m[1]}`);
  return { archivo, ok: !hallazgos.some(h => h.nivel === 'error'), hallazgos };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { const r = auditarPagina(process.argv[2] || '.'); console.log(JSON.stringify(r, null, 2)); process.exitCode = r.ok ? 0 : 1; }
  catch (e) { console.error('Error:', e.message); process.exitCode = 1; }
}
