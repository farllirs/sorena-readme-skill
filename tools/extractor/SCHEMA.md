# Formato de salida del extractor (esquema 1)

## Dato con evidencia

Casi todo valor extraído usa esta forma:

```json
{ "valor": "minasuki-render", "estado": "observado", "fuente": "package.json:2", "razon": "opcional" }
```

| `estado` | Significado |
|---|---|
| `observado` | Está escrito en un archivo; `fuente` indica archivo y línea cuando es posible |
| `inferido` | Deducción de una regla explícita; `razon` dice cuál |
| `desconocido` | No se pudo determinar; suele acompañarse de una pregunta |

## `project-brief.json`

| Clave | Contenido |
|---|---|
| `extractor` | versión y número de esquema |
| `proyecto` | nombre de la carpeta |
| `identidad` | `nombre`, `descripcion`, `version`, `licencia`, `autoria`, `repositorio`, `web` (según existan) |
| `proposito` | primer párrafo útil del README o, si falta, la descripción del manifiesto |
| `tipoDeProyecto` | `dominante` y `candidatos`, siempre `inferido` con su razón |
| `uso` | `scripts`, `bin`, `entrada`, `instalar` (inferido), `variablesDeEntorno` (solo nombres) |
| `tecnologia` | `lenguajes` (por número de archivos), `manifiestos`, `dependencias`, `runtime` |
| `estructura` | roles de carpetas de primer nivel, entradas, conteos |
| `documentacion` | README, `analisisReadme`, carpeta `docs`, changelog, contribución, seguridad, licencia |
| `automatizacion` | flujos de GitHub Actions, Dockerfile, plantillas de incidencias, Dependabot |
| `recursosVisuales` | imágenes del proyecto con su tamaño y `marca`: icono, logo y banner detectados (`estado: observado`, ruta, formato, bytes, razón y fuente) |
| `preguntas` | datos que solo la persona puede dar (siempre incluye el público objetivo) |
| `omitidos` | lo que no se leyó y por qué (`.gitignore`, carpetas por defecto, seguridad, tamaño, límite) |

### `documentacion.analisisReadme`

Encabezados con línea, imágenes (ruta, alt), número de enlaces relativos e insignias, uso de `<picture>` y sus fuentes por tema, bloques de código y lenguajes, alertas, plegables, diagramas Mermaid y una lista `problemas` ordenada por línea:

| `tipo` | Cuándo |
|---|---|
| `imagen-rota`, `enlace-roto` | la ruta relativa no existe (incluye el `srcset` de `<source>`) |
| `imagen-fuera-del-proyecto`, `enlace-fuera-del-proyecto` | la ruta sale de la raíz |
| `imagen-sin-alt` | falta el texto alternativo |
| `imagen-sin-ruta` | `<img>` sin `src` |
| `ancla-no-encontrada` | `#ancla` que no coincide con ningún encabezado ni ancla propia |

El código dentro de bloques y de código en línea se ignora.

## `structure.json`

Árbol anidado hasta `--depth` niveles. Cada nodo: `nombre`, `tipo` (`carpeta` o `archivo`), `tamano` (archivos), `hijos`, `masNiveles` (elementos más profundos no listados) y `omitido` (`seguridad`). Los archivos omitidos por seguridad se nombran, pero **no se lee su contenido**.

## Garantías

Determinista (sin marcas de tiempo, orden fijo) y solo lectura.
