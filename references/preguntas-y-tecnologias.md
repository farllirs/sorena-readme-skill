# Antes de crear una página

Preguntar en un solo mensaje corto, solo lo que no se sepa, y esperar la respuesta:

1. ¿Es la web de un paquete o repositorio, o una web desde cero sin relación con ninguno?
2. ¿Qué tipo de página y qué debe hacer el visitante?
3. ¿HTML, React o Next? (mostrar la tabla)
4. ¿Estilo, colores, cantidad de movimiento y referencias?
5. ¿Personajes SORENA, propios o ninguno?

Si viene de un repositorio: extraer primero, proponer plantilla y pedir confirmación.

| | HTML | React (con Vite) | Next (exportación estática) |
|---|---|---|---|
| Ventajas | sin instalación ni compilación; ligero; fácil de publicar | componentes reutilizables; mucho ecosistema; bueno para interfaces con estado | rutas y HTML prerenderizado; bueno para SEO; fuentes integradas |
| Desventajas | repetir partes; el estado complejo cuesta | requiere compilar; el contenido depende de JavaScript | más pesado y complejo; cuidado con código que usa `window` |
| Dependencias base | ninguna | react, react-dom, vite, @vitejs/plugin-react | next, react, react-dom |
| GitHub Pages | directo | compilar y subir `dist/` | compilar y subir `out/` |
| Conviene para | landing, producto, portafolio | app o panel | documentación o sitio de varias páginas |

Complementos (three, gsap, lenis, colorthief) solo si la función elegida los necesita, con versión fija.

Compatibilidad por función: `node tools/pagina/plan.mjs --tec react --funciones "gooey blob,ink fill"`.
Ninguna función se descarta por la tecnología sin antes proponer una adaptación o emulación y decirlo.
