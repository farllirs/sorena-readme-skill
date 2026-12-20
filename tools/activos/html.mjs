// SORENA — plantillas HTML/CSS para el motor del titular (Minasuki Render).
// Solo flexbox y animaciones CSS simples: lo que el motor probó soportar.
import { formatoNumero, formatoVersion } from './svg.mjs';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const recortar = (t, n) => { const s = String(t || '').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const col = (l, i) => l[i % l.length];

export const HERO = { ancho: 1200, alto: 420 };
export const ANIMACION = { ancho: 960, alto: 260 };

export function altHero(stats) {
  const ver = stats.proyecto.version ? ` (${formatoVersion(stats.proyecto.version)})` : '';
  return `Portada de ${stats.proyecto.nombre}${ver}: ${stats.proyecto.descripcion ? recortar(stats.proyecto.descripcion, 140) + '. ' : ''}` +
    `Cifras: ${formatoNumero(stats.archivos.total)} archivos, ${formatoNumero(stats.lineas.codigo)} líneas de código, ${formatoNumero(stats.pruebas.casos)} casos de prueba.`;
}

export function altAnimacion(stats) {
  return `Animación de ${stats.proyecto.nombre} con tres puntos de color que palpitan y el texto ${stats.proyecto.nombre}. ` +
    `Cifras: ${formatoNumero(stats.archivos.total)} archivos y ${formatoNumero(stats.lineas.codigo)} líneas de código.`;
}

function chip(texto, t) {
  return `<div style="display:flex;flex-direction:row;padding:8px 16px;border-radius:999px;background:${t.tarjeta};border-width:1px;border-style:solid;border-color:${t.linea};font-size:15px;font-weight:600;color:${t.tenue};">${esc(texto)}</div>`;
}

function tiles(stats, t) {
  const datos = [
    [formatoNumero(stats.archivos.total), 'Archivos'],
    [formatoNumero(stats.lineas.codigo), 'Líneas de código'],
    [formatoNumero(stats.lenguajes.length), 'Lenguajes'],
    [formatoNumero(stats.pruebas.casos), 'Casos de prueba'],
  ];
  return datos.map(([valor, etiqueta], i) => `<div style="flex:1;display:flex;flex-direction:column;padding:16px 20px;border-radius:16px;background:${t.tarjeta};border-width:1px;border-style:solid;border-color:${t.linea};">
      <div style="width:26px;height:4px;border-radius:2px;background:${col(t.acentos, i)};margin-bottom:10px;"></div>
      <div style="font-size:34px;font-weight:700;">${esc(valor)}</div>
      <div style="font-size:13px;font-weight:500;color:${t.tenue};margin-top:4px;">${esc(etiqueta)}</div>
    </div>`).join('');
}

export function htmlHero(stats, t) {
  const chipTexto = [stats.proyecto.version ? formatoVersion(stats.proyecto.version) : null, stats.proyecto.licencia ? String(stats.proyecto.licencia) : null].filter(Boolean).join(' · ');
  return `<div style="display:flex;flex-direction:column;justify-content:space-between;width:${HERO.ancho}px;height:${HERO.alto}px;padding:48px 56px;background:linear-gradient(135deg,${t.fondo},${t.tarjeta});font-family:Inter,sans-serif;color:${t.tinta};box-sizing:border-box;">
  <div style="display:flex;flex-direction:row;justify-content:space-between;align-items:center;">
    <div style="display:flex;flex-direction:row;gap:10px;align-items:center;">
      <div style="width:14px;height:14px;border-radius:7px;background:${col(t.acentos, 0)};"></div>
      <div style="width:14px;height:14px;border-radius:7px;background:${col(t.acentos, 1)};"></div>
      <div style="width:14px;height:14px;border-radius:7px;background:${col(t.acentos, 2)};"></div>
      <div style="font-size:14px;font-weight:600;color:${t.tenue};margin-left:8px;">PANEL DEL PROYECTO</div>
    </div>
    ${chipTexto ? chip(chipTexto, t) : ''}
  </div>
  <div style="display:flex;flex-direction:column;margin-top:10px;">
    <div style="font-size:64px;font-weight:700;line-height:1.05;">${esc(recortar(stats.proyecto.nombre, 38))}</div>
    <div style="font-size:22px;line-height:1.35;color:${t.tenue};margin-top:16px;">${esc(recortar(stats.proyecto.descripcion || 'Resumen visual del proyecto', 118))}</div>
  </div>
  <div style="display:flex;flex-direction:row;gap:14px;margin-top:16px;">${tiles(stats, t)}</div>
</div>`;
}

export function htmlAnimacion(stats, t) {
  const meta = `${formatoNumero(stats.archivos.total)} archivos · ${formatoNumero(stats.lineas.codigo)} líneas de código · ${formatoNumero(stats.pruebas.casos)} casos de prueba`;
  return `<div style="width:${ANIMACION.ancho}px;height:${ANIMACION.alto}px;display:flex;flex-direction:row;align-items:center;gap:36px;padding:0 56px;background:linear-gradient(120deg,${t.fondo},${t.tarjeta},${t.fondo});font-family:Inter,sans-serif;color:${t.tinta};box-sizing:border-box;">
  <style>
    @keyframes sorenaPulso { 0% { opacity: 0.3; } 50% { opacity: 1; } 100% { opacity: 0.3; } }
    @keyframes sorenaBrillo { 0% { opacity: 0.45; } 50% { opacity: 1; } 100% { opacity: 0.45; } }
  </style>
  <div style="display:flex;flex-direction:row;gap:12px;align-items:center;">
    <div style="width:20px;height:20px;border-radius:10px;background:${col(t.acentos, 0)};animation:sorenaPulso 1.2s ease-in-out infinite;animation-delay:0s;"></div>
    <div style="width:20px;height:20px;border-radius:10px;background:${col(t.acentos, 1)};animation:sorenaPulso 1.2s ease-in-out infinite;animation-delay:0.2s;"></div>
    <div style="width:20px;height:20px;border-radius:10px;background:${col(t.acentos, 2)};animation:sorenaPulso 1.2s ease-in-out infinite;animation-delay:0.4s;"></div>
  </div>
  <div style="display:flex;flex-direction:column;">
    <div style="font-size:46px;font-weight:700;animation:sorenaBrillo 2.4s ease-in-out infinite;">${esc(recortar(stats.proyecto.nombre, 34))}</div>
    <div style="font-size:18px;font-weight:500;color:${t.tenue};margin-top:8px;">${esc(meta)}</div>
  </div>
</div>`;
}
