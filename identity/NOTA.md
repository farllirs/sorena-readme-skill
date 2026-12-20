# Banner de identidad — colectivo Soi · Rena · Nagi

## Nombre propuesto (provisional)
**SORENA** = **SO**i + **RE**na + **NA**gi. Es una propuesta, no una decisión: el nombre sigue editable
(`node fuente/build.mjs NOMBRE "DESCRIPTOR"`). La comparación de los cinco candidatos está en
`banner/png/exploracion-nombres.png`. No se verificó disponibilidad del nombre ni de marcas.

## Concepto
Cada sílaba del nombre toma el color de su personaje y el orden de los iconos sigue ese orden
(SO → Soi, RE → Rena, NA → Nagi), así el nombre y los iconos se leen como una sola pieza.
Los iconos son los SVG originales sin redibujar, sobre tarjetas con la misma presencia cada uno.

## Paleta
| Uso | Claro | Oscuro |
|---|---|---|
| Fondo | `#F5F2EB` | `#0D0E14` |
| Tarjeta | `#FDFBF7` | `#171926` |
| Líneas | `#D9D3C6` | `#2B2E40` |
| Texto / tinta | `#12103B` | `#F2EFE8` |
| Texto secundario | `#6A6878` | `#9497AB` |
| Icono Soi | `#12103B` (original) | `#A7A5F4` (alternativo) |
| Icono Rena | `#C41E3A` (original) | `#E8506A` (alternativo) |
| Icono Nagi | `#F59E0B` (original) | `#F59E0B` (original) |
| Sílabas del nombre | SO `#12103B`, RE `#C41E3A`, NA `#CC6C04` | SO `#B9B7F7`, RE `#EE6A82`, NA `#F5A524` |

El azul original de Soi desaparece sobre fondo oscuro, por eso la variante oscura usa un tono alternativo
más claro; la silueta no cambia. El ámbar del texto sobre claro es más profundo que el del icono para mantener contraste.

## Entregables
- `banner/svg/sorena-banner-light.svg`, `banner/svg/sorena-banner-dark.svg`: vectoriales editables (1600×560, texto convertido a trazados).
- `banner/png/sorena-banner-light.png`, `banner/png/sorena-banner-dark.png`: 1600×560.
- `banner/png/sorena-banner-light@2x.png`, `banner/png/sorena-banner-dark@2x.png`: 3200×1120.
- `banner/svg/exploracion-nombres.svg` y `banner/png/exploracion-nombres.png`: comparación de nombres.
- `iconos/dark/*-dark.svg`: copias nuevas de los iconos con el tono oscuro. Los tres SVG originales no se modificaron.
- `fuente/build.mjs`, `fuente/board.mjs` (rutas configurables con las variables `MR_ROOT`, `ASSETS` y `OUT`; los valores por defecto son los del entorno de creación): generador del banner (sin relación con el Skill).

## Tipografía
Noto Serif Bold (nombre) y JetBrains Mono (etiquetas), ambas SIL OFL 1.1, incluidas en minasuki-render.

## Uso en GitHub (claro/oscuro automático)
```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="identity/banner/png/sorena-banner-dark@2x.png">
  <img alt="SORENA" src="identity/banner/png/sorena-banner-light@2x.png" width="100%">
</picture>
```


## Ubicación en este repositorio

Los tres SVG originales están en `iconos/originales/` y no se modifican. Los PNG y SVG del banner están en `banner/`.

## Metadatos de procedencia

Los archivos de imagen que se entregan a través de la carpeta de salida reciben automáticamente credenciales de contenido C2PA de Anthropic ("Claude provided this file at the request of a user and may have created or modified the file contents"). No los añade el generador. Las fuentes de este repositorio se regeneran limpias desde los originales; si copias archivos desde la carpeta de salida, esos metadatos viajan con ellos. Los tres SVG de `iconos/originales/` son los entregados por el titular y no se tocan.
