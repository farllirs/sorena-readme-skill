// SORENA — sugerencias de activos para la vista previa (nativas o con motor del titular).
// Funciones puras: no detectan ni cargan el motor; reciben el resultado de detectarMotor().
export function sugerenciasDeMotor(motor, { intentos = 0 } = {}) {
  const disponible = !!motor;
  const ruta = '<ruta-del-proyecto>';
  const base = `node tools/activos/generar.mjs ${ruta} --out ${ruta}/assets`;
  const sugerencias = [
    {
      id: 'tarjetas', titulo: 'Tarjetas y datos', requiereMotor: false,
      descripcion: 'SVG nativos: cifras, lenguajes, insignias, separador y cabecera de sección.',
      comando: `${base} --recetas stats,lenguajes,insignias,separador,cabecera`,
    },
    {
      id: 'portada', titulo: 'Portada', requiereMotor: true,
      descripcion: 'PNG, WebP o JPEG con nombre, propósito y cifras, rasterizado por el motor.',
      comando: `${base} --recetas hero --formato png`,
    },
    {
      id: 'animacion', titulo: 'Animación', requiereMotor: true,
      descripcion: 'GIF, APNG o SVG animado. Dentro de un README de GitHub sigue sin verificar.',
      comando: `${base} --recetas animacion --anim gif --duracion 2.4`,
    },
    {
      id: 'propio', titulo: 'Tarjeta o imagen propia', requiereMotor: true,
      descripcion: 'Tu plantilla HTML (de tu modelo o diseño) renderizada por el motor con el ancho y alto que pidas.',
      comando: `${base} --recetas personalizado --html mi-plantilla.html --ancho 1200 --alto auto`,
    },
  ];
  return {
    disponible,
    motor: motor ? { nombre: motor.nombre, version: motor.version, via: motor.via || null, animacion: !!motor.animacion } : null,
    intentos,
    sugerencias,
    aviso: disponible
      ? 'Las recetas con motor solo se generan con permiso expreso y se registran como activos generados.'
      : 'No se detectó Minasuki Render. Indica --motor <ruta|paquete> o define SORENA_MOTOR; las tarjetas SVG nativas no necesitan motor.',
  };
}
