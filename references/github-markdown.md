# Funciones de Markdown en GitHub — matriz de compatibilidad

Consultada el 2026-12-19 en la documentación oficial de GitHub. **No se probó en un repositorio real**: ninguna fila significa "comprobado visualmente en GitHub".

## Etiquetas

- **Documentado**: aparece en GitHub Docs.
- **Tercero**: lo afirman proyectos de terceros; GitHub no lo documenta.
- **Sin verificar**: no se comprobó en esta sesión.

## Texto y estructura

| Función | Estado | Notas para el diseño |
|---|---|---|
| Encabezados `#` a `######` | Documentado | Con dos o más encabezados GitHub genera el índice del menú "Outline". |
| Anclas de sección | Documentado | Minúsculas, espacios a guiones, puntuación fuera; duplicados reciben `-1`, `-2`. Si cambias un encabezado, cambian los enlaces. |
| Ancla propia `<a name="x"></a>` | Documentado | No aparece en el índice. Usa prefijo único. |
| Negrita, cursiva, tachado, `<sub>`, `<sup>`, `<ins>` | Documentado | `<ins>` es el subrayado. |
| Citas `>` | Documentado | Base de las alertas. |
| Código en línea y bloques con ``` | Documentado | Resaltado según el lenguaje indicado. |
| Saltos de línea en `.md` | Documentado | Un salto simple **no** separa líneas: usa dos espacios, `\` o `<br/>`. |
| Listas, anidadas y tareas `- [x]` | Documentado | Para anidar, alinea con el primer carácter del texto del ítem. |
| Tablas GFM con `\|` | Documentado | La fila de separación define la alineación. |
| Pie de nota `[^1]` | Documentado | Se dibuja al final; no funciona en wikis. |
| Emoji `:codigo:` | Documentado | Existen en README; úsalos como contenido, no como adorno de encabezados. |
| Comentarios `<!-- -->` | Documentado | Ocultan contenido del render. Útiles para notas del agente. |
| Escape con `\` | Documentado | |
| `<kbd>` | Sin verificar | Aparece en los ejemplos de la propia documentación, pero no se confirmó su lista de HTML permitido. |
| Matemáticas `$...$` | Sin verificar | Una referencia lo usa; no se comprobó en la documentación. |

## Enlaces e imágenes

| Función | Estado | Notas |
|---|---|---|
| Enlaces e imágenes relativos | Documentado | GitHub ajusta la ruta según la rama. Preferirlos a URLs absolutas. `/` parte de la raíz del repo. |
| Texto del enlace en una sola línea | Documentado | Un salto de línea dentro de `[texto]` rompe el enlace. |
| Imagen `![alt](ruta)` | Documentado | El alt es obligatorio para nosotros. |
| `<picture>` | Documentado | GitHub lo declara soportado. |
| `<source media="(prefers-color-scheme: dark\|light)">` | Documentado | Método vigente para imágenes por tema. El método antiguo con `#gh-dark-mode-only` figura como reemplazado; el texto recuperado se cortó, **re-verificar** antes de citarlo. |
| Imagen de respaldo en `<picture>` | Inferido del estándar HTML | Un cliente que no entiende el `media` muestra el `<img src>`. Diseña ese respaldo para que sea legible en ambos temas. |
| Colores en línea (`#0969DA` con círculo) | Documentado, **no aplica a README** | La documentación limita la vista de color a incidencias, PR y discusiones. |

## Bloques interactivos

| Función | Estado | Notas |
|---|---|---|
| `<details>` / `<summary>` | Documentado | Atributo `open` para abrirlo. Deja una línea en blanco tras `</summary>` para que el Markdown interior se interprete. |
| Alertas `> [!NOTE]`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION` | Documentado | La guía oficial pide una o dos por documento, no seguidas y sin anidar. |
| Mermaid ```` ```mermaid ```` | Documentado | Versión de Mermaid comprobable con el diagrama `info`. Plugins de terceros pueden dar errores. |
| ```` ```geojson ````, ```` ```topojson ```` | Documentado | Mapas dentro del Markdown. |
| ```` ```stl ```` (STL ASCII) | Documentado | Modelo 3D interactivo. |

## Perfil personal

| Regla | Estado |
|---|---|
| El repo se llama igual que el usuario, es público y tiene `README.md` con contenido en la raíz | Documentado |
| Se quita si el README queda vacío, el repo pasa a privado o cambia el nombre | Documentado |
| Repos públicos con el nombre del usuario creados antes de julio de 2020 requieren "Compartir en el perfil" | Documentado |
| No disponible para cuentas de usuario administradas | Documentado |

## SVG y servicios externos

Ver `svg-en-github.md`. Resumen: el soporte de animación y de `<style>` dentro de SVG es **Tercero y contradictorio**; hasta probarlo, el Skill usa SVG estático.

## Pendiente de verificar con una prueba real

1. Lista exacta de HTML y atributos permitidos (`align`, `width`, `<kbd>`, `<img>` con enlaces).
2. Ancho máximo del contenido del README en escritorio y móvil.
3. Matemáticas.
4. Qué ocurre con un SVG con `<style>`, con SMIL y con fuentes web dentro de `<img>`.
5. Comportamiento de `<picture>` en la app móvil de GitHub y en vistas externas (npm, paquetes).

Método: repositorio de prueba con un `README.md` mínimo por función y capturas con fecha.
