// SORENA — datos para la vista «Web y multimedia»: qué páginas y medios hay y si algo cambió.
import fs from 'node:fs';
import path from 'node:path';
import { isSecret } from '../extractor/extract.mjs';

const TIPOS = { pagina: /\.html?$/i, imagen: /\.(png|jpe?g|gif|webp|avif|svg)$/i, video: /\.(mp4|webm|mov|m4v)$/i, audio: /\.(mp3|wav|ogg|m4a|flac)$/i };
const FUENTE = /\.(html?|css|m?js|jsx|tsx|vue|svelte|md|json)$/i;
const FUERA = new Set(['node_modules', '.git', '.next', 'sorena-output']);

export function recorrer(raiz, maximo = 2000) {
  const out = [];
  const ir = dir => {
    let entradas; try { entradas = fs.readdirSync(path.join(raiz, dir), { withFileTypes: true }); } catch { return; }
    for (const e of entradas.sort((a, b) => a.name.localeCompare(b.name))) {
      if (out.length >= maximo) return;
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (e.isDirectory()) { if (!FUERA.has(e.name)) ir(rel); }
      else if (e.isFile() && !isSecret(e.name)) { try { const s = fs.statSync(path.join(raiz, rel)); out.push({ ruta: rel, tamano: s.size, mtime: s.mtimeMs }); } catch { /* desapareció */ } }
    }
  };
  ir('');
  return out;
}

export function sitio(raiz, readme) {
  const archivos = recorrer(raiz);
  let texto = ''; try { texto = fs.readFileSync(path.join(raiz, readme), 'utf8'); } catch { /* sin README */ }
  const medios = [];
  for (const a of archivos) {
    const tipo = Object.keys(TIPOS).find(t => TIPOS[t].test(a.ruta));
    if (tipo) medios.push({ ruta: a.ruta, tipo, tamano: a.tamano, enlazado: texto.includes(a.ruta) });
  }
  medios.sort((a, b) => b.enlazado - a.enlazado || a.ruta.localeCompare(b.ruta));
  return { medios: medios.slice(0, 200) };
}

// Cambia cuando se edita, crea o borra un archivo relevante.
export function firma(raiz) {
  let h = 0;
  for (const a of recorrer(raiz)) if (FUENTE.test(a.ruta) || Object.values(TIPOS).some(r => r.test(a.ruta)))
    for (const c of `${a.ruta}:${a.mtime}:${a.tamano}`) h = (h * 31 + c.charCodeAt(0)) | 0;
  return String(h);
}
