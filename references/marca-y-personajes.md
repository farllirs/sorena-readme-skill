# El guiño SORENA: marca discreta con los iconos

Un detalle opcional con uno o los tres iconos (Soi, Rena, Nagi) dentro de un README. Da identidad sin invadir el diseño. Se elige o se sortea con una semilla estable.

Herramienta: `node tools/marca/elegir.mjs`. Configuración: `identity/marca/marca.json`. Recursos: `identity/marca/`.

## Reglas

1. **Solo con derecho a usarlo.** Mientras la licencia de los personajes esté pendiente (`identity/LICENCIA-PERSONAJES.md`), la marca va **solo en proyectos del titular**. Se sabe por tres vías: la persona lo declara (`--es-mio`), el extractor detecta una cuenta o alias del titular (`farllirs` en `repositorio`/`autoria`/`web`; `xzp` o `nyxur` en `autoria`; ámbito npm `@nyxur/` en el nombre), o nada de eso y entonces **no se coloca**. Para otras personas se abre solo cuando el titular lo habilite (`terceros_permitidos`).
2. **Discreta, no invisible.** "Escondido" significa pequeño y plegado (por ejemplo dentro de un `<details>` cerrado), nunca oculto al renderizado. No se usan comentarios HTML, píxeles transparentes ni texto del color del fondo para firmar. Es la diferencia con las marcas de agua casi invisibles que se encontraron en la referencia estudiada.
3. **Siempre informada.** El informe final dice qué icono, dónde y cómo quitarlo. Nunca queda una marca que la persona no sepa que existe.
4. **Elegida o sorteada con semilla.** Por defecto el icono y la ubicación salen de un hash del nombre del proyecto: el mismo proyecto da siempre el mismo resultado y regenerar no cambia la marca. La persona puede imponer icono (`soi`, `rena`, `nagi`, `los-tres`) y ubicación, o pedir `ninguno`.
5. **Una sola marca por README.**
6. **Alt text descriptivo** y variante clara/oscura (`<picture>` con `prefers-color-scheme`, método documentado).
7. **Recursos dentro del proyecto.** Se copian a la carpeta del proyecto (por defecto `assets/sorena/`). No se enlazan desde otro repositorio ni servicio.
8. **Arte intacto.** Los originales no se recolorean ni se redibujan. Las variantes oscuras y los PNG de esta carpeta son **provisionales** (los procesó Claude) hasta que el titular aporte los suyos: ver `RECURSOS-PENDIENTES.md`.
9. **Activos generados.** Las piezas de `tools/activos/` (tarjetas, insignias, portada, animación) son complementos generados por el agente, no iconos ni arte de los personajes; no deben recortar, recolorear ni imitar los iconos originales. Si un activo generado incluye el guiño, sigue estas mismas reglas y se informa igual.
10. **No confundir con la marca del proyecto.** El icono o logotipo propio que detecta el extractor (`recursosVisuales.marca`) pertenece al proyecto y se reutiliza tal cual, sin recolorear; el guiño SORENA es aparte, discreto y solo para proyectos del titular. La vista previa muestra el icono o logo detectado en la cabecera cuando existe.

## Ubicaciones

| Ubicación | Qué es | Dónde |
|---|---|---|
| `pie` | icono pequeño al final | después de la última sección |
| `separador` | icono entre dos secciones | donde la persona prefiera |
| `secreto` | icono dentro de un `<details>` cerrado con una pista mínima | cerca del final |

Los fragmentos usan solo funciones marcadas como documentadas (`picture`, `source media`, `details`). El atributo `width` de `<img>` sigue **sin verificar** y el selector lo avisa.

## Tamaño

Prueba propia con los PNG de 128 px sobre fondo claro y oscuro: a 24–32 px los iconos de línea (Soi, Nagi) pierden el detalle. El mínimo configurado es **40 px**; los valores por defecto son 56 (`pie`), 64 (`separador`) y 72 (`secreto`).

## Uso

```bash
# 1) analizar el proyecto
node tools/extractor/extract.mjs <ruta> --out /tmp/brief
# 2) decidir la marca (detecta si es del titular a partir del brief)
node tools/marca/elegir.mjs --brief /tmp/brief/project-brief.json
# o declarar que es propio y fijar la elección
node tools/marca/elegir.mjs --proyecto mi-proyecto --es-mio --icono rena --ubicacion secreto --pista "psst"
```

Salida: `markdown` (el fragmento), `archivos_a_copiar`, `informe` (para entregar a la persona) y `avisos`. Código de salida `3` si el proyecto no está autorizado.

## Qué sigue pendiente

- Licencia y página de los personajes.
- Confirmar los nombres oficiales de los personajes (las cuentas titulares ya están confirmadas).
- Decidir si algún día se abre a terceros.
- Probar en un repositorio real cómo se ve el `<details>` y el `width`.
