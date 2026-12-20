# README de perfil personal — estrategia

Contexto: GitHub muestra el `README.md` del repositorio público `usuario/usuario` en la parte superior del perfil. Reglas de activación en `github-markdown.md`, sección "Perfil personal".

## Qué cambia respecto a un repositorio

- Tiene **una persona** como público: quién eres, qué construyes, cómo contactarte.
- Compite con la información que GitHub ya muestra (repos fijados, actividad). No la repitas.
- La personalidad es una función, no un adorno: el diseño debe sonar a la persona.

## Entradas que necesita el agente

1. Usuario de GitHub y nombre público.
2. Proyectos que quiere destacar y su estado real.
3. Tono y estética deseados (existentes: paleta, personajes, tipografía).
4. Qué NO quiere mostrar (datos personales, métricas, enlaces).
5. Idioma(s).

El extractor de perfil (futuro, ver `tools/extractor/SPEC.md`) puede leer los repos del usuario si hay acceso; si no, trabaja con lo que la persona aporte.

## Arquitectura base (adaptable)

1. **Cabecera personal:** banner o identidad visual propia, frase corta.
2. **Quién soy / qué hago:** 2–3 frases con hechos.
3. **Proyectos destacados:** tarjetas o lista con enlace, estado y una línea de qué hace.
4. **Herramientas y enfoque:** solo lo que aporta contexto, sin muro de logotipos.
5. **Contacto o dónde encontrarme:** únicamente enlaces que la persona quiera publicar.
6. **Detalle plegado:** cronología, colaboraciones, lo secundario.

## Riesgos propios del perfil

- **Estadísticas y racha de contribuciones vía servicios externos:** dependen de terceros, pueden fallar y exponen datos. Opcionales y sin vender como esenciales.
- **Datos personales:** no incluir correo, ubicación exacta ni datos de otras personas sin indicación expresa.
- **Obras de terceros:** no usar personajes o arte con derechos ajenos sin permiso; preferir arte propio (ya hay identidad SORENA).
- **Coherencia:** el perfil mezcla proyectos de estilos distintos; el diseño debe dar un hilo común sin obligar a rehacer cada proyecto.
