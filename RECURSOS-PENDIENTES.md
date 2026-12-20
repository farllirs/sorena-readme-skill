# Recursos pendientes — imágenes del titular

Las imágenes de este proyecto son tuyas. Hasta que aportes las tuyas, las derivadas por Claude quedan como **provisionales** y registradas en `identity/procedencia.json`. No se borra nada y no se tocan los metadatos de ningún archivo.

## Estado actual

Comprobado con `node tools/recursos/verificar.mjs`:

| Estado | Archivos | Qué son |
|---|---|---|
| original | 6 | Los 3 SVG que entregaste y 3 copias exactas (verificadas por hash) |
| provisional | 18 | Procesados o compuestos por Claude con tu arte |

La tabla de comparación de nombres (`exploracion-nombres`) se borró al elegir SORENA y sus dos entradas se quitaron de `identity/procedencia.json` (2026-12-20).

## Lo que necesito de ti

### 1. Iconos para fondo oscuro (3)

`soi-dark.svg`, `rena-dark.svg`, `nagi-dark.svg` en `identity/iconos/dark/` (se renombran como `*-amber-dark`, etc. si prefieres seguir el patrón actual).

Hoy son una recoloración mía que solo cambia el relleno: Soi `#A7A5F4`, Rena `#E8506A`, Nagi sin cambio. Si te sirven, dime "conservar" y se registran como aprobados.

### 2. Marcas en PNG (6)

`soi`, `rena` y `nagi`, cada uno en versión clara y oscura, en `identity/marca/png/`.

- 128 px de ancho, fondo transparente.
- Nombre: `soi-light-128.png`, `soi-dark-128.png`, y así.

Hoy los exporté yo con resvg.

### 3. Banner (6)

En `identity/banner/`: `svg/` claro y oscuro, y `png/` claro y oscuro a 1x y 2x. Tamaño 1600×560.

Hoy es una composición mía con tus iconos. Dime si prefieres aportar tu propio banner o conservar esta composición.

## Cómo entregarlos

Súbelos a la conversación o ponlos en la ruta indicada con ese nombre. Al recibirlos actualizo `identity/procedencia.json` y tus archivos pasan a `original`.

## Qué no voy a hacer

- Generar imágenes nuevas por mi cuenta.
- Editar tus originales.
- Eliminar ni reescribir credenciales o metadatos de ningún archivo. La forma de evitar confusión de autoría es que las imágenes del repositorio sean archivos tuyos.

## Sobre las credenciales C2PA

Los archivos de imagen que se entregan sueltos desde la carpeta de salida reciben automáticamente credenciales de contenido C2PA de Anthropic: declaran que Claude entregó el archivo y que puede haberlo creado o modificado. No las añade este proyecto.

En el zip del repositorio hay hoy **0 archivos con credenciales** (comprobado). El registro de procedencia deja constancia de qué es tuyo y qué procesó Claude, para que nadie confunda las autorías.
