// Mensajes de Gestión. En la dirección viaja solo el código: nadie puede armar un enlace que muestre un texto inventado.
export const ERRORES: Record<string, string> = {
  examen: "No se guardó: ese link no es de Google Forms. Copialo de nuevo desde el formulario.",
  datos: "No se guardó. Completá el título y, según el caso, el texto o la fecha.",
  fin: "No se guardó: el evento tiene que terminar después de empezar. Revisá la fecha y la hora de “Termina”.",
  repetir: "No se guardó: revisá cuándo se repite. Tiene que haber al menos dos fechas distintas.",
  falta: "Ese contenido ya no existe. Puede que otra persona lo haya eliminado.",
};
export const esConfirmacion = (texto: unknown): texto is string => typeof texto === "string" && /^(Guardado|Guardado en \d{1,2} fechas|Cambios guardados|Recuperado|Eliminado|Eliminados: \d{1,3})$/.test(texto);
