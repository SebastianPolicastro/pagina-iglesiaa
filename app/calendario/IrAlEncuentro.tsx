"use client";
import { useEffect } from "react";

// Al llegar con un enlace a un encuentro, el navegador se ubica antes de que la lista termine de cargar. Acá se corrige cuando ya está.
export default function IrAlEncuentro() {
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    const cuadro = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    return () => cancelAnimationFrame(cuadro);
  }, []);
  return null;
}
