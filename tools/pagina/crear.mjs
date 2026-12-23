#!/usr/bin/env node
// SORENA — crea una página o presentación base en una carpeta nueva. Las imágenes las pone la persona.
// Uso: node crear.mjs <carpeta> [--titulo T] [--modo pagina|presentacion] [--tema neutro|editorial|tecnico|contraste|pastel|noche]
//      [--tokens propios.json] [--efectos hero-profundidad,revelado,inclinacion,transiciones] [--secciones "A,B,C"]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { BLOQUES } from './bloques.mjs';
import { marco } from './marcos.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const TEMAS = JSON.parse(fs.readFileSync(path.join(AQUI, 'temas.json'), 'utf8'));
export const EFECTOS = ['hero-profundidad', 'revelado', 'inclinacion', 'transiciones', 'comparador', 'video-scroll', 'progreso', ...Object.keys(BLOQUES)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function crear(destino, { titulo = 'Mi producto', modo = 'pagina', tema = 'neutro', tokens, efectos = [], tecnologia = 'html', firma = true, autor, secciones = ['Qué es', 'Cómo funciona', 'Empezar'] } = {}) {
  if (!['pagina', 'presentacion'].includes(modo)) throw new Error(`Modo desconocido: ${modo}`);
  const t = tokens || TEMAS[tema]; if (!t) throw new Error(`Tema desconocido: ${tema}`);
  for (const e of efectos) if (!EFECTOS.includes(e)) throw new Error(`Efecto desconocido: ${e}`);
  if (!['html', 'react', 'next'].includes(tecnologia)) throw new Error(`Tecnología desconocida: ${tecnologia}`);
  if (['index.html', 'package.json'].some(f => fs.existsSync(path.join(destino, f)))) throw new Error('La carpeta ya tiene un proyecto: no se sobrescribe.');
  const vars = ([fondo, texto, acento]) => `--fondo:${fondo};--texto:${texto};--acento:${acento}`;
  const hero = efectos.includes('hero-profundidad');
  const css = `:root{${vars(t.claro)};--fuente:${t.fuente}}
@media(prefers-color-scheme:dark){:root{${vars(t.oscuro)};color-scheme:dark}}
*{box-sizing:border-box}
body{margin:0;background:var(--fondo);color:var(--texto);font:1.0625rem/1.6 var(--fuente)}
section,header{padding:4rem max(1.25rem,calc(50% - 34rem))}
h1{font-size:clamp(2.2rem,8vw,4.5rem);line-height:1.05;margin:0 0 1.5rem}
img{max-width:100%;height:auto}
a,button{color:var(--acento)}
.hero{position:relative;max-width:40rem}
.hero img{display:block;width:100%}
.hero canvas{position:absolute;inset:0;width:100%;height:100%}
.permiso{position:absolute;bottom:1rem;left:1rem;z-index:1;padding:.6rem 1rem;font:inherit}
[data-revelar]{transition:opacity .6s,translate .6s}
.oculto{opacity:0;translate:0 24px}
[data-inclinar]{transition:transform .15s}
${modo === 'presentacion' ? 'html{scroll-snap-type:y mandatory}\nsection,header{min-height:100svh;scroll-snap-align:start;display:flex;flex-direction:column;justify-content:center}\n' : ''}${efectos.includes('transiciones') ? '@view-transition{navigation:auto}\n' : ''}video{width:100%;height:auto}
.comparar.activo{display:grid}
.comparar.activo img{grid-area:1/1;width:100%}
.comparar.activo img+img{clip-path:inset(0 0 0 var(--corte,50%))}
.comparar input{width:100%}
${efectos.includes('progreso') ? '@supports(animation-timeline:scroll()){body::before{content:"";position:fixed;inset:0 0 auto;height:3px;background:var(--acento);transform-origin:left;animation:progreso linear;animation-timeline:scroll()}@keyframes progreso{from{scale:0 1}}}\n' : ''}@media(prefers-reduced-motion:reduce){body::before{display:none}*{transition:none!important;scroll-behavior:auto!important}@view-transition{navigation:none}}
`;
  const extra = (efectos.includes('revelado') ? ' data-revelar' : '') + (efectos.includes('inclinacion') ? ' data-inclinar' : '');
  const scripts = efectos.filter(e => fs.existsSync(path.join(AQUI, 'efectos', e + '.js')));
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(titulo)}">${autor ? `\n<meta name="author" content="${esc(autor)}">` : ''}${firma ? '\n<meta name="generator" content="SORENA Skill 2.0 (farllirs)">' : ''}
<link rel="stylesheet" href="estilos.css">
</head>
<body>
<header>
<h1>${esc(titulo)}</h1>
${hero ? '<div class="hero" data-hero data-profundidad="img/depth.png"><img src="img/foto.jpg" alt="' + esc(titulo) + '"></div>' : ''}
</header>
<main>
${secciones.map(s => `<section${extra}>\n<h2>${esc(s)}</h2>\n<p>Escribe aquí.</p>\n</section>`).join('\n')}
${efectos.includes('comparador') ? '<section>\n<h2>Antes y después</h2>\n<div class="comparar" data-comparar><img src="img/antes.jpg" alt="Antes"><img src="img/despues.jpg" alt="Después"></div>\n</section>\n' : ''}${efectos.includes('video-scroll') ? '<section data-video-scroll>\n<h2>En movimiento</h2>\n<video src="img/video.mp4" muted playsinline preload="auto" controls></video>\n</section>\n' : ''}${efectos.filter(e => BLOQUES[e]?.html).map(e => `<section>\n<h2>${BLOQUES[e].titulo}</h2>\n${BLOQUES[e].html}\n</section>\n`).join('')}</main>
${scripts.map(e => `<script src="${e}.js"></script>`).join('\n')}
</body>
</html>
`;
  const estilos = css + efectos.map(e => BLOQUES[e]?.css || '').filter(Boolean).join('\n') + '\n';
  const publica = tecnologia === 'html' ? destino : path.join(destino, 'public');
  fs.mkdirSync(path.join(publica, 'img'), { recursive: true });
  const archivos = tecnologia === 'html' ? { 'index.html': html, 'estilos.css': estilos }
    : marco(tecnologia, { titulo: esc(titulo), cuerpo: html.slice(html.indexOf('<body>') + 6, html.indexOf('<script') > 0 ? html.indexOf('<script') : html.indexOf('</body>')), css: estilos, scripts });
  for (const [nombre, contenido] of Object.entries(archivos)) {
    fs.mkdirSync(path.dirname(path.join(destino, nombre)), { recursive: true });
    fs.writeFileSync(path.join(destino, nombre), contenido);
  }
  for (const e of scripts) fs.copyFileSync(path.join(AQUI, 'efectos', e + '.js'), path.join(publica, e + '.js'));
  const pendientes = [
    ...(hero ? ['img/foto.jpg', 'img/depth.png (mismo encuadre; blanco cerca, negro lejos)'] : []),
    ...(efectos.includes('comparador') ? ['img/antes.jpg', 'img/despues.jpg (mismo tamaño que antes)'] : []),
    ...(efectos.includes('video-scroll') ? ['img/video.mp4 (corto y ligero)'] : []),
    ...(efectos.includes('skeleton') ? ['img/captura.jpg'] : []),
  ];
  return { destino, tecnologia, pendientes: tecnologia === 'html' ? pendientes : pendientes.map(p => 'public/' + p) };
}

function cli(argv) {
  const o = {}; let destino;
  try {
    for (let i = 0; i < argv.length; i++) {
      const a = argv[i];
      if (['--titulo', '--modo', '--tema', '--autor', '--tecnologia'].includes(a)) o[a.slice(2)] = argv[++i];
      else if (a === '--efectos' || a === '--secciones') o[a.slice(2)] = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
      else if (a === '--sin-firma') o.firma = false;
      else if (a === '--tokens') o.tokens = JSON.parse(fs.readFileSync(argv[++i], 'utf8'));
      else if (a.startsWith('--') || destino) throw new Error(`Argumento desconocido: ${a}`);
      else destino = a;
    }
    if (!destino) throw new Error('Indica la carpeta de destino.');
    console.log(JSON.stringify(crear(destino, o), null, 2)); return 0;
  } catch (e) { console.error('Error:', e.message); return 1; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = cli(process.argv.slice(2));
