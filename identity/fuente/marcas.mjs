// Genera los recursos individuales de cada icono (para usarlos como "guiño" en un README).
// Entrada: identity/iconos/originales (claro) e identity/iconos/dark (tono alternativo). No modifica los originales.
// Uso: node marcas.mjs     (rutas configurables con MR_ROOT para resvg y REPO para este repositorio)
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.env.MR_ROOT || '/home/claude/work/minasuki-render-1.1.1';
const REPO = process.env.REPO || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const { Resvg, initWasm } = await import('@resvg/resvg-wasm');
await initWasm(fs.readFileSync(ROOT + '/node_modules/@resvg/resvg-wasm/index_bg.wasm'));
const ICONOS = { soi: 'soi-blue', rena: 'rena-red', nagi: 'nagi-amber' };
const W = 128;
for (const [id, base] of Object.entries(ICONOS)) {
  for (const [tema, ruta] of [['light', `iconos/originales/${base}.svg`], ['dark', `iconos/dark/${base}-dark.svg`]]) {
    const svg = fs.readFileSync(path.join(REPO, 'identity', ruta), 'utf8');
    fs.writeFileSync(path.join(REPO, 'identity/marca/svg', `${id}-${tema}.svg`), svg);
    const png = new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng(); // fondo transparente
    fs.writeFileSync(path.join(REPO, 'identity/marca/png', `${id}-${tema}-${W}.png`), png);
  }
}
console.log('marcas generadas');
