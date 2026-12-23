<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="identity/banner/png/sorena-banner-dark@2x.png">
    <img alt="SORENA: colectivo de Soi, Rena y Nagi" src="identity/banner/png/sorena-banner-light@2x.png" width="100%">
  </picture>
</p>

# SORENA Skill

Skill de diseño de documentación para GitHub. Entiende un proyecto, propone una estrategia de README, construye el apartado visual y muestra una vista previa fiel a GitHub antes de publicar. Sirve para el README de un repositorio y para el README del perfil personal.

> [!NOTE]
> **Estado: v1.0.** El **extractor** (`tools/extractor`), el **selector del guiño** (`tools/marca`), el **verificador de procedencia** (`tools/recursos`), la **vista previa estilo GitHub** (`tools/preview`), el subsistema de **estadísticas y activos generados** (`tools/activos`, con Minasuki Render para portada y animación) y el **auditor de README** (`tools/auditor`) ya funcionan. El modo perfil del extractor, la medición de activación y la prueba en un repositorio real de GitHub están pendientes.

## Probarlo

```bash
node tools/extractor/extract.mjs <ruta-del-proyecto>
node tools/preview/serve.mjs .            # http://127.0.0.1:4173
node tools/preview/serve.mjs . --puerto 4174 --motor auto   # detecta Minasuki Render
node tools/auditor/auditar.mjs .         # puntuación y hallazgos del README
node --test tests/*/*.test.mjs
node tools/recursos/verificar.mjs

# Estadísticas y activos generados (a petición; carpeta dedicada)
node tools/activos/estadisticas.mjs <ruta> --json
node tools/activos/generar.mjs <ruta> --out <ruta>/assets
node tools/activos/verificar.mjs <ruta>/assets
```

No instala nada (cero dependencias). Probado con Node 22 y 26; Node 18 o 20 no se han probado.

## Qué hace

1. **Extrae** del proyecto qué es, para qué sirve, cómo está organizado y qué marca o icono propio ya existe para reutilizarlo tal cual.
2. **Sugiere** una estructura de README según el tipo de proyecto y la evidencia encontrada.
3. **Diseña** la parte visual: banner, tokens de color claro/oscuro, diagramas, separadores.
4. **Cuenta y genera** estadísticas del proyecto y activos propios en una carpeta dedicada cuando se piden: tarjeta de cifras, barras de lenguajes, insignias, separadores y, con Minasuki Render, portada y animación. La versión y la licencia del proyecto se leen de `package.json`, `pyproject.toml` o `Cargo.toml`.
5. **Previsualiza** el resultado en una página local que imita la interfaz de GitHub (vistas de repositorio y de perfil), muestra la marca y la versión detectadas, enlaza al repositorio y a la última versión del manifiesto, busca en el README, los archivos y la auditoría, propone comandos para crear tarjetas, imágenes o animaciones (con Minasuki Render si está instalado) y etiqueta la fidelidad de cada función.
6. **Valida y audita** que lo que se ve en la vista previa existe de verdad en GitHub, y mide el README (claridad, prueba, estructura, accesibilidad, portabilidad, higiene y SVG referenciados) sin modificarlo.

## Estructura

```text
SKILL.md              entrada del Skill (borrador)
references/           guías que el agente carga según la fase
tools/extractor/      extractor de información y estructura (implementado, sin dependencias)
tools/auditor/        auditoría del README: puntuación, hallazgos y SVG referenciados (implementado)
tools/preview/        vista previa local estilo GitHub (implementada, sin dependencias; incluye el panel de auditoría)
tools/activos/        estadísticas, generador de activos SVG/HTML y adaptador del motor (implementado)
  README.md           guía de recetas, opciones, manifiesto y motor
identity/             banner, iconos originales, marcas individuales, procedencia y fuente del generador
docs/                 activación del Skill (`ACTIVACION.md`)
RECURSOS-PENDIENTES.md  imágenes que el titular debe aportar
tools/marca/          selector del guiño con los iconos (implementado)
tools/recursos/       verificador de procedencia de imágenes (implementado)
tests/                pruebas del extractor, la marca, los recursos, la vista previa, los activos y el formato del Skill
```

## Principios

- **Fiel a GitHub:** cada función se marca como documentada, afirmada por terceros o sin verificar.
- **Sin inventar:** el agente no afirma capacidades, versiones ni cifras que el proyecto no demuestre.
- **Personalizable:** la estrategia y el diseño nacen del proyecto o de la persona, no de una plantilla fija.
- **Arte original intacto:** los iconos de Soi, Rena y Nagi no se redibujan.
- **Las imágenes son tuyas:** el Skill no edita ni recolorea tus imágenes; las que faltan se piden en `RECURSOS-PENDIENTES.md`. Solo si lo pides o lo apruebas genera **activos propios** (tarjetas, insignias, portada, animación) en una carpeta dedicada, declarados como generados y sin tocar metadatos.
- **Personajes opcionales:** los de SORENA, los tuyos o ninguno; siempre informado (`references/marca-y-personajes.md`).

## Enlaces directos

- **Repositorio:** [farllirs/sorena-readme-skill](https://github.com/farllirs/sorena-readme-skill)
- **Última versión:** [releases/latest](https://github.com/farllirs/sorena-readme-skill/releases/latest)
- **Versión actual (v1.0.0):** [releases/tag/v1.0.0](https://github.com/farllirs/sorena-readme-skill/releases/tag/v1.0.0)
- **Incidencias:** [issues](https://github.com/farllirs/sorena-readme-skill/issues)

Las URLs están declaradas en `package.json` (`repository`, `homepage`, `bugs`); la vista previa las deriva de ahí y marca su fuente. Comprobación sin autenticación el 2026-12-20: el repositorio remoto aún responde 404, así que los enlaces se activan cuando el Señor lo publique.

## Estadísticas y activos visuales

`tools/activos/` cuenta el proyecto (archivos, líneas de código, lenguajes, casos de prueba, README, dependencias, commits) sin modificarlo y crea archivos **individuales** en `assets/` por defecto:

| Receta | Tipo | Qué produce |
|---|---|---|
| `stats` | SVG nativo | Tarjeta de cifras del proyecto, claro y oscuro |
| `lenguajes` | SVG nativo | Barra apilada por bytes con leyenda |
| `insignias` | SVG nativo | Una insignia por cifra (archivos, líneas, pruebas, versión, licencia) cuando el dato existe |
| `separador` | SVG nativo | Filete con los tres acentos de la paleta |
| `cabecera` | SVG nativo | Cabecera de sección (título y subtítulo) sobre canvas de 1200 unidades; `--titulo` y `--subtitulo` |
| `hero` | Motor (Minasuki Render) | Portada PNG/WebP/JPEG con nombre, propósito y cifras |
| `animacion` | Motor (Minasuki Render) | GIF, APNG o SVG animado con los puntos de la marca |
| `personalizado` | Motor | Cualquier plantilla HTML propia renderizada a imagen (`--html`) |

Cada carpeta de salida lleva `activos.json` (hash, tema, alt y fidelidad de cada archivo) y `activos.md` (fragmentos listos para el README), y se comprueba con `node tools/activos/verificar.mjs`. La paleta es personalizable con `--tokens` y los temas incluidos comprueban contraste. Detalles, opciones y la interfaz del motor en [`tools/activos/README.md`](tools/activos/README.md). La animación dentro de un README de GitHub sigue **sin verificar**; no se promete.

## Identidad

SORENA = **SO**i + **RE**na + **NA**gi. Detalles de paleta y uso en [`identity/NOTA.md`](identity/NOTA.md).

## Páginas y presentaciones

```sh
node tools/pagina/crear.mjs mi-web --titulo "Mi app" --efectos hero-profundidad,revelado
node tools/pagina/serve.mjs mi-web
node tools/pagina/auditar.mjs mi-web
```

## Origen y licencia

Se estudió Repo Design Kit solo como referencia de aprendizaje; no se copió código, plantillas ni assets. La licencia de este proyecto está pendiente de decisión. Los personajes son de uso no comercial: ver [`identity/LICENCIA-PERSONAJES.md`](identity/LICENCIA-PERSONAJES.md).
