# Catálogo de funciones para la skill

Notas transcritas y organizadas a partir de las capturas. Se conservan los nombres técnicos y parámetros originales; las descripciones se expresan en español para facilitar su consulta.

## Catálogo: texto y tipografía

- **Función:** Scramble
  **Descripción:** Las letras se mezclan y cambian de posición.

- **Función:** Text mask
  **Descripción:** El video se muestra dentro de las letras.

- **Función:** Marquee
  **Descripción:** Cinta de texto en movimiento continuo que no se detiene.

- **Función:** Variable weight
  **Descripción:** El grosor de la tipografía cambia al pasar el cursor.

- **Función:** Split text
  **Descripción:** Separa el texto para animar o tratar cada letra individualmente.

- **Función:** Kerning óptico del icono de reproducción
  **Descripción:** Ajustar la posición del icono de play para que se vea centrado ópticamente.

- **Función:** Kerning entre A y V
  **Descripción:** Corregir el espacio entre las letras A y V.

- **Función:** Palabra huérfana
  **Descripción:** Usar `text-wrap: pretty` en títulos para evitar que quede una palabra aislada en la última línea.

- **Función:** `text-wrap: balance`
  **Descripción:** Equilibrar los saltos de línea de los títulos.

- **Función:** Parejas tipográficas
  **Descripción:** Usar una combinación de fuentes de Google Fonts: Fraunces para títulos y Manrope para texto; Instrument Serif y Geist; Bricolage Grotesque e Inter; Space Grotesk para títulos y Space Mono para datos; o Syne para títulos y DM Sans para texto.

## Catálogo: navegación y paneles

- **Función:** Safe triangle
  **Descripción:** Crear un área segura para que los submenús no se cierren mientras el cursor se mueve hacia ellos.

- **Función:** Mega menú
  **Descripción:** Al pasar el cursor sobre una opción de navegación, abrir un panel de ancho completo con tres columnas de enlaces y una imagen destacada. Aparece en 150 ms y se cierra al salir con el cursor o al presionar Esc.

- **Función:** Sidebar colapsable
  **Descripción:** Permitir que la barra lateral se reduzca de 240 px a 72 px y muestre solo iconos. Incluir tooltips al pasar el cursor y guardar el estado en `localStorage`.

- **Función:** Indicador deslizante de pestañas
  **Descripción:** Añadir un indicador en forma de píldora que se deslice y cambie de tamaño debajo de la pestaña activa, con una transición spring de 300 ms.

- **Función:** Scroll horizontal de productos
  **Descripción:** Al desplazarse hacia abajo, hacer que la familia de productos avance horizontalmente, con una etiqueta como «¡RUÉDALO!».

- **Función:** Menú desplegable de papel
  **Descripción:** Crear una pestaña en la esquina superior con el texto «TIRA DE MÍ». Al arrastrarla hacia abajo, despliega el menú como una tira de cinta y vuelve a su posición con un movimiento elástico. La captura sugiere usar GSAP Draggable.

## Catálogo: botones y controles

- **Función:** Ghost
  **Descripción:** Botón que muestra únicamente el borde.

- **Función:** Split button
  **Descripción:** Combina una acción principal con un menú desplegable.

- **Función:** Segmented
  **Descripción:** Control que permite elegir una opción entre varias.

- **Función:** Toggle
  **Descripción:** Control para alternar entre encendido y apagado.

- **Función:** FAB
  **Descripción:** Botón de acción flotante y redondo.

- **Función:** Liquid fill
  **Descripción:** El botón se llena como un vaso.

- **Función:** Glow border
  **Descripción:** Un resplandor recorre el borde.

- **Función:** Shine
  **Descripción:** Un brillo cruza el botón.

- **Función:** Ripple
  **Descripción:** Una onda se expande desde el punto del clic.

- **Función:** Morph to loader
  **Descripción:** El botón cambia de estado: botón → carga → confirmación (check).

- **Función:** Magnificación de dock
  **Descripción:** Crear un dock estilo macOS cuyos iconos aumenten hasta 1,6× al acercar el cursor; los iconos vecinos también crecen gradualmente. Usar solo `transform`.

- **Función:** Anticipación al presionar
  **Descripción:** Reducir el botón a escala 0,96 durante 80 ms antes de ejecutar la acción.

## Catálogo: formularios

- **Función:** Floating labels
  **Descripción:** Al enfocar un campo o cuando contiene un valor, el placeholder se reduce y se mueve por encima del campo. Transición `ease` de 150 ms.

- **Función:** Validación en línea
  **Descripción:** Validar mientras la persona escribe, después de una pausa de 400 ms. Mostrar una marca verde cuando el dato sea válido y una indicación roja breve debajo del campo si no lo es; no validar únicamente al enviar.

- **Función:** Entrada OTP segmentada
  **Descripción:** Crear seis casillas, una por dígito. Avanzar automáticamente, regresar con retroceso, completar todas las casillas al pegar el código y mostrar teclado numérico en móviles.

- **Función:** Selector de precio en vivo
  **Descripción:** Añadir un control de rango cuyo precio se actualice en tiempo real al arrastrarlo y se muestre con formato de moneda.

- **Función:** Una pregunta por pantalla
  **Descripción:** Convertir el formulario de contacto en un flujo de una pregunta por pantalla, con una pregunta destacada, Enter para continuar y barra de progreso superior.

- **Función:** Textarea adaptable
  **Descripción:** Usar `field-sizing: content` para que el área de texto ajuste su tamaño al contenido.

## Catálogo: estados y accesibilidad de interfaz

- **Función:** Empty state
  **Descripción:** La pantalla vacía explica qué puede hacer la persona a continuación.

- **Función:** Skeleton
  **Descripción:** Mostrar una silueta de contenido mientras la información está cargando.

- **Función:** Página 404 con salida
  **Descripción:** Incluir botones que ayuden a volver o encontrar otra sección.

- **Función:** Offline banner
  **Descripción:** Mostrar un aviso cuando no hay conexión.

- **Función:** Aviso emergente
  **Descripción:** Hacer que el aviso entre con `@starting-style`; por ejemplo, comenzar con opacidad 0 y desplazamiento de 20 px.

- **Función:** Acordeón CSS
  **Descripción:** Crear un acordeón con `interpolate-size: allow-keywords`.

- **Función:** Select nativo estilizado
  **Descripción:** Usar `select` y `::picker(select)` con `appearance: base-select`.

- **Función:** Header adhesivo con desenfoque
  **Descripción:** Mantener el encabezado fijo arriba. Con una container query `scroll-state(stuck: top)`, aplicar `backdrop-filter: blur(12px)` a la barra cuando quede adherida. La captura propone resolver estos componentes solo con CSS, sin JavaScript.

## Catálogo: tema oscuro y preferencias de color

- **Función:** Circle reveal
  **Descripción:** Revelar el nuevo tema con un círculo que crece desde el botón.

- **Función:** Sun/moon switch
  **Descripción:** Transición del icono de sol a luna al cambiar de tema.

- **Función:** Crossfade
  **Descripción:** Fundir gradualmente los colores entre los temas.

- **Función:** Pull cord
  **Descripción:** Cambiar el tema mediante un interruptor visual inspirado en una lámpara con cuerda.

- **Función:** Tema automático
  **Descripción:** Usar `prefers-color-scheme` para seguir la preferencia de tema del dispositivo.

- **Función:** Color dominante ambiental
  **Descripción:** Al cambiar la foto del producto, calcular su color dominante con un canvas (promediando píxeles o usando ColorThief) y guardarlo en la variable CSS `--ambiente`. Usar ese color en el fondo. La captura propone duplicar la imagen de fondo con `blur(80px)`, `saturate(1.6)` y opacidad 0,7. Registrar `--ambiente` con `@property` para que la transición al nuevo color dure 600 ms.

## Catálogo: fondos y efectos visuales

- **Función:** Mesh gradient
  **Descripción:** Fondo animado a pantalla completa con cuatro manchas de color suaves que se desplazan lentamente: `#2BFF4F`, `#00B3FF`, `#7A5CFF` y `#FF5AA0`. Implementación propuesta solo con CSS, sin video y con un peso menor de 2 KB.

- **Función:** Aurora
  **Descripción:** Cintas desenfocadas de luz verde y violeta que se mueven lentamente detrás del hero. Usar solo CSS y respetar `prefers-reduced-motion`.

- **Función:** Grano animado
  **Descripción:** Superponer ruido tipo grano de película en toda la página mediante una imagen PNG pequeña, movida con una animación `steps()` y opacidad de 8 %. La capa no debe recibir eventos del puntero.

- **Función:** Dithering
  **Descripción:** Renderizar el gradiente del hero como un patrón de píxeles con dithering Bayer 4×4 en un canvas, usando únicamente los dos colores de marca.

- **Función:** Rejilla de puntos interactiva
  **Descripción:** Dibujar una cuadrícula de puntos en canvas que aumenten de tamaño y brillo cerca del cursor o del dedo en móvil, y vuelvan gradualmente a su estado original al alejarse.

- **Función:** Sombra gris sucia
  **Descripción:** En vez de una sombra gris neutra, usar una sombra teñida de color.

- **Función:** Textura de papel arrugado
  **Descripción:** Aplicar textura de papel arrugado, tipografía condensada de gran tamaño y tiras de cinta para sujetar bloques.

## Catálogo: animación y movimiento

- **Función:** Principios de animación
  **Descripción:** Usar `cubic-bezier(0.22, 1, 0.36, 1)` para las entradas, nunca movimiento lineal. Hacer que tarjetas y elementos de listas aparezcan en secuencia con 60 ms de diferencia. Añadir anticipación a los botones, seguimiento de 8 px del contenido al detenerse un panel y overshoot en modales y avisos (escala 1,04 y luego 1, con spring de stiffness 300 y damping 20). Mantener duraciones entre 200 y 500 ms y respetar `prefers-reduced-motion`.

- **Función:** Marquee direccional
  **Descripción:** Hacer que una banda de texto grande cambie de dirección cuando cambia la dirección del scroll. La captura menciona Lenis.

- **Función:** Rollo de cinta 3D
  **Descripción:** Mostrar un rollo de cinta 3D en el hero que rote con el movimiento del ratón y el scroll. La captura propone Three.js.

## Catálogo: imágenes y rendimiento

- **Función:** Conversión a AVIF con fallback
  **Descripción:** Convertir las fotos a AVIF y proporcionar una alternativa JPG dentro de `<picture>`.

- **Función:** Variantes responsivas con `srcset`
  **Descripción:** Crear tres tamaños por foto (480, 1280 y 2400 px) y utilizar `srcset` y `sizes`.

- **Función:** Carga diferida
  **Descripción:** Usar `loading="lazy"` en las imágenes que estén debajo del primer pantallazo.

- **Función:** Prioridad de la imagen hero
  **Descripción:** No aplicar lazy loading a la imagen del hero y asignarle `fetchpriority="high"`.

- **Función:** Dimensiones de imagen
  **Descripción:** Definir `width` y `height` en cada etiqueta `<img>` para evitar saltos de contenido durante la carga.

- **Función:** WebP al doble del tamaño
  **Descripción:** Preparar las imágenes WebP al doble del tamaño de visualización.

## Catálogo: principios de diseño y construcción

- **Función:** Movimiento solo cuando aporta
  **Descripción:** Nada se mueve en reposo; reservar el movimiento para interacciones o información útil.

- **Función:** Simplificar la interfaz
  **Descripción:** Quitar los elementos que no aporten.

- **Función:** Hover discreto
  **Descripción:** Al pasar el cursor, cambiar solo el color.

- **Función:** Diagnóstico de una sección
  **Descripción:** Describir la sección, indicar qué está mal y explicar cómo corregirlo.

- **Función:** Componentes CSS sin JavaScript
  **Descripción:** La captura propone crear con CSS un select nativo estilizado, un acordeón que anime su tamaño, un aviso emergente, un textarea adaptable y un encabezado adhesivo con desenfoque.

## Catálogo: ejemplo de página de producto

- **Función:** Página de una sola vista para la marca ficticia TIRA
  **Descripción:** Crear una página de una sola vista para una marca inventada de cinta adhesiva, inspirada en la estructura y sensación de sweet-tape.com de bikebear, pero sin copiar su marca, contenido ni colores. El ejemplo especifica una pestaña superior que despliega el menú como una cinta, un rollo de cinta 3D en el hero, una banda de texto que invierte su dirección según el scroll, una sección de productos con desplazamiento horizontal y textura de papel arrugado con cinta adhesiva. Paleta de ejemplo: rosa chicle `#FF5FA2`, granate `#4A0E23` y crema `#FFF4E6`. Respetar `prefers-reduced-motion`.

---

# Funciones añadidas por Claude (aprobadas)

Son variables: la skill las activa según el tipo de página y los gustos de la persona.

## Añadidas: repositorio a web

- **Función:** Una fuente, dos salidas
  **Descripción:** El contenido se escribe una vez y genera README y web. Lo que GitHub no soporta se reemplaza por una versión estática.

- **Función:** Detector de tipo de proyecto
  **Descripción:** Leer el repositorio, proponer una plantilla (librería, CLI, app, portafolio o producto) y pedir confirmación. En una web desde cero, se pregunta el tipo de página.

- **Función:** Changelog a línea de tiempo
  **Descripción:** Convertir `CHANGELOG` o releases en una historia de versiones filtrable.

- **Función:** Terminal reproducible
  **Descripción:** Mostrar comandos reales y su salida como animación. En README, como SVG animado.

- **Función:** Archivo llms.txt
  **Descripción:** Generar un resumen del proyecto para asistentes de IA. Es una convención, no un estándar.

## Añadidas: navegación

- **Función:** Paleta de comandos Ctrl K
  **Descripción:** Buscador flotante para saltar a secciones y ejecutar acciones, como cambiar el tema. Solo web.

- **Función:** Índice que sigue la lectura
  **Descripción:** Resaltar en el menú lateral la sección visible. Variante para Sidebar colapsable.

- **Función:** Transiciones entre páginas
  **Descripción:** Usar `@view-transition` como mejora opcional; Firefox no la soporta entre documentos.

## Añadidas: contenido

- **Función:** Copiar código
  **Descripción:** Botón en cada bloque de código con confirmación. GitHub ya lo incluye en el README.

- **Función:** Comparador antes y después
  **Descripción:** Deslizador sobre dos capturas.

- **Función:** Cuadrícula bento
  **Descripción:** Tarjetas de distintos tamaños según importancia, reacomodadas con container queries.

- **Función:** Visor de capturas
  **Descripción:** Ampliar imágenes con `<dialog>`, teclado y Esc.

## Añadidas: movimiento

- **Función:** Barra de lectura
  **Descripción:** Progreso ligado al scroll con `animation-timeline`, sin JavaScript.

- **Función:** Trazo SVG que se dibuja
  **Descripción:** Diagramas o logos que se trazan una vez. Sirve en README como imagen; respetar `prefers-reduced-motion`.

## Añadidas: calidad, color y tipografía

- **Función:** Semáforo de contraste
  **Descripción:** Medir texto y fondo en tema claro y oscuro, y corregir antes de entregar (WCAG).

- **Función:** Paleta desde un color
  **Descripción:** Generar tonos en OKLCH a partir de un color. Variante que complementa Color dominante ambiental.

- **Función:** Tipografía fluida
  **Descripción:** Tamaños con `clamp()` que escalan entre móvil y escritorio.

- **Función:** Prueba en tres anchos
  **Descripción:** Revisar a 390, 768 y 1440 px antes de entregar.

- **Función:** Presupuesto de peso
  **Descripción:** Fijar límites de peso y carga, y avisar si el 3D o el video los superan.

- **Función:** Revisor de enlaces y datos
  **Descripción:** Comprobar enlaces y anclas, y que cada cifra tenga fuente, sin inventar.

## Añadidas: decisiones revisadas con el usuario

- **Función:** Identidad visual guardada
  **Descripción:** Guardar colores y fuentes en un archivo local del usuario y reutilizarlo en la web y en las imágenes del README. La persona puede dar sus colores o fuentes, o decir «me gustan los colores de esta página» y pasarla como referencia. Incluir una interfaz sencilla para probar la escala de colores y las fuentes en una página de ejemplo realista antes de guardar. Si el entorno no permite escribir en la carpeta de la skill, guardar el archivo en el proyecto y entregarlo al usuario.

- **Función:** Vista previa por entornos
  **Descripción:** Mejorar la vista previa para que no muestre solo el `.md`. Detectar las herramientas del proyecto (HTML, React, Next u otras), instalar sus dependencias, ejecutar la página en local y mostrarla en distintos entornos (móvil, tableta, escritorio, claro y oscuro). Un túnel para abrirla desde otro dispositivo es opcional y se crea solo si el usuario lo pide. Publicar (por ejemplo en GitHub Pages, que solo admite sitios estáticos) es un paso aparte.

- **Función:** Tarjeta para compartir
  **Descripción:** Crear la imagen de vista previa del enlace. Analizar cada parte de la página, elegir lo más representativo de cada una y componer una tarjeta que dé la mejor primera impresión, sin recargarla. Mostrarla al usuario antes de usarla.

- **Función:** Precarga por intención
  **Descripción:** Preparar la página siguiente cuando la persona muestra intención de abrirla. Usar Speculation Rules en Chromium; en otros navegadores, un respaldo que descargue la página al pasar el cursor o al tocar el enlace. No precargar con ahorro de datos activo.

- **Función:** Pestañas sincronizadas
  **Descripción:** Al elegir npm, pnpm o yarn, cambiar todos los ejemplos. Activar solo en proyectos con paquete publicado en el registro de npm; basta publicarlo una vez para instalarlo con los tres. Si no está publicado, mostrar las instrucciones desde el repositorio y explicar cómo publicarlo si el usuario quiere.

- **Función:** Foco de luz en el panel de presentación
  **Descripción:** Luz que sigue el cursor, solo en el panel de presentación, nunca en toda la página. Activar solo si se detecta mouse (`hover: hover` y `pointer: fine`); en celular queda desactivada. La vista previa incluye un modo de prueba que simula el mouse con el dedo.

- **Función:** Traducción por puente
  **Descripción:** El español es la base. Los textos de la página se conectan a un archivo puente, con la extensión propia del usuario, enlazado al archivo en inglés, conservando el contexto de cada texto. Si el dispositivo está en inglés, la página cambia sola; si falta una traducción, muestra el español. Pedir al usuario un ejemplo de sus archivos antes de implementarlo. No aplica al cambio automático dentro de un README.

---

# Cómo usar este catálogo

- **Entradas:** repositorio a web, o web desde cero.
- **Antes de construir:** preguntar tipo de página, estilo, colores, cantidad de movimiento y referencias.
- **Variantes:** las funciones parecidas son opciones de estilo. Elegir las que encajen, sin usarlas todas a la vez.
- **Reglas en conflicto:** «Nada se mueve en reposo» y «Hover discreto» aplican al perfil sobrio; el perfil expresivo admite fondos y botones animados.
- **Siempre:** accesibilidad, rendimiento y `prefers-reduced-motion`.

## Notas de soporte (diciembre de 2026)

- Acordeón con `interpolate-size`, Select con `base-select`, Header con `scroll-state` y Textarea con `field-sizing` necesitan respaldo: el soporte no es igual en todos los navegadores.
- En un README de GitHub no funcionan el JavaScript ni los estilos propios; usar imagen o SVG.

## Añadidas: segunda tanda

- **Función:** Gooey blob
  **Descripción:** Mancha líquida.

- **Función:** Cursor swarm
  **Descripción:** Enjambre de cursores.

- **Función:** Ink fill
  **Descripción:** Tinta que llena.

- **Función:** Pinned scroll
  **Descripción:** Sección fija.

- **Función:** Draggable cards
  **Descripción:** Cartas arrastrables.

- **Función:** Shimmer
  **Descripción:** Brillo que recorre el skeleton.

- **Función:** Top progress bar
  **Descripción:** Barra superior mientras carga o se navega.

- **Función:** Optimistic UI
  **Descripción:** Mostrar la acción como hecha y revertir con aviso si falla. Nunca para pagos ni borrados definitivos.

## Atención y rediseño

- Lo importante respira y contrasta; más importante, más grande; base neutra y color concentrado en acciones o datos clave. No obliga a webs grises o negras.
- Proceso: 1) auditar qué falla; 2) proponer una dirección con identidad propia; 3) ajustar en orden (estructura, color, movimiento).

## Fuera de servicio temporalmente

- Función parecida a HyperFrames: depende de una opción del motor del titular que aún no está añadida. No ofrecerla ni simularla.

# Pendientes de decisión (no activar todavía)

Revelar al hacer scroll

# Descartadas

- Mapa README → web
- Popover anclado (choca con los menús que ya están)
