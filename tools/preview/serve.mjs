#!/usr/bin/env node
// SORENA — vista previa local estilo GitHub. Solo lectura, solo 127.0.0.1, sin dependencias.
// Uso: node serve.mjs <ruta-del-proyecto> [--readme README.md] [--vista repo|perfil]
//      [--tema claro|oscuro] [--puerto 4173] [--usuario nombre]
//      [--motor auto|ruta|paquete|ninguno]
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { extract, enlacesDeProyecto } from '../extractor/extract.mjs';
import { renderMarkdown, VERSION } from './render.mjs';
import { auditarTexto } from '../auditor/auditar.mjs';
import { buscarEnProyecto } from './buscar.mjs';
import { sugerenciasDeMotor } from './sugerencias.mjs';
import { detectarMotor } from '../activos/motor.mjs';
import { sitio, firma } from './sitio.mjs';
import { crearServidor as crearServidorSitio } from '../pagina/serve.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const UI = path.join(DIR, 'ui');

const SECRETO = [/^\.env(\..+)?$/i, /\.(pem|key|p12|pfx|jks|keystore|crt|cer|der|csr|gpg|asc)$/i, /^id_(rsa|ed25519|ecdsa)/i,
  /^credentials/i, /^\.(npmrc|pypirc|netrc|htpasswd)$/i, /service-account.*\.json$/i, /^kubeconfig$/i, /\.(tfstate|tfvars)$/i];
const esSecreto = n => !/^\.env\.(example|sample|template)$/i.test(n) && SECRETO.some(r => r.test(n));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
};
const mime = f => MIME[path.extname(f).toLowerCase()] || 'application/octet-stream';
const UI_ARCHIVOS = new Set(['estilos.css', 'app.js', 'sitio.js']);
const CSP_HTML = [
  "default-src 'none'", "img-src 'self' data: https: http:", "style-src 'self'", "script-src 'self'",
  "connect-src 'self'", "font-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');

function responder(res, estado, cuerpo, tipo = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(estado, { 'Content-Type': tipo, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(res.req && res.req.method === 'HEAD' ? undefined : cuerpo);
}
const json = (res, estado, dato, extra = {}) => responder(res, estado, JSON.stringify(dato), 'application/json; charset=utf-8', extra);

// Devuelve la ruta real dentro de la raíz o null si sale, es secreta o es un enlace simbólico que escapa.
function rutaSegura(raiz, rel) {
  if (!rel) return null;
  if (rel.includes('\\') || rel.includes('\0')) return null;
  if (rel.startsWith('/')) return null;
  if (rel.split('/').some(s => s === '..')) return null;
  if (/(^|\/)\.git(\/|$)/.test(rel)) return null;
  if (esSecreto(path.posix.basename(rel))) return null;
  const abs = path.resolve(raiz, rel);
  const rraiz = path.resolve(raiz);
  if (abs !== rraiz && !abs.startsWith(rraiz + path.sep)) return null;
  try {
    const real = fs.realpathSync(abs);
    const realRaiz = fs.realpathSync(rraiz);
    if (real !== realRaiz && !real.startsWith(realRaiz + path.sep)) return null;
    return real;
  } catch { return null; }
}

export function crearServidor({ raiz, readme = 'README.md', usuario, vista = 'repo', tema = 'claro', motor: motorForzado, motorOrigen, web } = {}) {
  const root = path.resolve(raiz || '.');
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error(`No es una carpeta: ${raiz}`);
  if (!['repo', 'perfil'].includes(vista)) throw new Error(`Vista inválida: ${vista} (usa repo o perfil).`);
  if (!['claro', 'oscuro'].includes(tema)) throw new Error(`Tema inválido: ${tema} (usa claro u oscuro).`);
  const { brief, structure } = extract(root);
  const nombre = brief.identidad.nombre?.valor || brief.proyecto;
  const autor = usuario || brief.identidad.autoria?.valor || 'usuario';
  const readmeRel = path.posix.normalize(String(readme).replace(/\\/g, '/')).replace(/^\.\//, '');
  const baseDir = path.posix.dirname(readmeRel) === '.' ? '' : path.posix.dirname(readmeRel);
  const problemas = brief.documentacion.analisisReadme?.problemas || [];
  const marca = brief.recursosVisuales?.marca || {};
  const proyectoVersion = brief.identidad.version?.valor || null;
  const enlaces = enlacesDeProyecto(brief);
  let promesaMotor = null;
  if (web && !/^http:\/\/(127\.0\.0\.1|localhost):\d+(\/.*)?$/.test(web)) throw new Error('--web solo admite direcciones locales, por ejemplo http://127.0.0.1:5173');
  // El código del proyecto se sirve en otro puerto: así no puede leer la API de la vista previa.
  let origenSitio = null;
  const servidorSitio = crearServidorSitio(root);
  const marcaDatos = {
    icono: marca.icono?.ruta || null,
    logo: marca.logo?.ruta || null,
    banner: marca.banner?.ruta || null,
    candidatos: (marca.candidatos || []).map(c => c.ruta),
  };

  function leerReadme() {
    const abs = rutaSegura(root, readmeRel);
    if (!abs) return null;
    try { return fs.readFileSync(abs, 'utf8'); } catch { return null; }
  }

  function auditar() {
    const md = leerReadme();
    if (md === null) return null;
    try { return auditarTexto(md, { raiz: root, readme: readmeRel, brief, proyecto: nombre }); } catch { return null; }
  }

  function motor() {
    if (motorForzado !== undefined) return Promise.resolve(sugerenciasDeMotor(motorForzado || null));
    if (!promesaMotor) {
      promesaMotor = detectarMotor({ raiz: root, preferido: motorOrigen })
        .then(({ motor: m, intentos }) => sugerenciasDeMotor(m, { intentos: intentos.length }))
        .catch(() => sugerenciasDeMotor(null));
    }
    return promesaMotor;
  }

  const servidor = http.createServer(async (req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return responder(res, 405, 'Solo lectura.', undefined, { Allow: 'GET, HEAD' });
      }
      let url;
      try { url = new URL(req.url, 'http://127.0.0.1'); } catch { return responder(res, 400, 'Solicitud inválida.'); }
      let ruta;
      try { ruta = decodeURIComponent(url.pathname); } catch { return responder(res, 400, 'Ruta inválida.'); }

      if (ruta === '/' || ruta === '/index.html') {
        const html = fs.readFileSync(path.join(UI, 'index.html'), 'utf8');
        const local = `${origenSitio || ''} http://127.0.0.1:* http://localhost:*`;
        const csp = `${CSP_HTML.replace("img-src 'self'", `img-src 'self' ${origenSitio || ''}`)}; media-src ${local}; frame-src ${local}`;
        return responder(res, 200, html, MIME['.html'], { 'Content-Security-Policy': csp });
      }

      if (ruta.startsWith('/ui/')) {
        const rel = ruta.slice(4);
        if (!UI_ARCHIVOS.has(rel)) return responder(res, 404, 'No encontrado.');
        const abs = path.join(UI, rel);
        if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return responder(res, 404, 'No encontrado.');
        return responder(res, 200, fs.readFileSync(abs), mime(abs));
      }

      if (ruta === '/api/datos') {
        return json(res, 200, {
          version: VERSION,
          proyecto: brief.proyecto,
          nombre,
          usuario: autor,
          proyectoVersion,
          marca: marcaDatos,
          vistaInicial: vista,
          temaInicial: tema,
          readme: readmeRel,
          readmeCrudo: leerReadme() ?? '',
          estructura: structure.raiz,
          problemas,
          auditoria: auditar(),
          enlaces,
          preguntas: brief.preguntas || [],
          omitidos: brief.omitidos || {},
          vistas: ['repo', 'perfil'],
        });
      }

      if (ruta === '/api/sitio') return json(res, 200, { ...sitio(root, readmeRel), origenSitio, web: web || null });
      if (ruta === '/api/firma') return json(res, 200, { firma: firma(root) });

      if (ruta === '/api/enlaces') {
        return json(res, 200, enlaces);
      }

      if (ruta === '/api/motor') {
        const datos = await motor();
        return json(res, 200, datos);
      }

      if (ruta === '/api/buscar') {
        const q = (url.searchParams.get('q') || '').trim();
        if (!q || q.length > 120) return json(res, 400, { error: 'Indica una consulta de 1 a 120 caracteres.' });
        const md = leerReadme();
        if (md === null) return json(res, 404, { error: `No se pudo leer ${readmeRel}.` });
        try {
          const resultado = buscarEnProyecto({ consulta: q, texto: md, estructura: structure.raiz, auditoria: auditar() });
          return json(res, 200, resultado);
        } catch (e) {
          return json(res, 400, { error: e.message });
        }
      }

      if (ruta === '/api/auditoria') {
        const auditoria = auditar();
        if (!auditoria) return json(res, 404, { error: `No se pudo auditar ${readmeRel}.` });
        return json(res, 200, auditoria);
      }

      if (ruta === '/api/render') {
        const temaPedido = url.searchParams.get('tema') === 'oscuro' ? 'oscuro' : 'claro';
        const md = leerReadme();
        if (md === null) return json(res, 404, { error: `No se pudo leer ${readmeRel}.` });
        const r = renderMarkdown(md, { tema: temaPedido, baseDir });
        return json(res, 200, { ...r, tema: temaPedido, readme: readmeRel });
      }

      if (ruta === '/api/estado') {
        const abs = rutaSegura(root, readmeRel);
        if (!abs) return json(res, 404, { error: 'README no encontrado.' });
        const st = fs.statSync(abs);
        return json(res, 200, { mtimeMs: st.mtimeMs, size: st.size });
      }

      if (ruta.startsWith('/archivo/')) {
        const rel = ruta.slice('/archivo/'.length);
        const abs = rutaSegura(root, rel);
        if (!abs) return responder(res, 403, 'Archivo no permitido.');
        let st;
        try { st = fs.statSync(abs); } catch { return responder(res, 404, 'No encontrado.'); }
        if (!st.isFile()) return responder(res, 404, 'No encontrado.');
        return responder(res, 200, fs.readFileSync(abs), mime(abs));
      }

      return responder(res, 404, 'No encontrado.');
    } catch {
      if (!res.headersSent) json(res, 500, { error: 'Error interno de la vista previa.' });
      else res.end();
    }
  });

  servidor.on('listening', () => {
    servidorSitio.listen(0, '127.0.0.1', () => { origenSitio = `http://127.0.0.1:${servidorSitio.address().port}`; });
  });
  servidor.on('close', () => { servidorSitio.closeAllConnections(); servidorSitio.close(); });

  servidor.sorena = { raiz: root, readme: readmeRel, proyecto: brief.proyecto, vista, tema };
  return servidor;
}

// ---------- CLI ----------
function cli(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--readme') args.readme = argv[++i];
    else if (a === '--vista') args.vista = argv[++i];
    else if (a === '--tema') args.tema = argv[++i];
    else if (a === '--puerto') args.puerto = +argv[++i];
    else if (a === '--usuario') args.usuario = argv[++i];
    else if (a === '--motor') args.motor = argv[++i];
    else if (a === '--web') args.web = argv[++i];
    else if (a === '-h' || a === '--help') args.help = true;
    else args._.push(a);
  }
  if (args.help || !args._.length) {
    console.log('Uso: node serve.mjs <ruta-del-proyecto> [--readme README.md] [--vista repo|perfil] [--tema claro|oscuro] [--puerto 4173] [--usuario nombre] [--motor auto|ruta|paquete|ninguno] [--web http://127.0.0.1:5173]');
    return args.help ? 0 : 1;
  }
  const vista = args.vista || 'repo';
  const tema = args.tema || 'claro';
  if (!['repo', 'perfil'].includes(vista)) { console.error(`Error: vista inválida «${vista}» (usa repo o perfil).`); return 1; }
  if (!['claro', 'oscuro'].includes(tema)) { console.error(`Error: tema inválido «${tema}» (usa claro u oscuro).`); return 1; }
  const puerto = args.puerto ?? 4173;
  if (!Number.isInteger(puerto) || puerto < 0 || puerto > 65535) { console.error(`Error: puerto inválido «${args.puerto}».`); return 1; }
  let servidor;
  const motor = args.motor === 'ninguno' ? null : undefined;
  const motorOrigen = args.motor && !['auto', 'ninguno'].includes(args.motor) ? args.motor : undefined;
  try { servidor = crearServidor({ raiz: args._[0], readme: args.readme || 'README.md', usuario: args.usuario, vista, tema, motor, motorOrigen, web: args.web }); }
  catch (e) { console.error('Error:', e.message); return 1; }
  servidor.on('error', e => { console.error('Error del servidor:', e.message); process.exitCode = 1; });
  servidor.listen(puerto, '127.0.0.1', () => {
    const { port } = servidor.address();
    console.log(`Vista previa: http://127.0.0.1:${port}`);
    console.log(`Proyecto: ${servidor.sorena.proyecto} · README: ${servidor.sorena.readme}`);
    console.log(`Vista inicial: ${vista} · Tema inicial: ${tema}`);
    console.log('Solo lectura. Ctrl+C para detener.');
  });
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = cli(process.argv.slice(2));
