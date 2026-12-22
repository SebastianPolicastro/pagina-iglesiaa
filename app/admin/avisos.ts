// Mensajes de Gestión. En la dirección viaja solo el código: nadie puede armar un enlace que muestre un texto inventado.
export const ERRORES: Record<string, string> = {
  examen: "Ese link no es de Google Forms.",
  datos: "No se guardó. Revisá los datos: el título y el texto no pueden quedar en blanco.",
  falta: "Ese contenido ya no existe. Puede que otra persona lo haya eliminado.",
};
export const esConfirmacion = (texto: unknown): texto is string => typeof texto === "string" && /^(Guardado|Cambios guardados|Eliminado|Eliminados: \d{1,3})$/.test(texto);
