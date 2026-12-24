---
name: sorena-skill
description: "Diseña y construye README de GitHub, README de perfil, páginas web de producto y presentaciones, con la dirección visual que elija la persona: analiza el proyecto, propone, construye, previsualiza y audita. Incluye banner, diagramas, tema claro/oscuro y efectos web como hero con mapa de profundidad, parallax y animaciones por scroll. Úsalo SIEMPRE que pidan crear, rehacer, mejorar o revisar un README o un .md; crear o preparar un repositorio; el perfil (usuario/usuario); un banner o portada; una landing, página web o presentación de producto; o ver cómo quedará, aunque no nombren el Skill ni SORENA. Frases típicas: «crea el md», «hazme el readme», «hazme una página», «make a README», «landing page»."
metadata:
  author: farllirs
  source: https://github.com/farllirs
  version: "2.0.0"
---

# SORENA Skill — v2.0

Estado real: existen el **extractor** (`tools/extractor/`), el **selector del guiño** (`tools/marca/`), el **verificador de procedencia** (`tools/recursos/`), la **vista previa** (`tools/preview/`) y el subsistema de **estadísticas y activos generados** (`tools/activos/`, que usa el motor Minasuki Render para portada y animación). El modo `perfil` del extractor, la **medición de activación** y la **prueba en un repositorio real de GitHub** siguen pendientes. No afirmes que existen.

## Cuándo usarlo

- Crear un README desde cero para un repositorio o para el perfil personal (`usuario/usuario`).
- Rediseñar un README existente conservando su contenido verdadero.
- Previsualizar cómo se verá en GitHub y detectar lo que GitHub no soporta.

No lo uses para: documentación técnica larga (va en `docs/`), aplicaciones con servidor, commits o ramas.

## Páginas: preguntar antes de crear

Antes de escribir una página, leer `references/preguntas-y-tecnologias.md` y hacer sus preguntas (repo o desde cero, tipo, HTML/React/Next con ventajas y desventajas, estilo, personajes). Las funciones disponibles están en `references/catalogo-funciones.md` y su contexto en `references/fichas-funciones.md`; respetar sus secciones «Pendientes» y «Descartadas», no activar `revelado` salvo que la persona lo pida, y comprobar cada elección con `tools/pagina/plan.mjs`.

## Vista previa en tiempo real

`node tools/preview/serve.mjs <ruta>` → vista «Web y multimedia»: abre las páginas HTML, reproduce video y audio, muestra imágenes y se actualiza al guardar. Para React o Next, arrancar su servidor de desarrollo (con permiso) y añadir `--web http://127.0.0.1:PUERTO`. Ejecuta el código del proyecto: usarla solo con proyectos de confianza.

## Páginas y presentaciones

Modos `pagina` y `presentacion`: leer `references/paginas-web.md` y, si hay movimiento, `references/efectos-web.md`. Para dirección visual en cualquier modo: `references/diseno.md`. Herramientas: `tools/pagina/crear.mjs`, `tools/pagina/serve.mjs`, `tools/pagina/auditar.mjs`.

El extractor entrega además `resumen`, `funciones` (nombre y archivo:línea) y `web` (páginas, secciones, efectos). Úsalos para explicar qué es el proyecto y qué hace.

## Personajes: opcionales

Preguntar una vez: ¿personajes SORENA, propios o ninguno? Los SORENA son de uso **no comercial**; si el proyecto genera ingresos, usar `--comercial` (se exige permiso del titular). Nunca ponerlos sin elección (salvo en proyectos del titular, donde se ofrecen).
`node tools/marca/elegir.mjs --proyecto N --personajes sorena|propios|ninguno [--propios carpeta]`

## Guiño discreto: sub-iconos

Con `--estilo subicono` se usa el símbolo (gato, calavera, estrella) sin nombrar al personaje. Mismas reglas: opcional, informado a la persona y de uso no comercial.

## Firma

Las páginas creadas llevan `<meta name="generator">` con el crédito de la herramienta: visible en el código y desactivable con `--sin-firma`. No declara autoría sobre el proyecto de la persona (`--autor` es para su nombre).

## Si piden "crear un repositorio"

Este Skill cubre el **README y su apartado visual**. No cubre la estructura de carpetas, la licencia del código, la integración continua ni inicializar git. Dilo en una frase y sigue con el README.

## Modos

| Modo | Salida | Guía |
|---|---|---|
| `repo` | `README.md` de un repositorio | `references/readme-repositorio.md` |
| `perfil` | `README.md` del repo `usuario/usuario` | `references/readme-perfil.md` |

## Flujo (en orden, sin saltar fases)

1. **Extraer.** Ejecuta `node tools/extractor/extract.mjs <ruta>` y lee `project-brief.json`; formato en `tools/extractor/SCHEMA.md`, límites en `SPEC.md`. Complétalo leyendo el proyecto cuando el extractor diga `desconocido`. Marca cada dato como *observado*, *inferido* o *desconocido*.
2. **Sugerir.** Proponer la estrategia: tipo de proyecto, público, secciones y qué debe ir en `docs/`. Esperar confirmación de la persona antes de diseñar.
3. **Dirigir lo visual.** Definir tokens claro/oscuro y decidir qué recursos aportan valor real, cuáles ya existen y cuáles faltan. Ver `references/direccion-visual.md`. Si el proyecto es del titular, ofrecer el guiño SORENA (icono y lugar a elección o por semilla): `node tools/marca/elegir.mjs`. Si pide estadísticas o activos generados, ofrecer las recetas de `tools/activos/`: tarjeta de cifras, barras de lenguajes, insignias, separador, cabecera de sección, portada o animación.
4. **Componer.** Escribir el Markdown usando solo funciones verificadas. Ver `references/github-markdown.md`.
5. **Recursos que faltan.** Si falta una imagen de la persona, no la generes ni la sustituyas por un activo generado: anótala en `RECURSOS-PENDIENTES.md` del proyecto (plantilla `references/plantilla-recursos-pendientes.md`). Los activos generados son un complemento opcional, solo si la persona lo pide o lo aprueba.
6. **Previsualizar.** Abre la vista previa local fiel a GitHub con `node tools/preview/serve.mjs <ruta> [--vista repo|perfil] [--tema claro|oscuro] [--motor auto]` (guía en `tools/preview/README.md`). Revisa el panel de fidelidad: cada función usada lleva su etiqueta y cada aviso del saneado se declara. Usa la búsqueda de la barra superior para comprobar enlaces y secciones, y el panel de enlaces y motor para sugerir comandos sin generar nada desde la página.
7. **Validar.** Revisar rutas, alt text, contraste, tema claro/oscuro, desbordes, afirmaciones y que no queden marcadores `<!-- pendiente -->`. Ejecuta `node tools/auditor/auditar.mjs <ruta> --minimo 70` y usa `references/arquitectura-readme.md` para ordenar valor, prueba y primer uso. Confirmar que la marca informada es la colocada. Entregar un informe corto con lo verificado y lo no verificado.

## Estadísticas y activos generados (a petición)

- Con permiso de la persona, cuenta el proyecto sin modificarlo: `node tools/activos/estadisticas.mjs <ruta> --json`.
- Genera activos individuales en una carpeta dedicada (`assets/` por defecto): `node tools/activos/generar.mjs <ruta> --out <ruta>/assets [--recetas ...] [--temas claro,oscuro] [--tokens paleta.json] [--motor ruta]`. Recetas nativas SVG: `stats`, `lenguajes`, `insignias`, `separador`, `cabecera` (`--titulo`, `--subtitulo`); con motor (Minasuki Render): `hero`, `animacion`; y `personalizado` con `--html plantilla.html`. Guía completa: `tools/activos/README.md`.
- Cada salida queda registrada en `activos.json` (hash, tema, fidelidad) con la guía `activos.md`; compruébala con `node tools/activos/verificar.mjs <carpeta>`. No edites los archivos a mano: regenéralos.
- Son **activos generados por el agente**, no arte original: complementan, nunca sustituyen a las imágenes de la persona. Llevan alt descriptivo, variante clara/oscura con `<picture>` y la fidelidad declarada. La animación (SVG, GIF o APNG) en README de GitHub es *sin verificar*: no la prometas.

## Imágenes: son de la persona

- **No generes, edites, recolorees, recortes ni exportes imágenes de la persona.** Solo si lo pide de forma expresa se genera algo, y el informe lo declara como generado por el agente. Los activos de `tools/activos/` no son imágenes de la persona: son gráficos generados con datos contados y siguen la misma regla de permiso expreso y declaración.
- Si falta una imagen, no la inventes: pídela en `RECURSOS-PENDIENTES.md` (qué, tamaño, variantes, nombre de archivo, ruta). No enlaces en el README una imagen que no existe; deja el marcador `<!-- pendiente: nombre -->` y retíralo al recibirla.
- **Autoría:** nunca atribuyas al agente ni al Skill las imágenes de la persona. El informe distingue tres casos: original de la persona, procesada por el agente, generada por el agente.
- **Metadatos:** no elimines, reescribas ni añadas credenciales o metadatos de procedencia (por ejemplo C2PA) a ningún archivo. La forma de evitar confusión es que las imágenes del proyecto sean archivos de la persona.

## Reglas no negociables

- No inventes funciones, versiones, métricas, insignias ni compatibilidades.
- Etiqueta toda función de GitHub como *documentada*, *afirmación de terceros* o *sin verificar* (`references/github-markdown.md`).
- No uses JavaScript, `<style>` ni `style=""` dentro del README. No prometas animación (SVG, GIF o APNG): su soporte en GitHub no está verificado.
- Los activos generados van en su carpeta dedicada, con su manifiesto `activos.json`, y se citan por ruta relativa; no los edites a mano ni los guardes dentro de `identity/`.
- Usa rutas relativas para imágenes y enlaces internos.
- Convierte a trazados el texto de marca dentro de SVG; no dependas de fuentes web.
- Todo SVG o PNG lleva alt text descriptivo y variante clara/oscura si usa colores de fondo propios.
- No insertes marcas de agua, créditos ni marcas invisibles. Las únicas marcas permitidas son las que la persona elija (guiño SORENA o las suyas, `references/marca-y-personajes.md`): visibles, discretas e informadas en el reporte.
- Conserva intactos los iconos originales de `identity/iconos/originales/`.
- Escribe en el idioma del proyecto o de la persona; sin adjetivos de relleno (`references/redaccion.md`).

## Referencias

`references/` (guías por fase: `arquitectura-readme.md` para orden y primera pantalla) · `tools/auditor/README.md` (auditoría del README) · `tools/preview/README.md` (vista previa) · `tools/activos/README.md` (estadísticas, activos y motor) · `identity/NOTA.md` (paleta y uso del banner) · `identity/LICENCIA-PERSONAJES.md` (licencia pendiente) · `RECURSOS-PENDIENTES.md` (imágenes que faltan) · `docs/ACTIVACION.md` (cómo se activa el Skill).
