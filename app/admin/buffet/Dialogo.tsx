"use client";
import { useEffect, useRef, type ReactNode } from "react";

export default function Dialogo({ abierto, alCerrar, titulo, className = "", escribir = false, children }: { abierto: boolean; alCerrar: () => void; titulo: string; className?: string; escribir?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    // Salvo que haya que escribir enseguida, el foco va al cuadro: así no salta el teclado del celular
    if (abierto && !d.open) { d.showModal(); if (!escribir) d.focus(); } else if (!abierto && d.open) d.close();
  }, [abierto, escribir]);
  return <dialog ref={ref} tabIndex={-1} className={`dialogo ${className}`} aria-label={titulo} onClose={alCerrar}>{children}</dialog>;
}
