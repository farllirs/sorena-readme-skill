# Efectos web: catálogo

| Efecto | Estado | Necesita | Respaldo |
|---|---|---|---|
| `hero-profundidad` | incluido | foto + mapa de profundidad | foto fija |
| `progreso` de lectura | incluido (CSS) | nada | sin barra |
| `revelado` por scroll | incluido | nada | todo visible |
| `inclinacion` 3D de tarjetas | incluido | puntero | tarjeta plana |
| `transiciones` entre páginas | incluido (CSS) | dos páginas o más | navegación normal |
| Escena 3D con modelo | guía, se escribe a medida | modelo .glb y librería con versión fija | imagen del producto |
| `video-scroll` | incluido | video corto | fotograma fijo |
| `comparador` antes/después | incluido | dos imágenes | las dos apiladas |

## Hero con profundidad
- Mapa en grises, mismo encuadre que la foto: blanco cerca, negro lejos.
- Desplazamiento máximo 24 px, con suavizado. Ratón en escritorio, `deviceorientation` en teléfono.
- iPhone exige un toque para pedir permiso; el botón aparece solo ahí.
- La inclinación requiere HTTPS o 127.0.0.1.
- Bordes muy marcados en el mapa producen estiramientos: difuminar un poco el mapa.
- No generar la foto ni el mapa: los aporta la persona.

## Reglas
Atender movimiento reducido, dejar contenido legible sin JavaScript y probar en un teléfono real antes de afirmar que funciona.
