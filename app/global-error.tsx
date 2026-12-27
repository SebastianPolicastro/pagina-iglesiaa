"use client";
import "./globals.css";
import ErrorPagina from "./error";

// Solo aparece si falla la estructura misma del sitio, sin barra ni pie. Las letras propias no llegan hasta acá: se usan las del teléfono.
const letras = { "--fuente-titulos": "system-ui", "--fuente-textos": "system-ui" } as React.CSSProperties;

export default function ErrorGeneral(props: { error: unknown; retry: () => void }) {
  return <html lang="es-AR" style={letras}><body><title>No pudimos cargar el sitio | Una Puerta a la Esperanza</title><main><ErrorPagina {...props} /></main></body></html>;
}
