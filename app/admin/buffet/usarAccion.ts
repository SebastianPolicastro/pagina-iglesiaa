"use client";
import { useState, useTransition } from "react";
import type { Resultado } from "./actions";

// Ejecuta una acción del buffet y guarda el error para mostrarlo. Sin señal, avisa y no se pierde lo cargado.
export function useAccion() {
  const [guardando, empezar] = useTransition();
  const [error, setError] = useState("");
  const hacer = (accion: () => Promise<Resultado>, alTerminar?: () => void) => {
    setError("");
    empezar(async () => {
      let r: Resultado;
      try { r = await accion(); } catch { r = { error: "No se guardó. Revisá la conexión y probá de nuevo." }; }
      empezar(() => { if (r.error) setError(r.error); else alTerminar?.(); });
    });
  };
  return { guardando, error, hacer, limpiar: () => setError("") };
}
