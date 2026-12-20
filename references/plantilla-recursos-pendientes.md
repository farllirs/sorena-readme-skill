# Plantilla: `RECURSOS-PENDIENTES.md`

Archivo que el agente deja **en el proyecto** cuando faltan imágenes. Sustituye a generarlas. Las imágenes son de la persona: aquí se piden, no se inventan.

```markdown
# Recursos pendientes — <proyecto>

Estado: <n> pendientes · <n> recibidos. Última actualización: <fecha>.

| Id | Para qué sirve | Dónde se ve | Archivo (ruta destino) | Formato y tamaño | Variantes | Alt propuesto | Estado |
|---|---|---|---|---|---|---|---|
| banner | Portada del README | Parte superior | `docs/assets/banner-light.png`, `banner-dark.png` | PNG 1600×560 (y @2x opcional) | claro y oscuro | "<qué comunica>" | pendiente |

## Cómo entregarlos
Súbelos a la conversación o déjalos en la ruta indicada con ese nombre.

## Mientras tanto
El README no enlaza imágenes que no existen. Deja el marcador `<!-- pendiente: banner -->` en su lugar; la validación exige retirarlo antes de publicar.

## Qué no se hace
No se generan, editan ni recolorean tus imágenes. No se tocan los metadatos de ningún archivo.
```

Reglas de uso:

1. Un recurso por fila, con ruta destino exacta y dimensiones concretas.
2. Pedir ambas variantes (claro y oscuro) solo si la imagen tiene fondo o color propio.
3. Cuando llegue un archivo, marcar la fila como recibida y quitar el marcador del README.
4. No pedir más imágenes de las que el diseño justifica (`direccion-visual.md`).
