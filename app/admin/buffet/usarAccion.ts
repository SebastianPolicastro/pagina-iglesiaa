"use client";
import { useState, useTransition } from "react";
import type { Resultado } from "./actions";

// Ejecuta una acción del buffet y guarda el error para mostrarlo. Sin señal, avisa y no se pierde lo cargado.
// `anticipar` muestra el resultado al instante; si la acción falla, React vuelve solo a lo que había.
export function useAccion() {
  const [guardando, empezar] = useTransition();
  const [error, setError] = useState("");
  const hacer = (accion: () => Promise<Resultado>, alTerminar?: (bien: boolean) => void, anticipar?: () => void) => {
    setError("");
    empezar(async () => {
      anticipar?.();
      let r: Resultado;
      try { r = await accion(); } catch { r = { error: "No se guardó. Revisá la conexión y probá de nuevo. Si sigue igual, recargá la página." }; }
      empezar(() => { if (r.error) setError(r.error); alTerminar?.(!r.error); });
    });
  };
  return { guardando, error, hacer, limpiar: () => setError("") };
}
