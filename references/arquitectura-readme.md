# Arquitectura de contenido del README

Guía de lectura y jerarquía para que la portada de un repositorio se entienda sin conocer el proyecto. Se apoya en dos ideas contrastadas al estudiar otras herramientas: la prueba de primera pantalla y el orden «valor → prueba → mecanismo → primer uso → detalle».

## La prueba de la primera pantalla

Sin desplazarse, una persona nueva debería responder:

1. ¿Qué es esto?
2. ¿Qué puede hacer por mí?
3. ¿Qué miro después?

El título y el primer párrafo responden a las dos primeras. El primer bloque visual o ejemplo responde a la tercera. Si la primera pantalla empieza por arquitectura, contribución, una tabla larga o una lista de insignias, la auditoría lo marca.

## Orden por defecto

```text
Valor → Prueba → Mecanismo → Primer uso → Detalle
```

1. **Hero o título:** nombre del proyecto y frase de valor en lenguaje llano.
2. **Prueba:** captura, salida real o demo. Antes de explicar cómo está hecho.
3. **Qué es:** una explicación corta, sin repetir el título.
4. **Por qué es distinto:** mecanismo concreto, no eslóganes.
5. **Cómo se usa:** instalación y primer comando copiable.
6. **Detalle:** arquitectura, API, compatibilidad, límites, contribución y licencia.

Si el proyecto tiene una necesidad más fuerte (por ejemplo, una biblioteca sin interfaz), la prueba puede ser un fragmento de salida o una tabla comparativa; no hace falta forzar una captura decorativa.

## Reglas de edición

- Sustituye jerga interna por un resultado concreto.
- Explica el mecanismo una vez; borra promesas repetidas.
- El comando más corto que funciona va antes de la configuración avanzada.
- Los límites visibles para decidir van cerca del principio o en su propia sección.
- Prefiere un ejemplo completo antes que cinco fragmentos desconectados.
- No finjas comunidad, adopción, benchmarks ni testimonios.
- Si un dato no existe, no se rellena: se pregunta o se marca como pendiente.

## Cabeceras que no ayudan

Evita títulos de plantilla que no dicen nada del proyecto:

`Overview`, `Features`, `The Problem`, `Key Features`, `About`, `Introduction`, `Descripción`, `Características`, `Introducción`, `Sobre el proyecto`, `Tabla de contenidos`.

Nombra cada sección por lo que la persona obtiene («Probarlo en un minuto», «Cómo lee tus archivos», «Límites conocidos»). La auditoría marca las coincidencias exactas; el resto es criterio editorial.

## Qué va en imagen y qué en Markdown

| En el visual | En el Markdown |
|---|---|
| Jerarquía, identidad, comparación visual, secuencia, prueba | Explicación, comandos, API, enlaces, compatibilidad, contribución |

Si una frase se va a copiar, buscar, traducir o actualizar a menudo, se queda fuera del SVG. Para portadas y cabeceras de sección generadas con `tools/activos/`, el texto esencial debe leerse a 900 px de ancho: piezas de 1200 unidades de `viewBox` y texto de al menos 20 unidades (18 para apoyo). El texto de marca dentro de SVG propio va a trazados; el texto informativo va en Markdown.

## Comprobación

```bash
node tools/auditor/auditar.mjs <ruta-del-proyecto>
node tools/auditor/auditar.mjs <ruta> --minimo 70
```

La auditoría no edita el README. Entrega puntuación, hallazgos con línea y sugerencia; el rediseño se hace después y se valida en la vista previa (`tools/preview/`).

## Insignias y prueba

- Pocas insignias: versión, licencia y, como mucho, una o dos de estado. Más de seis es un muro que tapa el valor.
- Una insignia no demuestra que el proyecto funcione; solo informa.
- Una afirmación («rápido», «fácil», «potente») necesita una cifra, una salida o un enlace justo al lado. Si no, se elimina.
- Las capturas y salidas son la prueba más fuerte cuando son reales; si son generadas, se declara.
