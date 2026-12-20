# SVG en README de GitHub

Estado: **investigación de terceros y estándares web; sin prueba en GitHub.** Consultado el 2026-12-19.

## Qué sabemos con seguridad (estándar web)

Un SVG cargado con `<img>` se trata como imagen aislada: no ejecuta scripts, no recibe eventos del puntero y no carga recursos externos. De ahí se deduce, sin necesitar a GitHub, que dentro de un SVG de README **no hay enlaces clicables** (el enlace va en el `<a>` que envuelve a la imagen) ni JavaScript.

## Lo que afirman terceros (no verificado)

| Afirmación | Fuentes | Estado |
|---|---|---|
| La animación SMIL (`<animate>`) sobrevive | PerfectReadme, slab, ProfileKit, HyperWeave | Coinciden cuatro proyectos; sin prueba propia |
| Las fuentes web no cargan; hay que usar fuentes del sistema o convertir texto a trazados | slab | Coherente con el aislamiento de `<img>` |
| `<style>` y `@keyframes` se eliminan o se escapan | PerfectReadme, slab | **Contradice** a ProfileKit y HyperWeave |
| El filtro `feGaussianBlur`, gradientes y patrones funcionan | PerfectReadme | Sin prueba propia |
| Las imágenes pasan por un proxy (Camo) | PerfectReadme, slab, ProfileKit | Implica que un SVG commiteado queda "congelado" y que las URLs externas dependen de terceros |

## Decisiones del Skill hasta probar

1. **Estático por defecto.** Gradientes, máscaras y filtros simples; sin `<style>`, sin script, sin animación.
2. **Texto de marca a trazados.** El banner SORENA ya lo hace (`identity/fuente/build.mjs`).
3. **Fuentes del sistema para texto vivo** solo si no es de marca; declarar una pila con respaldo.
4. **Sin servicios externos para el diseño central.** Los datos "en vivo" (estrellas, estadísticas) dependen de un tercero y pueden fallar o desactualizarse; si se usan, que sea opcional y con respaldo.
5. **Tamaño:** mantener cada SVG ligero; medir y fijar un presupuesto cuando se pruebe en un repo real.
6. **Animación:** diferida. Se evalúa cuando exista una prueba reproducible y se confirmen las capacidades del motor visual.

## Activos generados por `tools/activos/`

- **SVG nativo** (`stats`, `lenguajes`, `insignias`, `separador`): cumple la regla estática (sin `<style>`, sin script, sin SMIL), lleva `<title>` y `role="img"`, usa `fill` sólido y pila de fuentes del sistema. Su soporte como `<img src="…svg">` es el de un SVG estático documentado.
- **Portada PNG/WebP/JPEG y animación GIF/APNG** (`hero`, `animacion`, `personalizado`): los rasteriza Minasuki Render, no se incrusta su HTML en el README. La animación dentro de un README de GitHub queda **sin verificar** hasta la tarea E y así se etiqueta en el manifiesto y en `activos.md`.
- El generador no añade marcas de agua ni toca metadatos; cada salida queda con su hash en `activos.json`.

## Renderizado fuera de navegador

Prueba propia (2026-12-19, resvg vía minasuki-render): `fill="rgba(255,0,0,0.5)"` y `fill="#ff0000"` con `fill-opacity="0.5"` dan el mismo píxel (255,128,128 frente a 255,127,127). La hipótesis de que `rgba()` en atributos falle en motores no navegador **no se confirmó** en resvg. Aun así, el Skill usa `fill` + `fill-opacity` por portabilidad, sin considerarlo un defecto grave de la referencia.
