#!/usr/bin/env node
// SORENA — dice cómo encaja cada función del catálogo en la tecnología elegida. Es orientación, no una prueba.
// Uso: node plan.mjs --tec html|react|next|readme [--funciones "A,B"]
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const leer = r => fs.readFileSync(new URL(r, import.meta.url), 'utf8');
export function catalogo() {
  const texto = leer('../../references/catalogo-funciones.md').split('# Pendientes de decisión')[0];
  return [...texto.matchAll(/\*\*Función:\*\*\s*(.+)/g)].map(m => m[1].trim().replace(/`/g, ''));
}
export function planificar(tec, pedidas) {
  if (!['html', 'react', 'next', 'readme'].includes(tec)) throw new Error(`Tecnología desconocida: ${tec}`);
  const todas = catalogo(), reglas = Object.values(JSON.parse(leer('compatibilidad.json')));
  return (pedidas || todas).map(p => {
    const funcion = todas.find(f => f.toLowerCase() === p.toLowerCase());
    if (!funcion) return { funcion: p, estado: 'no está en el catálogo activo' };
    if (tec === 'readme') return { funcion, estado: 'adaptar', nota: 'GitHub no ejecuta JavaScript ni estilos propios: usar imagen o SVG estático.' };
    const notas = reglas.filter(r => new RegExp(r.coincide, 'i').test(funcion)).flatMap(r => [r.todas, r[tec]]).filter(Boolean);
    return { funcion, estado: notas.length ? 'con condiciones' : 'sin condiciones conocidas', ...(notas.length ? { nota: notas.join('; ') } : {}) };
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const a = process.argv.slice(2), v = n => a.includes(n) ? a[a.indexOf(n) + 1] : undefined;
    console.log(JSON.stringify(planificar(v('--tec'), v('--funciones')?.split(',').map(s => s.trim())), null, 2));
  } catch (e) { console.error('Error:', e.message); process.exitCode = 1; }
}
