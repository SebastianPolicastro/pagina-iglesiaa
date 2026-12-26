"use client";
import { useEffect, useRef, type ReactNode } from "react";

export default function Dialogo({ abierto, alCerrar, titulo, className = "", children }: { abierto: boolean; alCerrar: () => void; titulo: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (abierto && !d.open) d.showModal(); else if (!abierto && d.open) d.close();
  }, [abierto]);
  return <dialog ref={ref} className={`dialogo ${className}`} aria-label={titulo} onClose={alCerrar}>{children}</dialog>;
}
