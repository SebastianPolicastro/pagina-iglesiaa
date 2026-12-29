import type { ReactNode } from "react";

// Un versículo, siempre con su cita. Los textos son de la Reina-Valera 1909, con la ortografía de hoy. Con `cierre`, va centrado al final de la página.
export default function Cita({ de, cierre = false, children }: { de: string; cierre?: boolean; children: ReactNode }) {
  return <blockquote className={cierre ? "cita cierre" : "cita"}><p>{children}</p><footer>{de}</footer></blockquote>;
}
