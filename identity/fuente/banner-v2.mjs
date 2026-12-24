// Generador del banner de SORENA Skill v2 (README · Perfil · Páginas · Presentaciones).
// Los iconos se leen sin modificar; el texto de marca se convierte a trazados.
// Uso: node identity/fuente/banner-v2.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../..');
const MR = process.env.MR_ROOT || path.join(process.env.HOME, 'Minasuki Render');
const ICONOS = path.join(ROOT, 'identity/iconos/vigentes');
const OUT = process.env.OUT || path.join(ROOT, 'identity/banner');

const require = createRequire(path.join(MR, 'package.json'));
const opentype = require('opentype.js');
const { Resvg, initWasm } = await import(pathToFileURL(path.join(MR, 'node_modules/@resvg/resvg-wasm/index.mjs')).href);
await initWasm(fs.readFileSync(path.join(MR, 'node_modules/@resvg/resvg-wasm/index_bg.wasm')));

const loadFont = f => {
  const b = fs.readFileSync(path.join(MR, 'fonts', f));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const SERIF = loadFont('NotoSerif-Bold.ttf');
const MONO = loadFont('JetBrainsMono-Regular.ttf');
const MONOB = loadFont('JetBrainsMono-Bold.ttf');

function width(font, str, size, sp = 0, kern = true) {
  let w = 0; const gs = [...str].map(c => font.charToGlyph(c));
  gs.forEach((g, i) => {
    w += g.advanceWidth * size / font.unitsPerEm + sp;
    if (kern && gs[i + 1]) w += font.getKerningValue(g, gs[i + 1]) * size / font.unitsPerEm;
  });
  return w - sp;
}
function runs(font, parts, x, y, size, sp = 0, anchor = 'start', kern = true) {
  const total = width(font, parts.map(p => p.t).join(''), size, sp, kern);
  if (anchor === 'end') x -= total;
  if (anchor === 'middle') x -= total / 2;
  let out = '';
  const flat = parts.flatMap(p => [...p.t].map(c => ({ c, fill: p.fill })));
  flat.forEach((o, i) => {
    const g = font.charToGlyph(o.c);
    if (o.c !== ' ') {
      const d = g.getPath(x, y, size).toPathData(2);
      if (d) out += `<path fill="${o.fill}" d="${d}"/>`;
    }
    x += g.advanceWidth * size / font.unitsPerEm + sp;
    if (kern && flat[i + 1]) x += font.getKerningValue(g, font.charToGlyph(flat[i + 1].c)) * size / font.unitsPerEm;
  });
  return out;
}
function icon(file, fill) {
  let s = fs.readFileSync(path.join(ICONOS, file), 'utf8');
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

// Paleta v2: los acentos parten de los colores reales de los iconos vigentes.
const THEMES = {
  light: {
    bg: '#F5F2EB', tile: '#FDFBF7', line: '#D9D3C6', ink: '#12103B', mute: '#6A6878',
    soi: '#163ED1', rena: '#BD0F53', nagi: '#FDC335',
    soiT: '#163ED1', renaT: '#BD0F53', nagiT: '#B36B00',
  },
  dark: {
    bg: '#0D0E14', tile: '#171926', line: '#2B2E40', ink: '#F2EFE8', mute: '#9497AB',
    soi: '#8EA2FF', rena: '#F26B9B', nagi: '#FDC335',
    soiT: '#A8B8FF', renaT: '#FF86AE', nagiT: '#FDC335',
  },
};
const ORDER = [
  { key: 'soi', syl: 'SO', cap: 'SOI KARUSE', icon: 'soi.svg', sub: 'soi-sub.svg' },
  { key: 'rena', syl: 'RE', cap: 'RENA AKANABE', icon: 'rena.svg', sub: 'rena-sub.svg' },
  { key: 'nagi', syl: 'NA', cap: 'NAGI MINASUKI', icon: 'nagi.svg', sub: 'nagi-sub.svg' },
];

function banner(theme) {
  const T = THEMES[theme], W = 1600, H = 560, M = 72;
  const col = { SO: T.soiT, RE: T.renaT, NA: T.nagiT };
  const sy = 'SORENA'.match(/.{1,2}/g);
  const parts = sy.map(s => ({ t: s, fill: col[s] || T.ink }));
  const tileS = 250, gap = 22, groupW = tileS * 3 + gap * 2, x0 = W - M - groupW;
  const avail = x0 - M - 52;
  const SP = 0.045, size = Math.min(152, 100 * avail / width(SERIF, 'SORENA', 100, SP * 100));
  const base = 300;

  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">SORENA Skill v2: README, perfil, páginas y presentaciones</title>
<desc id="d">Banner de identidad (${theme}) con los iconos de Soi Karuse, Rena Akanabe y Nagí Minasuki.</desc>
<rect width="${W}" height="${H}" fill="${T.bg}"/>`;
  s += `<g stroke="${T.line}" stroke-width="1.5"><path d="M${M} 104H${W - M}"/><path d="M${M} 456H${W - M}"/></g>`;
  s += runs(MONOB, [{ t: 'README  ·  PERFIL  ·  PÁGINAS  ·  PRESENTACIONES', fill: T.mute }], M, 86, 14, 2.4, 'start', false);
  s += runs(MONOB, [{ t: 'SKILL — v2.0', fill: T.mute }], W - M, 86, 14, 2.4, 'end', false);
  s += runs(SERIF, parts, M - 4, base, size, SP * size);
  // etimología: SOi + REna + NAgi
  const e = [
    { t: 'SO', fill: col.SO }, { t: 'i Karuse   +   ', fill: T.mute },
    { t: 'RE', fill: col.RE }, { t: 'na Akanabe   +   ', fill: T.mute },
    { t: 'NA', fill: col.NA }, { t: 'gi Minasuki', fill: T.mute },
  ];
  s += runs(MONO, e, M, base + 58, 18, 0.9, 'start', false);
  s += runs(MONO, [{ t: 'DISEÑO DE DOCUMENTACIÓN CON IDENTIDAD', fill: T.mute }], M, 492, 13, 3, 'start', false);
  s += runs(MONO, [{ t: 'SOI · RENA · NAGÍ', fill: T.mute }], W - M, 492, 13, 3, 'end', false);

  ORDER.forEach((o, i) => {
    const x = x0 + i * (tileS + gap), y = 130;
    s += `<rect x="${x}" y="${y}" width="${tileS}" height="${tileS}" rx="26" fill="${T.tile}" stroke="${T.line}" stroke-width="1.5"/>`;
    s += runs(MONOB, [{ t: o.syl, fill: col[o.syl] }], x + 22, y + 36, 14, 2.5, 'start', false);
    s += place(icon(o.icon, T[o.key]), x + tileS / 2, y + tileS / 2 + 16, { soi: 174, rena: 196, nagi: 180 }[o.key]);
    s += place(icon(o.sub, T[o.key]), x + tileS - 36, y + tileS - 36, 30);
    s += runs(MONO, [{ t: o.cap, fill: T.mute }], x + tileS / 2, 412, 13, 2.4, 'middle', false);
  });
  return s + '</svg>';
}

const png = (svg, w) => new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng();

fs.mkdirSync(path.join(OUT, 'svg'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'png'), { recursive: true });
for (const th of ['light', 'dark']) {
  const svg = banner(th), n = `sorena-banner-${th}`;
  fs.writeFileSync(path.join(OUT, 'svg', `${n}.svg`), svg);
  fs.writeFileSync(path.join(OUT, 'png', `${n}.png`), png(svg, 1600));
  fs.writeFileSync(path.join(OUT, 'png', `${n}@2x.png`), png(svg, 3200));
}
console.log('banner v2 ok');
