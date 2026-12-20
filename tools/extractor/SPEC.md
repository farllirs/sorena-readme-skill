# Extractor de información y estructura — especificación

Estado: **implementado v0.1** (`extract.mjs`, sin dependencias; probado con Node 22, otras versiones sin probar). Modo `perfil` (repos de un usuario de GitHub): **sin implementar**.

## Uso

```bash
node tools/extractor/extract.mjs <ruta-del-proyecto> [--out carpeta] [--depth 3] [--max-files 5000] [--stdout]
```

Escribe `project-brief.json` y `structure.json` en `./sorena-output/` (o en `--out`), nunca dentro del proyecto analizado salvo que se pida. Pruebas: `node --test tests/extractor/*.test.mjs`. Formato de salida: [`SCHEMA.md`](SCHEMA.md).

## Propósito

Leer un proyecto y devolver **solo hechos**: qué es, para qué sirve, cómo está organizado. No sugiere, no diseña, no escribe el README. Esa separación mantiene el análisis auditable.

## Entrada

- Ruta local de un proyecto (modo `repo`).
- Usuario de GitHub o lista de repos (modo `perfil`; requiere acceso que se definirá).

## Salida

Un archivo `project-brief.json` y un árbol `structure.json`. Cada dato lleva su evidencia:

```json
{
  "campo": "nombre",
  "valor": "minasuki-render",
  "estado": "observado",
  "fuente": "package.json:2"
}
```

`estado`: `observado` (visto en archivos) · `inferido` (deducción razonable, con razón) · `desconocido` (la persona debe responder).

## Datos que extrae

| Grupo | Contenido |
|---|---|
| Identidad | nombre, descripción, versión, licencia, autoría (de manifiestos y `LICENSE`) |
| Propósito | qué hace y para quién, a partir de README, manifiesto, ejemplos y código de entrada |
| Tipo de proyecto | candidato dominante y rasgos secundarios, con razones |
| Uso | instalación, ejecución, scripts, variables de entorno (nombres, no valores) |
| Tecnología | lenguajes, dependencias principales, runtime requerido |
| Estructura | árbol con profundidad limitada, rol de cada carpeta, puntos de entrada |
| Documentación | README existente (encabezados, insignias, imágenes, enlaces rotos), `docs/`, changelog |
| Automatización | CI, releases, flujos |
| Recursos visuales | imágenes, capturas, iconos, banner existentes y su tamaño |
| Preguntas | lista de datos faltantes para la persona |

## Reglas

1. **Seguridad:** respetar `.gitignore`; no leer `.env`, claves, credenciales ni archivos binarios grandes. Registrar nombres de variables, nunca valores.
2. **Determinista:** misma entrada, misma salida, ordenada.
3. **Sin red** en el modo local. El modo perfil documentará qué consulta externa necesita.
4. **Límites:** tope de tamaño de archivo y de cantidad leída; informar lo omitido.
5. **Sin interpretación estética.** Nada de "proyecto potente"; solo hechos.
6. **Reutilizable:** el JSON es el contrato con la fase "Sugerir" y con la vista previa.

## Límites conocidos de la v0.1

- `.gitignore`: solo el de la raíz y un subconjunto de patrones (`*`, `**`, `?`, `/`, `!`).
- TOML (`pyproject.toml`, `Cargo.toml`): lectura por expresiones regulares de claves simples, no un analizador completo.
- Lenguajes: porcentaje por **número de archivos**, no por líneas.
- Anclas del README: usan la regla de la documentación de GitHub; los guiones bajos no están verificados.
- Reconoce manifiestos de Node, Python, Rust y Go, y packs/addons de Minecraft Bedrock. Otros ecosistemas quedan como "sin determinar" en lugar de adivinar.
- No hay modo `perfil` ni consulta de red.

## Decisiones abiertas

- Lenguaje de implementación: Node (implementado). Confirmar si se mantiene.
- Cómo lee los repos de un perfil sin credenciales.
- Si `structure.json` debe ofrecer también una versión plana.
