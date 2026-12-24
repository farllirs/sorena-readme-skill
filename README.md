<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="identity/banner/png/sorena-banner-dark@2x.png">
    <img alt="SORENA Skill v2: README, perfil, páginas y presentaciones; iconos de Soi Karuse, Rena Akanabe y Nagí Minasuki" src="identity/banner/png/sorena-banner-light@2x.png" width="100%">
  </picture>
</p>

<p align="center">
  <img src="identity/iconos/sorena-icono.svg" width="120" alt="Icono oficial de SORENA Skill">
</p>

# SORENA Skill

Diseña y construye README de repositorio, README de perfil, páginas web y presentaciones con la dirección visual que elijas: extrae evidencia del proyecto, propone una estrategia, compone el resultado, lo previsualiza y lo audita.

`v2.0.0` · `MIT` · sin dependencias · probado con Node 22 y 26

> [!NOTE]
> **Estado: v2.0 en construcción.** Funcionan el extractor (`tools/extractor/`), el selector del guiño (`tools/marca/`), el verificador de procedencia (`tools/recursos/`), la vista previa (`tools/preview/`), los activos y estadísticas (`tools/activos/`), el auditor (`tools/auditor/`) y los modos de página y presentación (`tools/pagina/`). El catálogo de funciones sigue ampliándose; el modo `perfil` del extractor, la medición de activación y la prueba en un repositorio real de GitHub están pendientes.

## Probarlo en un minuto

```bash
git clone https://github.com/farllirs/sorena-skill.git
cd sorena-skill
node tools/extractor/extract.mjs .     # lee el proyecto y escribe sorena-output/project-brief.json
node tools/preview/serve.mjs .         # vista previa fiel a GitHub en http://127.0.0.1:4173
node tools/auditor/auditar.mjs . --minimo 70
node --test tests/*/*.test.mjs
```

Todos los comandos usan Node sin instalar paquetes. Los scripts equivalentes están en `package.json` (`npm test`, `npm run preview`, `npm run auditor`, `npm run verificar`).

## Cómo trabaja

1. **Extrae** tipos, propósito, estructura, cifras y marca propia sin modificar el proyecto; completa lo que el extractor marca como `desconocido`.
2. **Propone** una estrategia de README según el tipo de proyecto y el público, antes de diseñar.
3. **Dirige lo visual**: tokens claro/oscuro, banner, diagramas y separadores con la identidad que elijas (SORENA, tus personajes o ninguno).
4. **Construye** Markdown válido para GitHub y **previsualiza** con `tools/preview/`: vistas de repositorio y de perfil, búsqueda, panel de auditoría y etiqueta de fidelidad por función.
5. **Cuenta y genera** activos propios en `assets/` a petición: tarjeta de cifras, barras de lenguajes, separadores, cabeceras, portada y animación (esta última, *sin verificar* dentro de GitHub).
6. **Audita** claridad, prueba, estructura, accesibilidad, portabilidad, higiene y SVG referenciados sin tocar el README.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/separador-oscuro.svg">
    <img alt="Separador: línea fina con los tres acentos de la paleta SORENA v2" src="assets/separador-claro.svg" width="100%">
  </picture>
</p>

## Páginas y presentaciones

Además del Markdown, el modo `pagina` y `presentacion` crea bases web con hero, secciones y efectos (mapa de profundidad, parallax, animaciones por scroll):

```bash
node tools/pagina/crear.mjs mi-web --titulo "Mi proyecto" --modo pagina --efectos hero-profundidad,revelado
node tools/pagina/serve.mjs mi-web
node tools/pagina/auditar.mjs mi-web
```

Las decisiones de tecnología y estilo se guían en [`references/preguntas-y-tecnologias.md`](references/preguntas-y-tecnologias.md), las funciones y su estado en [`references/catalogo-funciones.md`](references/catalogo-funciones.md) y [`references/fichas-funciones.md`](references/fichas-funciones.md), y cada elección se comprueba con `tools/pagina/plan.mjs`. Las páginas creadas llevan `<meta name="generator">` con el crédito de la herramienta, desactivable con `--sin-firma`.

## Prueba visual de la vista previa

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-oscuro.png">
    <img alt="Portada de sorena-skill v2.0.0 con el propósito del proyecto y sus cifras" src="assets/hero-claro.png" width="100%">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/stats-oscuro.svg">
    <img alt="Tarjeta de estadísticas de sorena-skill: archivos, líneas de código, lenguajes y casos de prueba" src="assets/stats-claro.svg" width="100%">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/lenguajes-oscuro.svg">
    <img alt="Distribución de lenguajes de sorena-skill por bytes" src="assets/lenguajes-claro.svg" width="100%">
  </picture>
</p>

Los activos de `assets/` se generan con `node tools/activos/generar.mjs . --out assets --tokens identity/paleta.json`, llevan `activos.json` (hash, tema, alt y fidelidad) y se comprueban con `node tools/activos/verificar.mjs assets`. La animación se entrega como activo local: **su soporte en GitHub no está verificado** y no se promete dentro del README.

El icono oficial de la skill es [`identity/iconos/sorena-icono.svg`](identity/iconos/sorena-icono.svg) y la animación de pantalla de carga, sin texto, es [`identity/sorena-carga.html`](identity/sorena-carga.html): un archivo HTML autónomo para abrir en local.

## Estructura del repositorio

```text
SKILL.md                 entrada del Skill
references/              guías por fase y matriz de compatibilidad de GitHub
tools/extractor/         extracción de información, estructura, resumen y funciones
tools/preview/           vista previa local estilo GitHub y de web/multimedia
tools/pagina/            creador, vista previa y auditor de páginas y presentaciones
tools/activos/           estadísticas y generador de activos en assets/
tools/auditor/           puntuación y hallazgos del README
tools/marca/             selector del guiño con iconos propios o de SORENA
tools/recursos/          verificador de procedencia de imágenes
identity/                banner v2, paleta, iconos vigentes y originales, procedencia
assets/                  activos generados con su manifiesto activos.json
docs/ACTIVACION.md       cómo activar el Skill en tu agente
RECURSOS-PENDIENTES.md   estado de las imágenes del proyecto
tests/                   pruebas de todos los subsistemas
```

## Principios

- **Fiel a GitHub:** cada función se etiqueta como *documentada*, *afirmación de terceros* o *sin verificar* en [`references/github-markdown.md`](references/github-markdown.md).
- **Sin inventar:** el agente no afirma capacidades, versiones ni cifras que el proyecto no demuestre.
- **Personalizable:** la estrategia y el diseño nacen del proyecto o de la persona, no de una plantilla fija.
- **El arte es del titular:** los iconos originales y vigentes no se redibujan; las imágenes del proyecto son diseño de `farllirs` y se registran por hash en [`identity/procedencia.json`](identity/procedencia.json).

## Enlaces y licencia

- **Repositorio:** [farllirs/sorena-skill](https://github.com/farllirs/sorena-skill)
- **Última versión publicada:** [releases/latest](https://github.com/farllirs/sorena-skill/releases/latest)
- **Incidencias:** [issues](https://github.com/farllirs/sorena-skill/issues)
- **Código:** [MIT](LICENSE) · **Personajes:** uso no comercial, ver [`identity/LICENCIA-PERSONAJES.md`](identity/LICENCIA-PERSONAJES.md)
- **Identidad y paleta:** [`identity/NOTA.md`](identity/NOTA.md)

Las URLs del repositorio se declaran en `package.json` y la vista previa las deriva de ahí.

<p align="center">
  <img src="identity/iconos/vigentes/soi.svg" width="56" alt="Soi Karuse, personaje de SORENA">
  &nbsp;&nbsp;&nbsp;
  <img src="identity/iconos/vigentes/rena.svg" width="56" alt="Rena Akanabe, personaje de SORENA">
  &nbsp;&nbsp;&nbsp;
  <img src="identity/iconos/vigentes/nagi.svg" width="56" alt="Nagí Minasuki, personaje de SORENA">
</p>
<p align="center"><sub>SOI · RENA · NAGÍ — diseño de identidad de farllirs</sub></p>
