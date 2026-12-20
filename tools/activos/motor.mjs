// SORENA — adaptador del motor de renderizado del titular (Minasuki Render u otro compatible).
// Interfaz esperada: render(html, opciones) → Buffer|string y, para animación, renderAnimation(html, opciones).
// Sin dependencias: el motor se detecta en el entorno o se indica con --motor / SORENA_MOTOR.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

export const INTERFAZ = ['render', 'renderAnimation'];
const expandir = p => String(p).replace(/^~(?=$|[\\/])/, os.homedir());
const esRuta = p => p.startsWith('.') || p.startsWith('/') || p.startsWith('~') || /^[a-zA-Z]:[\\/]/.test(p);

function empaquetar(mod, via, entrada, pkg) {
  let api = null;
  if (mod && typeof mod.render === 'function') api = mod;
  else if (mod?.default && typeof mod.default.render === 'function') api = mod.default;
  else if (mod?.api && typeof mod.api.render === 'function') api = mod.api;
  if (!api) throw new Error('el módulo no expone render(html, opciones)');
  return {
    api,
    nombre: pkg?.name || 'motor',
    version: pkg?.version || api.version || 'desconocida',
    via,
    entrada,
    animacion: typeof api.renderAnimation === 'function',
  };
}

function entradaDeCarpeta(dir) {
  let pkg = null;
  try { pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); } catch { /* sin package.json */ }
  let rel = null;
  if (pkg) {
    const exp = pkg.exports;
    if (typeof exp === 'string') rel = exp;
    else if (exp && typeof exp === 'object') {
      const raiz = exp['.'] ?? exp;
      if (typeof raiz === 'string') rel = raiz;
      else rel = raiz.import?.default || (typeof raiz.import === 'string' ? raiz.import : null) || raiz.default || raiz.require?.default || null;
    }
    rel = rel || pkg.main || 'src/index.js';
  } else {
    rel = ['src/index.js', 'index.js', 'index.mjs'].find(r => fs.existsSync(path.join(dir, r)));
  }
  if (!rel) throw new Error(`no se encontró el punto de entrada en ${dir}`);
  return { entrada: path.resolve(dir, rel), pkg };
}

export async function cargarMotor(origen, { raiz = process.cwd() } = {}) {
  if (!origen) throw new Error('origen vacío');
  const texto = expandir(String(origen));
  const pareceRuta = esRuta(texto) || fs.existsSync(path.resolve(texto));

  if (!pareceRuta) {
    // Especificador de paquete: se resuelve desde el proyecto y, si no, desde este archivo.
    let resuelto = null;
    try { resuelto = createRequire(path.join(path.resolve(raiz), 'package.json')).resolve(texto); } catch { /* siguiente */ }
    if (!resuelto) { try { resuelto = import.meta.resolve(texto); } catch { /* siguiente */ } }
    if (resuelto && fs.existsSync(resuelto.replace(/^file:\/\//, ''))) {
      const entrada = resuelto.startsWith('file://') ? new URL(resuelto).pathname : resuelto;
      const mod = await import(pathToFileURL(entrada).href);
      return empaquetar(mod, texto, entrada, null);
    }
    const mod = await import(texto);
    return empaquetar(mod, texto, texto, null);
  }

  const abs = path.resolve(texto);
  if (!fs.existsSync(abs)) throw new Error(`no existe ${abs}`);
  const st = fs.statSync(abs);
  let entrada = abs, pkg = null;
  if (st.isDirectory()) ({ entrada, pkg } = entradaDeCarpeta(abs));
  else {
    try { pkg = JSON.parse(fs.readFileSync(path.join(path.dirname(abs), 'package.json'), 'utf8')); } catch { /* opcional */ }
  }
  const mod = await import(pathToFileURL(entrada).href);
  return empaquetar(mod, String(origen), entrada, pkg);
}

export async function detectarMotor({ preferido, raiz = process.cwd(), env = process.env, homedir = os.homedir() } = {}) {
  const intentos = [];
  if (preferido) {
    try { const motor = await cargarMotor(preferido, { raiz }); return { motor, intentos }; }
    catch (e) { intentos.push({ origen: preferido, error: e.message }); return { motor: null, intentos }; }
  }
  const candidatos = [
    env.SORENA_MOTOR,
    env.MINASUKI_RENDER_PATH,
    'minasuki-render',
    env.HOME ? path.join(env.HOME, 'Minasuki Render') : null,
    path.join(homedir, 'Minasuki Render'),
    path.join(homedir, 'Minasuki Render Web'),
  ].filter(Boolean);
  const vistos = new Set();
  for (const origen of candidatos) {
    if (vistos.has(origen)) continue;
    vistos.add(origen);
    try { const motor = await cargarMotor(origen, { raiz }); return { motor, intentos }; }
    catch (e) { intentos.push({ origen, error: e.message }); }
  }
  return { motor: null, intentos };
}

// Devuelve Buffer (formatos raster/animados) o string (svg).
export async function renderizar(motor, html, opciones = {}) {
  const { formato = 'png', ancho = 1200, alto = 'auto', fps = 10, duracion = 2.4, fondo } = opciones;
  const base = { width: ancho, height: alto };
  if (fondo) base.background = fondo;
  const api = motor.api;
  if (formato === 'gif' || formato === 'apng' || formato === 'svg-animado') {
    if (typeof api.renderAnimation !== 'function') {
      throw new Error(`El motor ${motor.nombre} no expone renderAnimation; no puede generar ${formato}.`);
    }
    const fmt = formato === 'svg-animado' ? 'svg' : formato;
    return api.renderAnimation(html, { ...base, format: fmt, fps, duration: duracion, loop: 0 });
  }
  if (typeof api.render !== 'function') throw new Error(`El motor ${motor.nombre} no expone render.`);
  return api.render(html, { ...base, format: formato });
}
