# Recursos pendientes — imágenes del proyecto

Todas las imágenes de este repositorio son diseño del titular (`farllirs`) y están registradas por hash en `identity/procedencia.json` (16 archivos, 0 credenciales C2PA). **No hay imágenes pendientes.**

## Comprobación

```bash
node tools/recursos/verificar.mjs
```

El verificador confirma que cada imagen del proyecto está registrada, que su hash no cambió y que no lleva credenciales de contenido.

## Si quieres sustituir una imagen

Coloca el archivo nuevo en la misma ruta y con el mismo nombre, y regenera el registro de procedencia con el hash actual. Los iconos originales de `identity/iconos/originales/` y los vigentes de `identity/iconos/vigentes/` se conservan intactos.

Los activos de `assets/` (portada, tarjeta de cifras, barras de lenguajes, separadores, cabeceras y animación) son generados por las herramientas del proyecto con `tools/activos/` y llevan su propio manifiesto `activos.json`; no sustituyen a tu arte de identidad.
