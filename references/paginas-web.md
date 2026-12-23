# Páginas web y presentaciones

La persona decide lo visual. El Skill propone, explica el costo de cada opción y construye la elegida.

## Guiar la elección (una pregunta por vez, solo lo que no se sepa)
1. Qué se presenta: producto, app, proyecto, portafolio o documentación.
2. Qué debe hacer el visitante: comprar, instalar, contactar, leer.
3. Cuánto movimiento quiere: ninguno, sutil o protagonista.
4. Qué material tiene: fotos, mapa de profundidad, video, modelo 3D, logotipo.

Después, ofrecer dos o tres versiones descritas en palabras y esperar la elección.

## Apartados posibles
Hero · problema y solución · características · galería · comparación · demostración · pasos · cifras verificables · preguntas · precios · descarga · contacto · créditos. Usar solo los que tengan contenido real.

## Construir
`node tools/pagina/crear.mjs <carpeta> --titulo T --modo pagina|presentacion --tema neutro|editorial|tecnico|contraste --efectos ... --secciones "A,B"`
Con paleta propia: `--tokens paleta.json` (`{"claro":[fondo,texto,acento],"oscuro":[...],"fuente":"..."}`).

Ver: `node tools/pagina/serve.mjs <carpeta>` · Revisar: `node tools/pagina/auditar.mjs <carpeta>`.
El script crea una base; adaptar maquetación, textos y apartados a la versión elegida.
