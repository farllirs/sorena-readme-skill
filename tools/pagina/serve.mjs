#!/usr/bin/env node
// SORENA — vista previa de páginas. Solo lectura, solo 127.0.0.1. /__marco muestra móvil, tableta y escritorio.
// Uso: node serve.mjs <carpeta> [--puerto 4180]
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { isSecret } from '../extractor/extract.mjs';

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.flac': 'audio/flac' };
const MARCO = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Vista previa</title>
<style>body{margin:0;padding:1rem;background:#888;font-family:system-ui}iframe{display:block;border:0;background:#fff;margin:0 0 1.5rem;height:700px;max-width:100%}</style>
<h2>Móvil 390</h2><iframe src="/" width="390"></iframe><h2>Tableta 820</h2><iframe src="/" width="820"></iframe><h2>Escritorio 1280</h2><iframe src="/" width="1280"></iframe>`;

export function crearServidor(carpeta) {
  const raiz = fs.realpathSync(path.resolve(carpeta));
  return http.createServer((req, res) => {
    const fin = (n, cuerpo, tipo = 'text/plain; charset=utf-8') => { res.writeHead(n, { 'Content-Type': tipo, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(cuerpo); };
    if (req.method !== 'GET' && req.method !== 'HEAD') return fin(405, 'Solo lectura.');
    let ruta; try { ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return fin(400, 'Ruta inválida.'); }
    if (ruta === '/__marco') return fin(200, MARCO, MIME['.html']);
    if (ruta.endsWith('/')) ruta += 'index.html';
    try {
      const real = fs.realpathSync(path.join(raiz, ruta));
      const partes = path.relative(raiz, real).split(path.sep);
      if (!real.startsWith(raiz + path.sep) || partes.includes('.git') || isSecret(path.basename(real))) return fin(403, 'No permitido.');
      const datos = fs.readFileSync(real), tipo = MIME[path.extname(real).toLowerCase()] || 'application/octet-stream';
      const tramo = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      if (tramo && +tramo[1] < datos.length) {
        const ini = +tramo[1], fin_ = Math.min(tramo[2] ? +tramo[2] : datos.length - 1, datos.length - 1);
        res.writeHead(206, { 'Content-Type': tipo, 'Content-Range': `bytes ${ini}-${fin_}/${datos.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': fin_ - ini + 1, 'Cache-Control': 'no-store' });
        return res.end(datos.subarray(ini, fin_ + 1));
      }
      return fin(200, datos, tipo);
    } catch { return fin(404, 'No encontrado.'); }
  });
}
function cli(argv) {
  let carpeta, puerto = 4180;
  for (let i = 0; i < argv.length; i++) { if (argv[i] === '--puerto') puerto = +argv[++i]; else carpeta = argv[i]; }
  try {
    const s = crearServidor(carpeta || '.');
    s.on('error', e => { console.error('Error:', e.message); process.exitCode = 1; });
    s.listen(puerto, '127.0.0.1', () => console.log(`Página: http://127.0.0.1:${s.address().port}  ·  Tamaños: /__marco`));
    return 0;
  } catch (e) { console.error('Error:', e.message); return 1; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = cli(process.argv.slice(2));
