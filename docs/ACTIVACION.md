# Activación del Skill sin nombrarlo

Objetivo: que al decir "crear repositorio" o "crea el md" el agente use este Skill sin que tengas que escribir su nombre.

## Cómo decide el agente

Los agentes cargan al inicio solo el `name` y la `description` de cada Skill y leen el resto cuando una tarea encaja con esa descripción (especificación Agent Skills, consultada el 2026-12-20). Por eso la activación depende sobre todo de la `description` de `SKILL.md`.

## Qué se ajustó

- La descripción incluye los verbos y las frases que usas: crear, hacer, rehacer, mejorar, personalizar o revisar un README o un `.md`; crear o preparar un repositorio; el README del perfil; banner o portada; previsualizar.
- Cubre también las frases en inglés más comunes.
- Dice qué **no** es (documentación extensa, sitios web, commits), para reducir activaciones de más.
- Límites de la especificación cumplidos: `name` de hasta 64 caracteres con minúsculas, números y guiones; `description` de hasta 1024 caracteres. Lo comprueba `tests/skill/skill.test.mjs`.
- El `name` es `sorena-readme-skill` y **la carpeta de instalación debe llamarse igual**, porque la especificación lo exige.

## Lo que esto no garantiza

La activación la decide el agente; ninguna descripción asegura que se use siempre. Los casos de `tests/skill/casos-activacion.json` sirven para medirlo con el agente real; las pruebas automáticas solo validan el formato.

## Si algún agente no lo toma

Añade una línea a su archivo de instrucciones (`AGENTS.md`, `CLAUDE.md` o las preferencias del agente):

```text
Cuando pida crear un repositorio, un README o un .md de GitHub, usa el skill sorena-readme-skill sin que yo lo nombre.
```

## Instalación

Copia la carpeta `sorena-readme-skill` en la ruta de Skills de tu agente (por ejemplo `.claude/skills/` en Claude Code; otros agentes usan la suya). No hace falta instalar dependencias.

## Medir y afinar

Cuando quieras, se puede probar la descripción con los casos de `tests/skill/casos-activacion.json` y ajustarla con el flujo de evaluación del skill-creator.
