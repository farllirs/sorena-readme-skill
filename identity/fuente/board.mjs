import fs from 'fs';
import { THEMES, SERIF, MONO, MONOB, runs, width, png } from './build.mjs';
const OUT = process.env.OUT || '/mnt/user-data/outputs/sorena-banner';
const T = THEMES.light, W = 1600, M = 72, ROW = 150, TOP = 150, H = TOP + ROW * 5 + 120;
const col = { SO: T.soiT, RE: T.renaT, NA: T.nagiT };
const names = [
  { n: 'SORENA', e: [['SO', 'i'], ['RE', 'na'], ['NA', 'gi']], note: 'Breve, abierta y fluida (so-RE-na). Se lee sin dudas y funciona como marca y como usuario.', rec: true },
  { n: 'NASORE', e: [['NA', 'gi'], ['SO', 'i'], ['RE', 'na']], note: 'Pronunciable, pero el acento cae distinto y suena menos natural en español.' },
  { n: 'NARESO', e: [['NA', 'gi'], ['RE', 'na'], ['SO', 'i']], note: 'Más seca y angulosa; recuerda a un apellido o a un término técnico.' },
  { n: 'SONARE', e: [['SO', 'i'], ['NA', 'gi'], ['RE', 'na']], note: 'Evoca la palabra “sonar”: suena bien, pero ese significado compite con la idea de colectivo.' },
  { n: 'SORENA', studio: true, e: [['SO', 'i'], ['RE', 'na'], ['NA', 'gi']], note: 'Mismo nombre con descriptor de estudio; útil si hace falta separar la marca del colectivo.' },
];
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>Exploración de nombres del colectivo</title><rect width="${W}" height="${H}" fill="${T.bg}"/>`;
s += runs(MONO, [{ t: 'EXPLORACIÓN DE NOMBRES — PROPUESTAS PROVISIONALES', fill: T.mute }], M, 88, 15, 3.2, 'start', false);
s += runs(MONO, [{ t: 'SIN APROBAR', fill: T.rena }], W - M, 88, 15, 3.2, 'end', false);
s += `<path d="M${M} 104H${W - M}" stroke="${T.line}" stroke-width="1.5"/>`;
names.forEach((o, i) => {
  const y0 = TOP + i * ROW, base = y0 + 92;
  s += runs(MONOB, [{ t: String(i + 1).padStart(2, '0'), fill: T.mute }], M, base - 30, 15, 2, 'start', false);
  const parts = o.n.match(/.{1,2}/g).map(p => ({ t: p, fill: col[p] || T.ink }));
  const size = 88, sp = 0.045 * size;
  s += runs(SERIF, parts, M + 56, base, size, sp);
  const w = width(SERIF, o.n, size, sp);
  if (o.studio) s += runs(MONO, [{ t: 'STUDIO', fill: T.mute }], M + 56 + w + 22, base - 4, 22, 6, 'start', false);
  // etimología
  const ex = 860; let et = [];
  o.e.forEach((p, k) => { et.push({ t: p[0], fill: col[p[0]] }); et.push({ t: p[1] + (k < 2 ? ' + ' : ''), fill: T.mute }); });
  s += runs(MONO, et, ex, base - 40, 19, 1, 'start', false);
  // nota (en dos líneas)
  const words = o.note.split(' '); let l1 = '', l2 = '';
  words.forEach(w => { if ((l1 + ' ' + w).length < 62 && !l2) l1 += (l1 ? ' ' : '') + w; else l2 += (l2 ? ' ' : '') + w; });
  s += runs(MONO, [{ t: l1, fill: T.ink }], ex, base - 6, 14, 0, 'start', false);
  if (l2) s += runs(MONO, [{ t: l2, fill: T.ink }], ex, base + 16, 14, 0, 'start', false);
  if (o.rec) s += `<rect x="${W - M - 154}" y="${base - 82}" width="154" height="30" rx="15" fill="${T.ink}"/>` + runs(MONOB, [{ t: 'RECOMENDADO', fill: T.bg }], W - M - 77, base - 62, 12, 2, 'middle', false);
  s += `<path d="M${M} ${y0 + ROW - 2}H${W - M}" stroke="${T.line}" stroke-width="1.5"/>`;
});
s += runs(MONO, [{ t: 'DISPONIBILIDAD Y MARCAS: SIN VERIFICAR', fill: T.mute }], M, H - 52, 13, 3, 'start', false);
s += '</svg>';
fs.mkdirSync(OUT + '/svg', { recursive: true }); fs.mkdirSync(OUT + '/png', { recursive: true });
fs.writeFileSync(OUT + '/svg/exploracion-nombres.svg', s);
fs.writeFileSync(OUT + '/png/exploracion-nombres.png', png(s, 1600));
console.log('board ok');
