import type { ReactNode } from "react";

// Día en grande con su detalle al lado. Lo comparten los anuncios y el calendario.
export default function Fecha({ dia, children }: { dia: number; children: ReactNode }) {
  return <p className="fecha"><b>{dia}</b><span>{children}</span></p>;
}
