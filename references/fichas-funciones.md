# Fichas de funciones

Contexto de cada función del catálogo: cuándo usarla, cómo hacerla y qué cuidar. Son orientación; el código listo está en `tools/pagina/efectos/`.

## Texto y tipografía

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Scramble | títulos cortos o datos que cambian | JS que sustituye letras y termina en el texto real | texto real en aria-label; no en párrafos |
| Text mask | portadas con video propio | SVG mask o background-clip:text con video | contraste y foto de respaldo |
| Marquee | logos o mensajes secundarios | duplicar la tira y animar translate | pausa al pasar y con teclado |
| Variable weight | enlaces o titulares expresivos | fuente variable y font-variation-settings | reservar ancho para que no salte |
| Split text | entrada de un titular | un span por letra o palabra con retraso | lectores: texto completo en aria-label |
| Kerning óptico del icono de reproducción | botones de play | desplazar el triángulo 1–2 px | revisar a varios tamaños |
| Kerning entre A y V | titulares grandes y logos | font-kerning:normal o margen en un span | solo donde se note |
| Palabra huérfana | títulos y párrafos cortos | text-wrap:pretty | mejora opcional |
| text-wrap: balance | títulos de pocas líneas | text-wrap:balance | no en textos largos |
| Parejas tipográficas | definir identidad | una fuente de título y otra de texto | pocos pesos y fuente de respaldo |

## Navegación y paneles

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Safe triangle | submenús laterales | calcular el triángulo entre cursor y panel | teclado sin depender del cursor |
| Mega menú | sitios con muchas secciones | panel a lo ancho, 150 ms | Esc, foco y versión móvil |
| Sidebar colapsable | apps y documentación | 240 a 72 px y estado guardado | etiquetas accesibles en iconos |
| Indicador deslizante de pestañas | pocas pestañas | píldora que copia posición y ancho | roles y flechas del teclado |
| Scroll horizontal de productos | familia de productos visual | sticky y translateX según scroll | en móvil, carrusel nativo |
| Menú desplegable de papel | marcas lúdicas | arrastre vertical con rebote | también abrir con clic y teclado |

## Botones y controles

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Ghost | acción secundaria | borde y fondo transparente | contraste del borde |
| Split button | una acción y variantes | botón más disparador de menú | dos objetivos táctiles claros |
| Segmented | 2 a 5 opciones excluyentes | radios con estilo | etiqueta del grupo |
| Toggle | encendido o apagado inmediato | checkbox con role switch | estado visible sin solo color |
| FAB | una acción principal en móvil | botón fijo redondo | no tapar contenido; área segura |
| Liquid fill | llamada a la acción expresiva | pseudo-elemento que sube | texto legible durante el llenado |
| Glow border | destacar una tarjeta | gradiente cónico animado | solo uno por pantalla |
| Shine | llamar la atención una vez | banda que cruza al pasar | no en bucle |
| Ripple | confirmar el toque | círculo desde el punto del clic | limpiar el nodo al terminar |
| Morph to loader | envíos con espera | estados botón, carga y listo | anunciar el estado y mostrar errores |
| Magnificación de dock | barra de pocos accesos | escala según distancia, solo transform | sin efecto en táctil |
| Anticipación al presionar | botones importantes | escala 0,96 por 80 ms | no retrasar de verdad la acción |

## Formularios

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Floating labels | formularios compactos | label que sube con :placeholder-shown | label real, no solo placeholder |
| Validación en línea | registro y pago | validar 400 ms tras escribir | validar también en el servidor |
| Entrada OTP segmentada | códigos de un uso | seis casillas con pegado | autocomplete one-time-code |
| Selector de precio en vivo | planes por cantidad | input range y Intl.NumberFormat | precio real, nunca inventado |
| Una pregunta por pantalla | contacto o cuestionarios | pasos con progreso y Enter | poder volver sin perder datos |
| Textarea adaptable | mensajes libres | field-sizing:content | alto mínimo y máximo de respaldo |

## Estados y accesibilidad

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Empty state | listas sin datos | explicación y una acción | distinguir vacío de error |
| Skeleton | cargas de más de un segundo | bloques con la forma final | no usar si es instantáneo |
| Página 404 con salida | todo sitio | enlaces a inicio y secciones | responder con estado 404 |
| Offline banner | apps que dependen de red | eventos online y offline | no asegura que haya internet |
| Aviso emergente | confirmar acciones | @starting-style y popover | role status y tiempo suficiente |
| Acordeón CSS | preguntas frecuentes | details e interpolate-size | sin animación sigue funcionando |
| Select nativo estilizado | listas de opciones | appearance:base-select | respaldo al select normal |
| Header adhesivo con desenfoque | páginas largas | sticky y backdrop-filter | fondo sólido de respaldo |

## Tema

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Circle reveal | cambio de tema vistoso | view transition con clip-path | cambio directo si no hay soporte |
| Sun/moon switch | interruptor de tema | morph o cruce de dos iconos | nombre accesible del botón |
| Crossfade | cambio de tema sobrio | transición de colores | evitar transicionar todo |
| Pull cord | sitios lúdicos | cuerda arrastrable | alternativa con clic y teclado |
| Tema automático | todo sitio | prefers-color-scheme | permitir elegir y recordar |
| Color dominante ambiental | fichas de producto | promediar en canvas a una variable | imágenes del mismo origen y contraste |

## Fondos

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Mesh gradient | hero sin imagen | radiales animados en CSS | texto con contraste |
| Aurora | estilo nocturno | capas desenfocadas lentas | costo del blur en móvil |
| Grano animado | textura de marca | PNG pequeño con steps | pointer-events none y apagar al reducir movimiento |
| Dithering | estética pixel | matriz Bayer 4x4 en canvas | redibujar al cambiar tamaño |
| Rejilla de puntos interactiva | hero técnico | canvas que responde al puntero | pausar fuera de pantalla |
| Sombra gris sucia | sombras con más vida | sombra teñida del color de fondo | sutil |
| Textura de papel arrugado | estilo collage | imagen ligera y cintas | no restar legibilidad |

## Movimiento

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Principios de animación | base de todo movimiento | curvas suaves de 200 a 500 ms | respetar movimiento reducido |
| Marquee direccional | bandas de marca | sentido según el scroll | no depender de Lenis |
| Rollo de cinta 3D | hero de producto físico | Three.js cargado al final | imagen de respaldo y peso |

## Imágenes y rendimiento

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Conversión a AVIF con fallback | fotos | picture con AVIF y JPG | conservar originales |
| Variantes responsivas con srcset | fotos grandes | 480, 1280 y 2400 px | definir sizes |
| Carga diferida | imágenes bajo el primer pantallazo | loading=lazy | nunca en el hero |
| Prioridad de la imagen hero | imagen principal | fetchpriority=high | una sola |
| Dimensiones de imagen | toda imagen | width y height | evita saltos |
| WebP al doble del tamaño | pantallas densas | exportar a 2x | vigilar el peso |

## Principios

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Movimiento solo cuando aporta | perfil sobrio | animar respuesta, no decoración | choca con fondos animados |
| Simplificar la interfaz | auditoría | quitar lo que no ayuda a decidir | no borrar contenido sin avisar |
| Hover discreto | perfil sobrio | cambiar solo color | foco visible aparte |
| Diagnóstico de una sección | antes de rediseñar | describir, señalar fallo y proponer | basarse en lo visible |
| Componentes CSS sin JavaScript | sitios ligeros | APIs nativas de CSS | respaldo por navegador |
| Página de una sola vista para la marca ficticia TIRA | ejemplo de estilo expresivo | combinar cinta, 3D y marquee | no copiar marcas ajenas |

## Repositorio a web

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Una fuente, dos salidas | proyectos con README y web | un contenido, dos generadores | declarar qué se vuelve estático |
| Detector de tipo de proyecto | al partir de un repo | extractor y confirmación | no imponer plantilla |
| Changelog a línea de tiempo | proyectos con versiones | leer CHANGELOG o releases | no inventar fechas |
| Terminal reproducible | CLI | salida real animada | quitar secretos |
| Archivo llms.txt | documentación | resumen en la raíz | es convención, no estándar |

## Navegación y contenido

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Paleta de comandos Ctrl K | sitios con muchas acciones | dialog con filtro | botón visible para móvil |
| Índice que sigue la lectura | documentos largos | IntersectionObserver | marcar con aria-current |
| Transiciones entre páginas | sitios de varias páginas | @view-transition | mejora opcional |
| Copiar código | bloques de comandos | API del portapapeles | confirmar y manejar fallo |
| Comparador antes y después | rediseños y filtros | range sobre dos imágenes | mismo encuadre |
| Cuadrícula bento | varias características | grid y container queries | orden de lectura lógico |
| Visor de capturas | galerías | dialog con Esc | devolver el foco |
| Barra de lectura | artículos | animation-timeline:scroll() | sin soporte no aparece |
| Trazo SVG que se dibuja | logos y diagramas | stroke-dashoffset una vez | necesita trazos |

## Calidad e identidad

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Semáforo de contraste | antes de entregar | calcular razón WCAG en ambos temas | 4,5:1 en texto normal |
| Paleta desde un color | definir colores | escalas en OKLCH | comprobar contraste |
| Tipografía fluida | todo sitio | clamp() con rem | respetar zoom |
| Prueba en tres anchos | antes de entregar | 390, 768 y 1440 px | no sustituye un teléfono |
| Presupuesto de peso | 3D, video o muchas imágenes | fijar límite y medir | avisar, no ocultar |
| Revisor de enlaces y datos | antes de publicar | comprobar anclas y fuentes | no inventar cifras |
| Identidad visual guardada | proyectos del mismo autor | archivo local de colores y fuentes | preguntar antes de reutilizar |
| Vista previa por entornos | todo proyecto web | servidor local y marcos | instalar y abrir túnel solo con permiso |
| Tarjeta para compartir | enlaces en redes | imagen 1200x630 y metadatos | mostrarla antes |
| Precarga por intención | navegación entre páginas | Speculation Rules o prefetch | respetar ahorro de datos |
| Pestañas sincronizadas | paquetes publicados en npm | guardar el gestor elegido | no mostrar si no está publicado |
| Foco de luz en el panel de presentación | presentación en escritorio | radial que sigue el mouse | solo con hover y puntero fino |
| Traducción por puente | sitios en español e inglés | archivo puente con contexto | pedir ejemplo de sus archivos |

## Segunda tanda

| Función | Cuándo | Cómo | Cuidado |
|---|---|---|---|
| Gooey blob | fondos lúdicos | filtro SVG sobre círculos | costo del filtro |
| Cursor swarm | hero interactivo | canvas que sigue al puntero | decorativo y con pausa |
| Ink fill | titulares o progreso | background-clip:text | foco además de hover |
| Pinned scroll | explicar pasos | position:sticky | una columna en móvil si aprieta |
| Draggable cards | galerías y tableros | pointer events | teclado como alternativa |
| Shimmer | sobre un skeleton | gradiente en movimiento | quieto con movimiento reducido |
| Top progress bar | navegación y cargas | barra fija superior | es indicativa, no porcentaje real |
| Optimistic UI | me gusta, guardar, marcar | cambiar y revertir si falla | nunca pagos ni borrado definitivo |
