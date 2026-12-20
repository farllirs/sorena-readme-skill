# README de repositorio — estrategia

El README responde tres preguntas en este orden: **qué es**, **cómo lo pruebo**, **dónde sigo**. Todo lo demás se gana con evidencia del proyecto.

## 1. Clasifica antes de escribir

Usa el resumen del extractor. Un proyecto puede tener rasgos de varios tipos; elige el dominante y adapta.

| Tipo | Señal en el proyecto | Peso en el README |
|---|---|---|
| Biblioteca / paquete | manifiesto publicable (`package.json`, `pyproject.toml`, `Cargo.toml`) | ejemplo mínimo de uso, API, instalación |
| Herramienta de línea de comandos | campo `bin`, scripts ejecutables | comandos con salida real, captura o grabación |
| Aplicación / servicio | Dockerfile, rutas, interfaz | captura, despliegue, configuración |
| Bot / integración | token, comandos, eventos | comandos disponibles, permisos, alta del bot |
| Contenido / addon / pack | ficheros de recursos | capturas, instalación, compatibilidad de versión |
| Investigación / experimento | notebooks, informes | resultados, reproducción |

## 2. Arquitectura base (adaptable)

1. **Cabecera:** banner o título, descripción de una frase, 2–4 insignias que el proyecto pueda demostrar.
2. **Qué es:** 2–4 frases concretas. Primera: qué hace. Segunda: qué lo distingue, con prueba.
3. **Demostración:** captura, salida real o ejemplo mínimo. Marketing por demostración.
4. **Inicio rápido:** comandos copiables, 2–5 líneas; verificados contra el manifiesto.
5. **Sección propia del tipo** (tabla anterior).
6. **Estructura del repositorio** si ayuda a orientarse; árbol corto.
7. **Detalle plegado** con `<details>`: arquitectura, comparaciones, configuración larga.
8. **Contribuir y licencia:** una línea cada una, solo si existen los archivos.

Omite lo que el proyecto no ha ganado: hoja de ruta vacía, "Contribuir" sin guía, insignias sin fuente.

## 3. Cuándo dividir en `docs/`

Si el README supera lo que se lee en unos minutos o repite referencia exhaustiva, mueve la referencia a `docs/` y deja enlaces relativos. El umbral exacto se decide por contenido, no por número de líneas.

## 4. Cada afirmación necesita evidencia

| Afirmación | Evidencia aceptable |
|---|---|
| Comando de instalación | manifiesto o scripts del proyecto |
| Versión mínima | `engines`, `requires-python`, CI |
| Plataformas | CI, Dockerfile, documentación del autor |
| Rendimiento | benchmark incluido en el repo |
| "Funciona en X" | prueba o declaración del autor, citada |

Si no hay evidencia, deja el dato como pregunta para la persona.

## 5. Insignias

Solo las que el proyecto pueda sostener (licencia leída de `LICENSE`, estado de CI si existe flujo). Las insignias dinámicas dependen de un servicio externo: documenta ese riesgo y da alt text útil.
