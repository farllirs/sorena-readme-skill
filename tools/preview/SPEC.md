# Vista previa estilo GitHub — especificación

Estado: **implementada v1.0** (2026-12-20). Guía de uso en [`README.md`](README.md); pruebas en `tests/preview/`.

## Propósito

Una página HTML que simula la interfaz de GitHub para ver el README **donde GitHub lo muestra**, antes de publicar. Debe parecerse a GitHub y, sobre todo, **ser honesta**: si una función no está comprobada en GitHub, la vista previa lo dice.

## Decisiones tomadas

| Decisión | Resultado |
|---|---|
| Dependencias | **Ninguna.** Renderizador propio en JavaScript puro: cero instalación, compatible con Termux. No se usa `markdown-it`, `marked` ni `sanitize-html`. |
| "Dos modos" | El comando arranca el servidor; la página tiene dos **vistas**: repositorio y perfil. |
| Tema | El `<picture>` se resuelve **en el servidor** según el tema elegido; el conmutador de la página no cambia la preferencia del sistema. |
| Saneado | Lista blanca aproximada; `<script>`, `<style>`, `style=""`, `on*` y `javascript:` se eliminan con aviso. |
| Mermaid, emoji, matemáticas | No emulados en v0.1; se muestran y se etiquetan. |
| Marcas de GitHub | Sin logotipos; pie "Simulación; no afiliada a GitHub". |

## Inicio

```bash
node tools/preview/serve.mjs <ruta-del-proyecto> [--readme ruta] [--vista repo|perfil] [--tema claro|oscuro] [--puerto 4173] [--usuario nombre] [--motor auto|ruta|paquete|ninguno]
```

## Qué muestra

| Vista | Contenido |
|---|---|
| Repositorio | Cabecera con nombre y etiqueta Public, pestañas inactivas, rama simulada, tabla de archivos de la raíz (carpetas primero), panel del README con Outline y Code |
| Perfil | Barra lateral con avatar genérico, nombre y bio de demostración; README en su posición |
| Paneles laterales | Auditoría, búsqueda, enlaces del manifiesto, motor y sugerencias de activos, fidelidad, comprobaciones y avisos |

## Fidelidad al render de GitHub

- Markdown tipo GFM: encabezados con ancla y duplicados `-1`, `-2`; énfasis; citas; alertas; listas y tareas; tablas; código; pies de nota; `<details>`; `<picture>`; rutas relativas y de raíz; comentarios ocultos.
- **Tema claro/oscuro conmutable:** la fuente de `<picture>` se elige en el servidor.
- **Saneado de HTML** con lista blanca aproximada; la lista real sigue sin verificar y se marca como tal.
- Cada función usada lleva una etiqueta de fidelidad de `fidelidad.json`, contrastada con `references/github-markdown.md` por una prueba.
- Si el README usa algo no soportado o no comprobado, la vista previa avisa; no lo "arregla" en silencio.

## Lo que no hace

- Mostrar como válido lo que solo funciona en un navegador local (`<style>`, JavaScript, estilos en línea): los elimina y avisa.
- Presumir de pixel-perfect: es una aproximación declarada.
- Escribir en el proyecto: es de solo lectura.
- Resaltar código, dibujar Mermaid/GeoJSON/STL ni convertir emoji.

## Comprobaciones que muestra

Rutas rotas, alt ausente, imágenes sin variante oscura (cuando el extractor lo detecta), enlaces internos a anclas inexistentes, marcadores pendientes y avisos del saneado.

## Seguridad

- Escucha solo en `127.0.0.1`.
- Solo sirve archivos dentro de la raíz; bloquea `..`, rutas absolutas, enlaces simbólicos que salgan, `.git/` y la lista de secretos del extractor.
- Solo `GET` y `HEAD`; sin escritura.

## Límites conocidos (v1.0)

- El ancho de escritorio y móvil es una referencia (1012 px y 375 px), **no medido en GitHub**.
- El ancho máximo real del contenido, la lista de HTML permitido y el comportamiento de `<picture>` en la app móvil siguen **sin verificar**.
- Un `|` dentro de código en una celda de tabla puede romper la celda.
- El énfasis con `*` y `_` cubre los casos comunes; no reproduce todas las reglas de delimitadores de GFM.
- La tabla de archivos muestra la raíz del árbol del extractor, no un explorador navegable.
