# Dirección visual para README

El diseño existe para orientar y dar identidad, no para decorar. Cada recurso responde a una pregunta: ¿qué entiende la persona lectora gracias a esto?

## 1. Brief visual (salida de la fase 3)

Un documento corto antes de producir nada:

- **Identidad de partida:** arte, paleta o tipografía que ya existan (se conservan). El extractor propone en `recursosVisuales.marca` el icono, logotipo y banner hallados en el proyecto (campos `icon`/`logo`/`favicon` de `package.json`, `icons` del manifiesto web, nombres como `logo`, `icono`, `brand`, `favicon` y carpetas de marca o iconos), con ruta, formato, tamaño, razón y fuente. Es una observación: si encaja, se reutiliza tal cual; si el agente elige otro, lo justifica. Los activos generados (`assets/activos.json`) no cuentan como marca original.
- **Tono:** adjetivos concretos y referencias.
- **Recursos justificados:** lista de piezas (banner, separadores, diagrama, tarjetas) y qué aporta cada una.
- **Recursos descartados** y por qué.
- **Tokens** claro y oscuro.
- **Restricciones de GitHub aplicables** (ver `github-markdown.md`, `svg-en-github.md`).

## 2. Tokens semánticos

Define roles, no solo colores. El generador del banner SORENA (`identity/fuente/build.mjs`, objeto `THEMES`) y el de activos (`tools/activos/temas.json`, claves `fondo`, `tarjeta`, `linea`, `tinta`, `tenue`, `acentos`, `grafica`) ya usan esta idea.

| Rol | Uso |
|---|---|
| `bg`, `surface`, `line` | fondo, tarjetas, filetes |
| `ink`, `mute` | texto principal y secundario |
| `accent-1..n` | un color por entidad o idea (en SORENA, uno por personaje) |
| `accent-text-n` | versión del acento ajustada para texto (más contraste) |

Reglas aprendidas del banner:

- El color original de un icono puede desaparecer en el otro tema; define un **tono alternativo** en vez de invertir a ciegas.
- El acento de texto puede diferir del acento del icono para cumplir contraste.
- Verifica contraste de texto grande y pequeño en ambos temas antes de entregar.

## 3. Claro y oscuro

Método vigente de GitHub: `<picture>` con `prefers-color-scheme` (ver matriz). Entrega siempre dos variantes diseñadas, nunca una inversión automática. Elige el respaldo (`<img src>`) pensando en el cliente que ignore el `media`.

## 4. Composición

- Una jerarquía clara: marca, mensaje, acción.
- Texto de marca en SVG convertido a trazados; texto informativo en el Markdown, no dentro de imágenes (accesible, buscable, traducible).
- Cabeceras pequeñas y rápidas: que el contenido útil quede visible sin desplazarse mucho. El límite concreto se decide con la vista previa, no con una cifra fija.
- Separadores y tarjetas solo si ordenan; no como relleno.
- **Canvas pensado para GitHub:** SVG con `viewBox` de 1200 unidades de ancho y publicación con `width="100%"`; a 900 px de ancho de contenido, el texto esencial mide al menos 20 unidades (18 las etiquetas de apoyo) y cualquier texto menor debe ser prescindible. Las cabeceras de sección (`cabecera`) y el resto de activos ya nacen con ese criterio; la auditoría revisa `viewBox`, `<title>` y tamaños de texto de los SVG enlazados.

## 5. Diagramas

Preferir Mermaid nativo cuando basta (documentado). Para identidad propia, SVG estático. Los colores de nodos salen de los tokens.

## 6. Accesibilidad

Alt text que diga lo que la imagen comunica, no "banner". Contraste suficiente. No transmitir información solo con color. Imágenes con texto: duplicar el texto en el Markdown.

## 7. Producción de recursos

Principio: **las imágenes de la persona son suyas; el Skill las pide, no las genera.** Los activos generados son otra cosa y siguen reglas propias.

1. El Skill decide qué recursos aportan valor y los describe en el brief visual.
2. Si el recurso ya existe, se usa tal cual, sin recolorear, recortar ni volver a exportar.
3. Si falta una imagen de la persona, se escribe `RECURSOS-PENDIENTES.md` (plantilla `plantilla-recursos-pendientes.md`) y el README sigue funcionando sin él.
4. Solo si la persona lo pide de forma expresa se genera una imagen, y el informe la declara como generada por el agente.
5. **Activos generados (estadísticas y piezas visuales propias).** Con permiso expreso, `node tools/activos/generar.mjs <ruta> --out <ruta>/assets` crea archivos individuales en una **carpeta dedicada** (`assets/` por defecto) con manifiesto `activos.json` y guía `activos.md`; guía completa en `tools/activos/README.md`. Son complementos, nunca sustitutos de las imágenes de la persona: se declaran como generados, llevan alt descriptivo y variante clara/oscura con `<picture>`, y su fidelidad se etiqueta (SVG estático *documentada*; animación *sin verificar*). No se editan a mano: se regeneran.
6. Un motor visual externo solo se invoca mediante el adaptador `tools/activos/motor.mjs`, cuya interfaz está confirmada (Minasuki Render 1.2.0; `render` y `renderAnimation`). No se inventan interfaces ni se usa un motor sin confirmar.

## 8. Procedencia

- Todo recurso registra su autoría y qué tratamiento recibió (ninguno, copia exacta, recoloreado, exportado, compuesto).
- En este repositorio lo registra `identity/procedencia.json` y lo comprueba `node tools/recursos/verificar.mjs`.
- Los activos generados se registran en el `activos.json` de su carpeta (hash `sha256`, receta, tema, motor, fidelidad) y los comprueba `node tools/activos/verificar.mjs`; `tools/recursos/verificar.mjs` deja aparte las carpetas que tienen `activos.json`.
- Sin marcas de agua ocultas. No se eliminan ni añaden metadatos de procedencia.
