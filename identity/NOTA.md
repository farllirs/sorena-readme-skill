# Banner e identidad visual — SORENA Skill v2

## Concepto

**SORENA** = **SO**i + **RE**na + **NA**gi. El nombre, los colores de sus sílabas y los iconos se leen como una sola pieza: SO → Soi Karuse, RE → Rena Akanabe, NA → Nagí Minasuki.

La composición v2 refleja el alcance ampliado del Skill en la cabecera: **README · Perfil · Páginas · Presentaciones**. Cada tarjeta muestra el icono vigente del personaje y, en la esquina inferior derecha, su subícono discreto (gato, calavera o estrella).

Los iconos vigentes proceden de `farllirs/farllirs/personajes` y se usan tal cual, sin redibujarlos. Los originales de `iconos/originales/` se conservan intactos.

## Paleta v2

Los acentos parten de los colores reales de los iconos vigentes, con variantes de mayor contraste para texto y para fondo oscuro. Definición completa en [`paleta.json`](paleta.json).

| Uso | Claro | Oscuro |
|---|---|---|
| Fondo | `#F5F2EB` | `#0D0E14` |
| Tarjeta | `#FDFBF7` | `#171926` |
| Líneas | `#D9D3C6` | `#2B2E40` |
| Texto / tinta | `#12103B` | `#F2EFE8` |
| Texto secundario | `#6A6878` | `#9497AB` |
| Icono Soi | `#163ED1` | `#8EA2FF` |
| Icono Rena | `#BD0F53` | `#F26B9B` |
| Icono Nagí | `#FDC335` | `#FDC335` |
| Sílabas del nombre | SO `#163ED1`, RE `#BD0F53`, NA `#B36B00` | SO `#A8B8FF`, RE `#FF86AE`, NA `#FDC335` |

## Entregables

- `banner/svg/sorena-banner-light.svg`, `banner/svg/sorena-banner-dark.svg`: vectoriales editables (1600×560, texto de marca convertido a trazados).
- `banner/png/sorena-banner-light.png`, `banner/png/sorena-banner-dark.png`: 1600×560.
- `banner/png/sorena-banner-light@2x.png`, `banner/png/sorena-banner-dark@2x.png`: 3200×1120.
- `fuente/banner-v2.mjs`: generador reproducible del banner v2 (lee `iconos/vigentes/` y `paleta.json`; requiere `MR_ROOT` o `~/Minasuki Render`).
- `iconos/sorena-icono.svg`: icono oficial de la skill (anillo tricolor con Soi, Rena y Nagí y destellos).
- `sorena-carga.html`: animación de pantalla de carga sin texto, autocontenida y adaptable a claro/oscuro.
- `fuente/build.mjs`, `fuente/board.mjs`: generador de la composición anterior.

## Tipografía

Noto Serif Bold (nombre) y JetBrains Mono (etiquetas), ambas SIL OFL 1.1, incluidas en Minasuki Render. El texto de marca está convertido a trazados: el SVG no depende de fuentes web.

## Uso en GitHub (claro/oscuro automático)

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="identity/banner/png/sorena-banner-dark@2x.png">
  <img alt="SORENA Skill v2: README, perfil, páginas y presentaciones; iconos de Soi Karuse, Rena Akanabe y Nagí Minasuki" src="identity/banner/png/sorena-banner-light@2x.png" width="100%">
</picture>
```

## Procedencia

Todos los archivos de imagen del repositorio son diseño del titular y están registrados por hash en [`procedencia.json`](procedencia.json), con 0 credenciales C2PA.
