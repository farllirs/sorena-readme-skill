# Activos generados y estadísticas

Subsistema de SORENA para contar un proyecto y generar **activos visuales propios** (tarjetas, barras, insignias, separadores, portada y animación) en una **carpeta dedicada**, con manifiesto de hashes y guía de uso. Sin dependencias.

Estado: **implementado v1.0** (2026-12-20). Las recetas nativas son SVG estático; la portada y la animación usan el **motor de renderizado del titular** (Minasuki Render u otro que cumpla la interfaz de abajo). La animación dentro de un README de GitHub sigue **sin verificar** (tarea E).

## Qué produce

```text
<proyecto>/
└── assets/                     carpeta dedicada (configurable con --out)
    ├── stats-claro.svg         tarjeta de cifras del proyecto
    ├── stats-oscuro.svg
    ├── lenguajes-claro.svg     barra apilada por bytes + leyenda
    ├── lenguajes-oscuro.svg
    ├── badge-lineas-claro.svg  insignias individuales (una por cifra)
    ├── badge-lineas-oscuro.svg
    ├── separador-claro.svg
    ├── separador-oscuro.svg
    ├── cabecera-claro.svg     cabecera de sección con título y subtítulo
    ├── cabecera-oscuro.svg
    ├── hero-claro.png          portada rasterizada por el motor
    ├── hero-oscuro.png
    ├── animacion-claro.gif     animación rasterizada por el motor
    ├── animacion-oscuro.gif
    ├── activos.json            manifiesto: receta, tema, hash, tamaño, alt, fidelidad
    └── activos.md              guía: tabla de archivos y fragmentos listos para el README
```

Cada activo es un archivo **individual e independiente**; el README los enlaza por ruta relativa. Nada se guarda fuera de la carpeta de salida.

## Uso rápido

```bash
# 1) Solo contar (solo lectura; salida JSON por pantalla o con --out)
node tools/activos/estadisticas.mjs <ruta-del-proyecto> --json

# 2) Generar activos en la carpeta dedicada (por defecto <ruta>/assets)
node tools/activos/generar.mjs <ruta-del-proyecto> --out <ruta>/assets

# 3) Comprobar que los archivos siguen coincidiendo con su manifiesto
node tools/activos/verificar.mjs <ruta>/assets

# 4) Pruebas del subsistema
node --test tests/activos/activos.test.mjs
```

`generar.mjs` sin `--recetas` intenta **todas** las recetas: si no encuentra motor, genera las nativas y avisa de que omitió `hero` y `animacion`. Con `--recetas` se pide una lista exacta (`stats,lenguajes,insignias,separador,cabecera,hero,animacion`).

## Recetas

| Receta | Tipo | Formatos | Qué es | Fidelidad declarada |
|---|---|---|---|---|
| `stats` | nativa | `svg` | Tarjeta con nombre, versión, licencia, descripción y cuatro cifras | `documentada` (SVG estático en `<img>`) |
| `lenguajes` | nativa | `svg` | Barra apilada por bytes y leyenda de los seis lenguajes principales | `documentada` |
| `insignias` | nativa | `svg` | Píldoras individuales: archivos, líneas, lenguajes, pruebas, versión y licencia | `documentada` |
| `separador` | nativa | `svg` | Línea fina con los tres acentos de la paleta | `documentada` |
| `cabecera` | nativa | `svg` | Cabecera de sección de 1200×180 unidades: título (`--titulo`) y subtítulo (`--subtitulo`) sobre la paleta | `documentada` |
| `hero` | motor | `png`, `webp`, `jpeg` | Portada grande: nombre, propósito y cifras; la genera el motor | `documentada` |
| `animacion` | motor | `gif`, `apng`, `svg-animado` | Banner con puntos que palpitan y cifras | `sin verificar` en README de GitHub |
| `personalizado` | motor | `png`, `webp`, `jpeg`, `gif`, `apng`, `svg-animado` | Plantilla HTML propia con `--html` | `sin verificar` si es animada |

Las recetas nativas son **deterministas**: mismo proyecto, misma paleta y misma fecha dan el mismo archivo byte a byte. La fecha del manifiesto se fija con `--fecha AAAA-MM-DD`.

### Opciones de `generar.mjs`

```text
--out <carpeta>         Destino (por defecto <ruta>/assets)
--recetas <lista>       todas (default) o lista separada por comas
--temas <lista>         claro, oscuro o claro,oscuro (default ambos)
--paleta <nombre>       Paleta de tools/activos/temas.json (default sorena)
--tokens <archivo>      Paleta propia: { claro:{...}, oscuro:{...} } o { temas:{...} }
--motor <ruta|paquete>  Motor de renderizado (si se omite, detección automática)
--formato <fmt>         Formato de portada o de --html: png (default), webp, jpeg; para --html también gif, apng, svg-animado
--anim <fmt>            Animación: gif (default), apng, svg-animado
--fps <n> --duracion <s>  Parámetros de animación (10, 2.4)
--html <archivo>        Plantilla HTML propia para renderizar con el motor
--titulo "texto"       Título de la receta cabecera (default: nombre del proyecto)
--subtitulo "texto"    Subtítulo de la receta cabecera (default: descripción del proyecto)
--ancho <px> --alto <px|auto> --alt "texto"  Medidas y alt de --html
--fecha AAAA-MM-DD      Fecha del manifiesto
--forzar                Sobrescribir archivos que no figuran en activos.json
```

### Paleta propia

Cada tema define los roles `fondo`, `tarjeta`, `linea`, `tinta`, `tenue`, `acentos` (lista, tres para la marca) y `grafica` (lista, cinco para datos). La paleta incluida es `sorena` (`tools/activos/temas.json`); los contrastes mínimos (texto 7:1 en tinta, 4.5:1 en tenue; gráficas 3:1 sobre fondo y 4.5:1 sobre tarjeta) los comprueba `tests/activos/activos.test.mjs`.

## Motor de renderizado

El adaptador es `tools/activos/motor.mjs`. La interfaz confirmada del motor es:

```js
// Módulo ESM o paquete. Devuelve Buffer (raster/animado) o string (svg).
render(html, { width, height, format, background })            // PNG, JPEG, WebP, SVG
renderAnimation(html, { width, height, format, background, fps, duration, loop })  // GIF, APNG
```

- **Detección automática** (en orden): `--motor`, `SORENA_MOTOR`, `MINASUKI_RENDER_PATH`, el paquete `minasuki-render`, `$HOME/Minasuki Render`, `~/Minasuki Render`, `~/Minasuki Render Web`. Una ruta puede ser la carpeta (lee su `package.json`/`exports`) o un archivo `.js`/`.mjs`.
- **Motor probado:** Minasuki Render `1.2.0` (`~/Minasuki Render`), el 2026-12-20: renderizó una portada PNG 1200×420 y un GIF 960×260 a 10 fps con `render()` y `renderAnimation()`, con flexbox, gradientes y animaciones CSS de `@keyframes`. La prueba de integración es *condicional*: si el motor no está instalado, se omite.
- **Otro motor:** sirve cualquier módulo con `render`; para animación, además `renderAnimation`. Si falta `renderAnimation` y se pide una animación, el adaptador lo dice y no continúa. El adaptador no activa `allowNetwork`.

## Estadísticas contadas

`estadisticas.mjs` cuenta sin modificar nada:

- Archivos y bytes totales, con carpetas ignoradas (`.git`, `node_modules`, `dist`, `build`, `coverage`, `sorena-output`…), secretos omitidos (`.env`, claves…) y enlaces simbólicos no seguidos.
- Líneas de **código**, **documentación** (Markdown, texto, XML) y **datos** (JSON, YAML, TOML) de archivos de hasta 512 kB.
- Lenguajes por extensión: solo lenguajes de código o marcado (sin Markdown, JSON, YAML, TOML, XML ni texto); porcentaje por bytes.
- Archivos de prueba (`*.test.*`, `*.spec.*`, `test_*.py`, `*_test.go`, `Test.java`) y casos detectados (`test(`, `it(` y homólogos).
- README de la raíz (líneas, palabras, secciones, imágenes, enlaces), dependencias de `package.json` y commits del repositorio git si `.git` tiene historial.
- Manifiesto del proyecto: `package.json`, `pyproject.toml` (secciones `[project]` o `[tool.poetry]`) o `Cargo.toml` (`[package]`) para nombre, versión, descripción, licencia, repositorio y dependencias. Si no hay ninguno, esos datos quedan en `null` y no se inventan.

Las cifras son una **foto del momento**: no son en vivo. Para actualizarlas se regeneran los activos.

## Procedencia y cuidado

- Los activos generados **no son arte original** ni sustituyen las imágenes de la persona. El manifiesto y la guía lo declaran.
- No los edites a mano: regenéralos. `verificar.mjs` compara `sha256` y avisa de cambios, ausencias y archivos de imagen sin registrar.
- `generar.mjs` no sobrescribe un archivo existente que no figure en `activos.json` salvo con `--forzar`; la guía `activos.md` y el manifiesto se regeneran.
- El manifiesto registra cada archivo (ruta, receta, formato, tema, medidas, bytes, `sha256`, alt, fidelidad, motor). Una carpeta con `activos.json` la verifica `tools/activos/verificar.mjs`; `tools/recursos/verificar.mjs` no la mezcla con el registro de imágenes de la persona.
- No se añaden, quitan ni reescriben metadatos de procedencia (C2PA u otros) de ningún archivo.
- No se generan imágenes de la persona; las plantillas usan texto, cifras y geometría. El guiño SORENA sigue las reglas de `references/marca-y-personajes.md`.

## Fragmentos para el README

`activos.md` trae los fragmentos listos: `<picture>` con fuente clara y oscura (`prefers-color-scheme`) para tarjetas, barras, portada y separadores; `<img>` por insignia; y `![alt](ruta)` para animaciones, marcadas como **sin verificar** hasta la tarea E. El modo `--html` se enlaza con `![alt](ruta)`.

## Pruebas

```bash
node --test tests/activos/activos.test.mjs
node --test tests/*/*.test.mjs
```

Cubren estadísticas, SVG nativo y escapado, contraste de paletas, paleta propia, plantillas HTML, protección de archivos, manifiesto, verificador y el adaptador del motor con un motor simulado, más la integración real condicional con Minasuki Render.

## Límites conocidos

- La animación (GIF, APNG o SVG animado) dentro de un README de GitHub no está verificada; no se promete.
- `lenguajes` no es un gráfico en vivo ni una insignia de servicio externo; refleja lo contado al generar.
- Los SVG nativos usan pila de fuentes del sistema (`Inter, Segoe UI, system-ui, …`); el motor de Minasuki Render tiene Inter local.
