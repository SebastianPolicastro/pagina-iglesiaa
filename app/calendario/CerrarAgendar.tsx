"use client";
import { useEffect } from "react";

// Las opciones de "Agendar" se cierran al tocar afuera o con Escape. Sin JavaScript se cierran tocando otra vez el ícono.
export default function CerrarAgendar() {
  useEffect(() => {
    const abiertos = () => document.querySelectorAll<HTMLDetailsElement>(".agendar[open]");
    const tocar = (e: MouseEvent) => abiertos().forEach(d => { if (!d.contains(e.target as Node)) d.open = false; });
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") abiertos().forEach(d => { const adentro = d.contains(document.activeElement); d.open = false; if (adentro) d.querySelector("summary")?.focus(); }); };
    document.addEventListener("click", tocar);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("click", tocar); document.removeEventListener("keydown", tecla); };
  }, []);
  return null;
}
