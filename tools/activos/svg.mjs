// SORENA — generadores SVG nativos de activos (sin motor, sin dependencias).
// Todo es determinista: misma entrada y paleta, mismo archivo byte a byte.
const XML = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FUENTE = "Inter, 'Segoe UI', system-ui, -apple-system, sans-serif";
const recortar = (t, n) => { const s = String(t || '').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const color = (lista, i) => lista[i % lista.length];

export const formatoNumero = n => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const formatoVersion = v => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  return /^v/i.test(s) ? s : 'v' + s;
};

export function altEstadisticas(stats) {
  const ver = stats.proyecto.version ? ` (versión ${formatoVersion(stats.proyecto.version)})` : '';
  return `Tarjeta de estadísticas de ${stats.proyecto.nombre}${ver}: ${formatoNumero(stats.archivos.total)} archivos, ` +
    `${formatoNumero(stats.lineas.codigo)} líneas de código, ${formatoNumero(stats.lenguajes.length)} lenguajes y ` +
    `${formatoNumero(stats.pruebas.casos)} casos de prueba detectados.`;
}

export function svgEstadisticas(stats, t) {
  const alt = altEstadisticas(stats);
  const W = 860, H = 300;
  const tiles = [
    { valor: formatoNumero(stats.archivos.total), etiqueta: 'Archivos' },
    { valor: formatoNumero(stats.lineas.codigo), etiqueta: 'Líneas de código' },
    { valor: formatoNumero(stats.lenguajes.length), etiqueta: 'Lenguajes' },
    { valor: formatoNumero(stats.pruebas.casos), etiqueta: 'Casos de prueba' },
  ];
  const chip = [stats.proyecto.version ? formatoVersion(stats.proyecto.version) : null, stats.proyecto.licencia].filter(Boolean).join(' · ');
  const sub = recortar(stats.proyecto.descripcion || 'Resumen contado del repositorio', 104);
  const gw = 192, gap = 12, x0 = 28, y0 = 92;
  const celdas = tiles.map((c, i) => {
    const x = x0 + i * (gw + gap);
    return `  <g>
    <rect x="${x}" y="${y0}" width="${gw}" height="112" rx="14" fill="${t.fondo}" stroke="${t.linea}" stroke-width="1"/>
    <rect x="${x + 16}" y="${y0 + 18}" width="26" height="4" rx="2" fill="${color(t.acentos, i)}"/>
    <text x="${x + 16}" y="${y0 + 68}" font-family="${FUENTE}" font-size="34" font-weight="700" fill="${t.tinta}">${XML(c.valor)}</text>
    <text x="${x + 16}" y="${y0 + 92}" font-family="${FUENTE}" font-size="12.5" font-weight="500" fill="${t.tenue}">${XML(c.etiqueta)}</text>
  </g>`;
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="titulo">
  <title id="titulo">${XML(alt)}</title>
  <rect width="${W}" height="${H}" rx="20" fill="${t.tarjeta}" stroke="${t.linea}" stroke-width="1"/>
  <circle cx="38" cy="40" r="5" fill="${color(t.acentos, 0)}"/>
  <circle cx="54" cy="40" r="5" fill="${color(t.acentos, 1)}"/>
  <circle cx="70" cy="40" r="5" fill="${color(t.acentos, 2)}"/>
  <text x="88" y="47" font-family="${FUENTE}" font-size="24" font-weight="700" fill="${t.tinta}">${XML(recortar(stats.proyecto.nombre, 40))}</text>
${chip ? `  <text x="${W - 28}" y="44" text-anchor="end" font-family="${FUENTE}" font-size="12" font-weight="500" fill="${t.tenue}">${XML(chip)}</text>\n` : ''}  <text x="28" y="74" font-family="${FUENTE}" font-size="13" font-weight="400" fill="${t.tenue}">${XML(sub)}</text>
${celdas}
  <line x1="28" y1="228" x2="${W - 28}" y2="228" stroke="${t.linea}" stroke-width="1"/>
  <text x="${W / 2}" y="254" text-anchor="middle" font-family="${FUENTE}" font-size="12" font-weight="500" fill="${t.tenue}">SORENA · estadísticas contadas del repositorio</text>
</svg>
`;
}

export function svgLenguajes(stats, t) {
  const W = 860, H = 220;
  const top = stats.lenguajes.slice(0, 6);
  const alt = top.length
    ? `Distribución de lenguajes por bytes: ${top.map(l => `${l.nombre} ${l.porcentaje} %`).join(', ')}.`
    : 'Distribución de lenguajes: sin lenguajes detectados.';
  const total = stats.lenguajes.reduce((a, l) => a + l.bytes, 0) || 1;
  let x = 28;
  const segmentos = stats.lenguajes.map((l, i) => {
    const w = (l.bytes / total) * 804;
    const r = `<rect x="${x.toFixed(2)}" y="62" width="${Math.max(w, 0.5).toFixed(2)}" height="20" fill="${color(t.grafica, i)}"/>`;
    x += w;
    return r;
  }).join('');
  const leyenda = top.map((l, i) => {
    const col = i < 3 ? 0 : 1;
    const fila = i % 3;
    const lx = col === 0 ? 28 : 448;
    const ly = 116 + fila * 28;
    const pct = Number.isInteger(l.porcentaje) ? l.porcentaje : l.porcentaje.toFixed(1);
    return `  <circle cx="${lx + 5}" cy="${ly - 4}" r="5" fill="${color(t.grafica, i)}"/>
  <text x="${lx + 18}" y="${ly}" font-family="${FUENTE}" font-size="13.5" font-weight="500" fill="${t.tinta}">${XML(recortar(l.nombre, 18))}</text>
  <text x="${lx + 390}" y="${ly}" text-anchor="end" font-family="${FUENTE}" font-size="12.5" font-weight="500" fill="${t.tenue}">${pct} % · ${formatoNumero(l.archivos)} arch.</text>`;
  }).join('\n');
  const maxFilas = Math.min(top.length, 3);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="titulo">
  <title id="titulo">${XML(alt)}</title>
  <defs><clipPath id="barra"><rect x="28" y="62" width="804" height="20" rx="10"/></clipPath></defs>
  <rect width="${W}" height="${H}" rx="20" fill="${t.tarjeta}" stroke="${t.linea}" stroke-width="1"/>
  <text x="28" y="44" font-family="${FUENTE}" font-size="20" font-weight="700" fill="${t.tinta}">Lenguajes</text>
  <text x="${W - 28}" y="44" text-anchor="end" font-family="${FUENTE}" font-size="12" font-weight="500" fill="${t.tenue}">porcentaje por bytes</text>
  <rect x="28" y="62" width="804" height="20" rx="10" fill="${t.fondo}" stroke="${t.linea}" stroke-width="1"/>
${top.length ? `  <g clip-path="url(#barra)">${segmentos}</g>` : `  <text x="${W / 2}" y="77" text-anchor="middle" font-family="${FUENTE}" font-size="12" font-weight="500" fill="${t.tenue}">Sin lenguajes detectados</text>`}
${leyenda}
  <line x1="28" y1="${122 + Math.max(maxFilas, 1) * 28 - 12}" x2="${W - 28}" y2="${122 + Math.max(maxFilas, 1) * 28 - 12}" stroke="${t.linea}" stroke-width="1"/>
  <text x="${W / 2}" y="${H - 16}" text-anchor="middle" font-family="${FUENTE}" font-size="12" font-weight="500" fill="${t.tenue}">SORENA · lenguajes por extensión de archivo</text>
</svg>
`;
}

export function svgSeparador(t) {
  const W = 900, H = 24;
  const alt = 'Separador: línea fina con tres puntos de color.';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="titulo">
  <title id="titulo">${alt}</title>
  <line x1="24" y1="12" x2="876" y2="12" stroke="${t.linea}" stroke-width="1"/>
  <circle cx="430" cy="12" r="4" fill="${color(t.acentos, 0)}"/>
  <circle cx="450" cy="12" r="4" fill="${color(t.acentos, 1)}"/>
  <circle cx="470" cy="12" r="4" fill="${color(t.acentos, 2)}"/>
</svg>
`;
}

export function altCabecera(titulo, subtitulo) {
  const t = String(titulo || '').trim();
  const s = String(subtitulo || '').trim();
  return `Cabecera de sección: ${t || 'sin título'}${s ? `. ${s}` : ''}`;
}

export function svgCabecera(titulo, subtitulo, t) {
  const W = 1200, H = 180;
  const tituloTexto = recortar(titulo || 'Sección', 52);
  const subTexto = recortar(subtitulo || '', 108);
  const alt = altCabecera(tituloTexto, subTexto);
  const yTitulo = subTexto ? 96 : 108;
  const ySub = 134;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="titulo">
  <title id="titulo">${XML(alt)}</title>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="24" fill="${t.tarjeta}" stroke="${t.linea}"/>
  <circle cx="52" cy="44" r="5" fill="${color(t.acentos, 0)}"/>
  <circle cx="68" cy="44" r="5" fill="${color(t.acentos, 1)}"/>
  <circle cx="84" cy="44" r="5" fill="${color(t.acentos, 2)}"/>
  <text x="52" y="${yTitulo}" font-family="${FUENTE}" font-size="44" font-weight="700" fill="${t.tinta}">${XML(tituloTexto)}</text>
${subTexto ? `  <text x="52" y="${ySub}" font-family="${FUENTE}" font-size="20" font-weight="400" fill="${t.tenue}">${XML(subTexto)}</text>\n` : ''}  <line x1="52" y1="${H - 22}" x2="${W - 52}" y2="${H - 22}" stroke="${t.linea}" stroke-width="1"/>
</svg>
`;
}

function badge(clave, etiqueta, valor, t) {
  const w1 = Math.ceil(etiqueta.length * 7.2) + 20;
  const w2 = Math.ceil(String(valor).length * 7.4) + 20;
  const W = w1 + w2, H = 28;
  const alt = `Insignia: ${etiqueta} ${valor}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="titulo">
  <title id="titulo">${XML(alt)}</title>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="6" fill="${t.tarjeta}" stroke="${t.linea}"/>
  <path d="M6 0.5 H${w1} V27.5 H6 A5.5 5.5 0 0 1 0.5 22 V6 A5.5 5.5 0 0 1 6 0.5 Z" fill="${t.tinta}"/>
  <text x="${w1 / 2}" y="18.2" text-anchor="middle" font-family="${FUENTE}" font-size="11" font-weight="700" fill="${t.fondo}">${XML(etiqueta)}</text>
  <text x="${w1 + w2 / 2}" y="18.2" text-anchor="middle" font-family="${FUENTE}" font-size="11" font-weight="600" fill="${t.tinta}">${XML(valor)}</text>
</svg>
`;
  return { clave, etiqueta, valor, alt, svg };
}

export function svgInsignias(stats, t) {
  const lista = [
    { clave: 'archivos', etiqueta: 'archivos', valor: formatoNumero(stats.archivos.total) },
    { clave: 'lineas', etiqueta: 'líneas', valor: formatoNumero(stats.lineas.codigo) },
    { clave: 'lenguajes', etiqueta: 'lenguajes', valor: formatoNumero(stats.lenguajes.length) },
    { clave: 'pruebas', etiqueta: 'pruebas', valor: formatoNumero(stats.pruebas.casos) },
  ];
  if (stats.proyecto.version) lista.push({ clave: 'version', etiqueta: 'versión', valor: formatoVersion(stats.proyecto.version) });
  if (stats.proyecto.licencia) lista.push({ clave: 'licencia', etiqueta: 'licencia', valor: recortar(stats.proyecto.licencia, 18) });
  return lista.map(b => badge(b.clave, b.etiqueta, b.valor, t));
}
