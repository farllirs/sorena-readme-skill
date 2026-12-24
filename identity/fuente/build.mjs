// Generador del banner de identidad del colectivo (Soi · Rena · Nagi).
// Uso:  node build.mjs [NOMBRE] [DESCRIPTOR]   (el nombre sigue editable; por defecto SORENA)
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const ROOT = process.env.MR_ROOT || (process.env.HOME + '/Minasuki Render');
const require = createRequire(ROOT + '/package.json');
const opentype = require('opentype.js');
const { Resvg, initWasm } = await import('@resvg/resvg-wasm');
await initWasm(fs.readFileSync(ROOT + '/node_modules/@resvg/resvg-wasm/index_bg.wasm'));

const ASSETS = process.env.ASSETS || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../iconos/originales');
const OUT = process.env.OUT || '/mnt/user-data/outputs/sorena-banner';
const loadFont = f => { const b = fs.readFileSync(path.join(ROOT, 'fonts', f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const SERIF = loadFont('NotoSerif-Bold.ttf');
const MONO = loadFont('JetBrainsMono-Regular.ttf');
const MONOB = loadFont('JetBrainsMono-Bold.ttf');

// ---------- texto -> paths (vectorial, sin depender de fuentes instaladas) ----------
function width(font, str, size, sp = 0, kern = true) {
  let w = 0; const gs = [...str].map(c => font.charToGlyph(c));
  gs.forEach((g, i) => { w += g.advanceWidth * size / font.unitsPerEm + sp; if (kern && gs[i + 1]) w += font.getKerningValue(g, gs[i + 1]) * size / font.unitsPerEm; });
  return w - sp;
}
// runs: [{t, fill}] -> <g> con un path por letra
function runs(font, parts, x, y, size, sp = 0, anchor = 'start', kern = true) {
  const total = width(font, parts.map(p => p.t).join(''), size, sp, kern);
  if (anchor === 'end') x -= total; if (anchor === 'middle') x -= total / 2;
  let out = '';
  const flat = parts.flatMap(p => [...p.t].map(c => ({ c, fill: p.fill })));
  flat.forEach((o, i) => {
    const g = font.charToGlyph(o.c);
    if (o.c !== ' ') { const d = g.getPath(x, y, size).toPathData(2); if (d) out += `<path fill="${o.fill}" d="${d}"/>`; }
    x += g.advanceWidth * size / font.unitsPerEm + sp;
    if (kern && flat[i + 1]) x += font.getKerningValue(g, font.charToGlyph(flat[i + 1].c)) * size / font.unitsPerEm;
  });
  return out;
}

// ---------- iconos originales (se leen, nunca se modifican) ----------
function icon(file, fill) {
  let s = fs.readFileSync(path.join(ASSETS, file), 'utf8');
  const vb = s.match(/viewBox="([^"]+)"/)[1].trim().split(/\s+/).map(Number);
  let inner = s.slice(s.indexOf('>', s.indexOf('<svg')) + 1, s.lastIndexOf('</svg>'));
  inner = inner.replace(/<metadata>[\s\S]*?<\/metadata>/g, '').replace(/<title>[\s\S]*?<\/title>/g, '');
  inner = inner.replace(/fill="#[0-9a-fA-F]{3,6}"/g, `fill="${fill}"`);
  return { vb, inner };
}
function place(ic, cx, cy, box) {
  const [vx, vy, vw, vh] = ic.vb, k = Math.min(box / vw, box / vh), w = vw * k, h = vh * k;
  return `<svg x="${(cx - w / 2).toFixed(2)}" y="${(cy - h / 2).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" viewBox="${vx} ${vy} ${vw} ${vh}" overflow="hidden">${ic.inner}</svg>`;
}

// ---------- paletas ----------
const THEMES = {
  light: { bg: '#F5F2EB', tile: '#FDFBF7', line: '#D9D3C6', ink: '#12103B', mute: '#6A6878',
    soi: '#12103B', rena: '#C41E3A', nagi: '#F59E0B',          // iconos: colores originales
    soiT: '#12103B', renaT: '#C41E3A', nagiT: '#CC6C04' },     // texto: ámbar más profundo para contraste
  dark: { bg: '#0D0E14', tile: '#171926', line: '#2B2E40', ink: '#F2EFE8', mute: '#9497AB',
    soi: '#A7A5F4', rena: '#E8506A', nagi: '#F59E0B',          // tonos alternativos legibles sobre oscuro
    soiT: '#B9B7F7', renaT: '#EE6A82', nagiT: '#F5A524' },
};
const ORDER = [ // el orden de los iconos sigue las sílabas de SORENA
  { key: 'soi', file: 'soi-blue.svg', syl: 'SO', cap: 'SOI MINASUKI' },
  { key: 'rena', file: 'rena-red.svg', syl: 'RE', cap: 'RENA AKANABE' },
  { key: 'nagi', file: 'nagi-amber.svg', syl: 'NA', cap: 'NAGI KUROSE' },
];

function banner(theme, NAME = 'SORENA', DESC = 'DISEÑO · INGENIERÍA · CREACIÓN') {
  const T = THEMES[theme], W = 1600, H = 560, M = 72;
  const col = { SO: T.soiT, RE: T.renaT, NA: T.nagiT };
  // sílabas del nombre (2 letras c/u) coloreadas según su personaje
  const sy = NAME.match(/.{1,2}/g);
  const parts = sy.map(s => ({ t: s, fill: col[s] || T.ink }));
  // el nombre ocupa el ancho disponible a la izquierda de los iconos
  const tileS = 250, gap = 22, groupW = tileS * 3 + gap * 2, x0 = W - M - groupW, avail = x0 - M - 52;
  const SP = 0.045, size = Math.min(150, 100 * avail / width(SERIF, NAME, 100, SP * 100));
  const base = 306;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">${NAME}: colectivo de Soi, Rena y Nagi</title><desc id="d">Banner de identidad visual (${theme}). Iconos originales de Soi Minasuki, Rena Akanabe y Nagi Kurose.</desc>
<rect width="${W}" height="${H}" fill="${T.bg}"/>`;
  // marco editorial
  s += `<g stroke="${T.line}" stroke-width="1.5"><path d="M${M} 104H${W - M}"/><path d="M${M} 456H${W - M}"/></g>`;
  s += runs(MONO, [{ t: DESC, fill: T.mute }], M, 88, 15, 3.2, 'start', false);
  s += runs(MONO, [{ t: 'ID—01', fill: T.mute }], W - M, 88, 15, 3.2, 'end', false);
  // nombre
  s += runs(SERIF, parts, M - 4, base, size, SP * size);
  // etimología: SOi + REna + NAgi
  const e = [];
  ORDER.forEach((o, i) => {
    const name = o.cap.split(' ')[0]; // SOI / RENA / NAGI
    e.push({ t: o.syl, fill: col[o.syl] });
    e.push({ t: name.slice(2).toLowerCase() + (i < 2 ? '  +  ' : ''), fill: T.mute });
  });
  s += runs(MONOB, [{ t: '', fill: T.ink }], M, 0, 1); // no-op
  s += runs(MONO, e.map(p => p.fill === T.mute || p.t.length > 2 ? p : p), M, base + 58, 19, 1.2, 'start', false);
  // pie
  s += runs(MONO, [{ t: 'IDENTIDAD VISUAL DEL COLECTIVO', fill: T.mute }], M, 492, 13, 3, 'start', false);
  s += runs(MONO, [{ t: 'RENA · SOI · NAGI', fill: T.mute }], W - M, 492, 13, 3, 'end', false);
  // tiles con iconos
  ORDER.forEach((o, i) => {
    const x = x0 + i * (tileS + gap), y = 130;
    s += `<rect x="${x}" y="${y}" width="${tileS}" height="${tileS}" rx="26" fill="${T.tile}" stroke="${T.line}" stroke-width="1.5"/>`;
    s += runs(MONOB, [{ t: o.syl, fill: col[o.syl] }], x + 22, y + 36, 14, 2.5, 'start', false);
    s += place(icon(o.file, T[o.key]), x + tileS / 2, y + tileS / 2 + 14, { soi: 172, rena: 194, nagi: 178 }[o.key]);
    s += runs(MONO, [{ t: o.cap, fill: T.mute }], x + tileS / 2, 412, 13, 2.6, 'middle', false);
  });
  return s + '</svg>';
}

const png = (svg, w) => new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng();

if (import.meta.url === `file://${process.argv[1]}`) {
  const NAME = (process.argv[2] || 'SORENA').toUpperCase(), DESC = process.argv[3] || 'DISEÑO · INGENIERÍA · CREACIÓN';
  fs.mkdirSync(OUT + '/svg', { recursive: true }); fs.mkdirSync(OUT + '/png', { recursive: true }); fs.mkdirSync(OUT + '/iconos-adaptados', { recursive: true });
  for (const th of ['light', 'dark']) {
    const svg = banner(th, NAME, DESC), n = NAME.toLowerCase();
    fs.writeFileSync(`${OUT}/svg/${n}-banner-${th}.svg`, svg);
    fs.writeFileSync(`${OUT}/png/${n}-banner-${th}.png`, png(svg, 1600));
    fs.writeFileSync(`${OUT}/png/${n}-banner-${th}@2x.png`, png(svg, 3200));
  }
  // iconos con tono alternativo para fondo oscuro (archivos nuevos; los originales no se tocan)
  for (const o of ORDER) {
    let s = fs.readFileSync(path.join(ASSETS, o.file), 'utf8').replace(/fill="#[0-9a-fA-F]{3,6}"/g, `fill="${THEMES.dark[o.key]}"`);
    fs.writeFileSync(`${OUT}/iconos-adaptados/${o.file.replace('.svg', '')}-dark.svg`, s);
  }
  console.log('ok', NAME);
}
export { banner, THEMES, SERIF, MONO, MONOB, runs, width, png, icon, place, ORDER };
