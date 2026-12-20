# Auditoría de README

Revisa un README sin modificarlo y devuelve una puntuación de 0 a 100 con hallazgos accionables. Sin dependencias, sin red y determinista. Se inspira en la idea de auditar la portada de un repositorio antes de rediseñarla: primero se mide, después se toca.

Estado: **implementada v0.1** (2026-12-20).

## Uso

```bash
node tools/auditor/auditar.mjs <ruta-del-proyecto>
node tools/auditor/auditar.mjs . --json
node tools/auditor/auditar.mjs . --markdown > auditoria.md
node tools/auditor/auditar.mjs . --minimo 70
```

| Opción | Para qué |
|---|---|
| `--readme <archivo>` | Auditar otro Markdown (default `README.md`) |
| `--json` | Salida JSON con puntuación, categorías y hallazgos |
| `--markdown` | Informe Markdown |
| `--minimo <n>` | Código de salida 1 si la puntuación queda por debajo de `n` |
| `--help` | Ayuda |

La auditoría también vive en la vista previa: el panel **Auditoría** y el endpoint `/api/auditoria` devuelven el mismo informe.

## Qué mide

| Categoría | Peso | Comprueba |
|---|---|---|
| `claridad` | 25 | Título concreto, párrafo de valor en la primera pantalla, primera frase no genérica |
| `prueba` | 20 | Una imagen, salida o demo antes de la instalación; afirmaciones respaldadas por cifras, enlaces o código; primer comando visible |
| `estructura` | 20 | Un solo H1, sin saltos de nivel, orden valor → prueba → mecanismo → uso → detalle, sin cabeceras genéricas, bloques con lenguaje |
| `accesibilidad` | 15 | Imágenes con `alt`, SVG con `<title>`, texto SVG de al menos 18 unidades |
| `portabilidad` | 10 | Sin rutas absolutas ni HTML que GitHub sanea, imágenes externas declaradas, peso de imágenes y SVG |
| `higiene` | 10 | Sin marcadores pendientes, licencia visible, sin muro de insignias |

Niveles: **excelente** (85+), **buena** (70–84), **mejorable** (50–69), **floja** (<50). Un README vacío o de menos de cinco líneas útiles se limita a 20 puntos.

Cada hallazgo lleva `codigo`, `categoria`, `severidad` (`alta`, `media`, `baja`), `mensaje`, `sugerencia`, `puntos`, `linea` y, si aplica, `archivo`. Los problemas de rutas y `alt` provienen del extractor, que ya analiza el README; no se duplican reglas.

## Reglas de los SVG referenciados

Para cada SVG enlazado desde el README (máximo 20) se comprueba:

- `viewBox` presente y ancho de referencia de al menos 600 unidades.
- `<title>` accesible y sin `script`, `foreignObject`, eventos ni `javascript:`.
- Tamaño de texto: aviso por debajo de 18 unidades (el criterio de diseño es 20 para texto esencial sobre 900 px de ancho).
- Animación SMIL (`animate`, `animateTransform`, `set`) declarada como no verificada.
- Peso mayor de 1 MB o raster incrustado grande.

Estas comprobaciones son estáticas: no renderizan el SVG ni sustituyen la vista previa.

## Pruebas

```bash
node --test tests/auditor/auditor.test.mjs
```

Cubren un README bueno, uno con problemas de cada categoría, SVG con y sin defectos, texto suelto, determinismo, informe Markdown y CLI (ayuda, JSON, `--minimo`, errores).

## Archivos

```text
tools/auditor/auditar.mjs   análisis, puntuación, informe y CLI
tests/auditor/              pruebas del auditor
```
