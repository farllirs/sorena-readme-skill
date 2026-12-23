// Base para React (Vite) y Next (exportación estática). Los efectos se cargan desde public/ tras montar.
export const VERSIONES = { react: '19.3.1', next: '16.5.1', vite: '8.4.1', plugin: '6.3.1' };
const componente = (cuerpo, scripts) => `import { useEffect } from 'react';

const cuerpo = ${JSON.stringify(cuerpo)};
const efectos = ${JSON.stringify(scripts)};

export default function Pagina() {
  useEffect(() => {
    for (const e of efectos) {
      if (document.querySelector(\`script[data-efecto="\${e}"]\`)) continue;
      const s = document.createElement('script'); s.src = \`./\${e}.js\`; s.dataset.efecto = e; document.body.append(s);
    }
  }, []);
  // El marcado lo genera SORENA; al añadir contenido de usuarios, convertirlo en componentes JSX.
  return <div dangerouslySetInnerHTML={{ __html: cuerpo }} />;
}
`;
export function marco(tec, { titulo, cuerpo, css, scripts }) {
  const react = { react: VERSIONES.react, 'react-dom': VERSIONES.react };
  const pkg = x => JSON.stringify({ private: true, type: 'module', ...x }, null, 2) + '\n';
  if (tec === 'react') return {
    'package.json': pkg({ scripts: { dev: 'vite', build: 'vite build' }, dependencies: react, devDependencies: { vite: VERSIONES.vite, '@vitejs/plugin-react': VERSIONES.plugin } }),
    'vite.config.js': "import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nexport default defineConfig({ base: './', plugins: [react()] });\n",
    'index.html': `<!doctype html>\n<html lang="es">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titulo}</title></head>\n<body><div id="raiz"></div><script type="module" src="/src/main.jsx"></script></body>\n</html>\n`,
    'src/main.jsx': "import { createRoot } from 'react-dom/client';\nimport Pagina from './Pagina.jsx';\nimport './estilos.css';\ncreateRoot(document.getElementById('raiz')).render(<Pagina />);\n",
    'src/Pagina.jsx': componente(cuerpo, scripts), 'src/estilos.css': css,
  };
  return {
    'package.json': pkg({ scripts: { dev: 'next dev', build: 'next build' }, dependencies: { next: VERSIONES.next, ...react } }),
    'next.config.mjs': "export default { output: 'export' };\n",
    'app/layout.jsx': `import './estilos.css';\nexport const metadata = { title: ${JSON.stringify(titulo.replace(/&(amp|lt|gt|quot);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"' }[e])))} };\nexport default function Layout({ children }) {\n  return <html lang="es"><body>{children}</body></html>;\n}\n`,
    'app/page.jsx': "'use client';\n" + componente(cuerpo, scripts), 'app/estilos.css': css,
  };
}
