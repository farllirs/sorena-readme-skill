# Vista previa estilo GitHub

Página local que muestra un `README.md` donde GitHub lo muestra —panel de repositorio o de perfil— y **declara en cada función su nivel de evidencia**. Sin dependencias, sin red, solo lectura.

Estado: **implementada v1.0** (2026-12-20), sin dependencias, solo lectura. Es una aproximación declarada al render, no una copia pixel-perfect de GitHub.

## Arrancar

```bash
node tools/preview/serve.mjs <ruta-del-proyecto>
```

Ejemplo sobre este mismo repositorio:

```bash
node tools/preview/serve.mjs . --puerto 4173
```

Abre `http://127.0.0.1:4173`. Solo escucha en `127.0.0.1`.

### Opciones

```text
node tools/preview/serve.mjs <ruta> [--readme README.md] [--vista repo|perfil]
     [--tema claro|oscuro] [--puerto 4173] [--usuario nombre]
     [--motor auto|ruta|paquete|ninguno]
```

| Opción | Para qué |
|---|---|
| `--readme` | Otro archivo Markdown del proyecto |
| `--vista` | Vista inicial: repositorio o perfil |
| `--tema` | Tema inicial; también se cambia en la página |
| `--puerto` | Puerto local (por defecto 4173) |
| `--usuario` | Nombre que se muestra en la cabecera y en el perfil |
| `--motor` | Detección de Minasuki Render: `auto` (por defecto), ruta, paquete o `ninguno` |

## Qué muestra

- **Vista repositorio:** cabecera con `usuario/proyecto`, etiqueta Public, pestañas inactivas, rama simulada, tabla de archivos de la raíz (carpetas primero) y el README con los conmutadores **Outline** y **Code**.
- **Marca y versión del proyecto:** si el extractor encuentra un icono o logotipo propio en el proyecto, la cabecera lo muestra tal cual (`/api/datos` → `marca`); si no hay, usa el icono provisional. La versión del proyecto (`package.json`, `pyproject.toml` o `Cargo.toml`) aparece como etiqueta junto al nombre; la versión de la propia vista previa va en la barra superior.
- **Vista perfil:** barra lateral con avatar genérico (iniciales, nunca una foto real), nombre y bio de demostración, y el README en su posición de perfil.
- **Tema claro/oscuro:** el `<picture>` se resuelve **en el servidor** según el tema, igual que la preferencia del sistema en GitHub.
- **Ancho:** escritorio o móvil simulado (375 px). El ancho real de GitHub no está medido; es una referencia.
- **Panel de fidelidad:** cada función que usa el README con su etiqueta (`documentada`, `tercero`, `sin verificar`, `no emulado`, `obsoleta`), más los problemas que detecta el extractor (imagen o enlace roto, sin alt, ancla no encontrada) y los avisos del render (HTML eliminado, `style`, `javascript:`).
- **Panel de auditoría:** puntuación de 0 a 100, nivel, notas por categoría y hasta ocho hallazgos con severidad y línea (`tools/auditor/`). El endpoint `/api/auditoria` devuelve el mismo informe en JSON.
- **Búsqueda:** caja en la barra superior (atajo `/`); busca sin distinguir acentos en encabezados y líneas del README, nombres de archivos y hallazgos de la auditoría. Los resultados saltan al encabezado, abren la vista Código o el panel de auditoría. Endpoint: `/api/buscar?q=…` (1 a 120 caracteres).
- **Enlaces:** muestra los enlaces derivados del manifiesto (`package.json`, `pyproject.toml` o `Cargo.toml`): repositorio, última versión, publicaciones, incidencias y sitio web. La etiqueta de versión de la cabecera enlaza a la versión publicada. Endpoints: `/api/enlaces` y `/api/datos` → `enlaces`.
- **Motor y sugerencias:** detecta Minasuki Render (`--motor`) y propone comandos para tarjetas nativas, portada, animación o plantilla HTML propia; permite copiar el comando. No genera nada desde la página: sigue siendo solo lectura. Endpoint: `/api/motor`.
- **Recarga:** si cambia el `README.md`, la página lo detecta y vuelve a pintar.

## Qué reproduce

Markdown tipo GFM: encabezados con ancla y duplicados `-1`, `-2`; énfasis; citas; alertas `[!NOTE]`…; listas y tareas; tablas con alineación; código en bloque e inline; pies de nota; `<details>`; `<picture>` por tema; rutas relativas y de raíz; comentarios ocultos; saneado de HTML.

## Qué no reproduce (y lo dice)

| Función | Trato |
|---|---|
| Resaltado de código por lenguaje | Sin colores |
| Mermaid, GeoJSON/TopoJSON, STL | Bloque de código y etiqueta de no emulado |
| Emoji `:codigo:` | Se muestra el código, sin convertir |
| Matemáticas `$...$` | Sin render; marcado sin verificar |
| HTML permitido | Lista blanca aproximada, sin verificar contra GitHub |
| `width` y `align` | Se aceptan, sin verificar |
| `<style>`, `<script>`, `style=""` | Se eliminan y se avisa |
| Animación SVG | No se evalúa |

## Seguridad

- Escucha solo en `127.0.0.1`.
- Sirve únicamente archivos dentro de la raíz del proyecto; bloquea `..`, rutas absolutas, enlaces simbólicos que salgan y `.git/`.
- No sirve archivos secretos (la misma lista del extractor: `.env`, claves, credenciales).
- Solo lectura: `GET` y `HEAD`; cualquier otro método responde 405.
- El saneado se aplica antes de insertar el HTML en la página: elimina `script`, `style`, manejadores `on*`, URLs `javascript:`/`vbscript:`/`data:` no seguras (solo permite imágenes raster `data:`), SVG con eventos y `<iframe>`.
- La página se sirve con `Content-Security-Policy` estricta (`default-src 'none'`, `script-src 'self'`, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff` y `Cache-Control: no-store`.
- Solo se sirven los estáticos de interfaz de la lista blanca (`/ui/estilos.css`, `/ui/app.js`).

## Pruebas

```bash
node --test tests/preview/preview.test.mjs
```

Cubren render de cada función, `<picture>` por tema, saneado y URLs peligrosas, casos límite de Markdown, coherencia de la interfaz (HTML, CSS, JS e ids), coherencia de `fidelidad.json` con `references/github-markdown.md`, enlaces derivados del manifiesto, búsqueda sin acentos con ámbitos y límites, sugerencias del motor, bloqueo de traversal, secretos y enlaces simbólicos, solo lectura, cabeceras de seguridad, `HEAD`, marca y versión detectadas, ausencia de README, errores de CLI y estado del servidor.

## Archivos

```text
serve.mjs       servidor local y CLI
render.mjs      Markdown → HTML, saneado y detección de funciones
buscar.mjs      búsqueda local en README, archivos y auditoría
sugerencias.mjs sugerencias de activos según el motor detectado
fidelidad.json  función → estado → fila de la matriz de referencias
ui/             página, estilos y script de la interfaz
SPEC.md         especificación y decisiones
```
