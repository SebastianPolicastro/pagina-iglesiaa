"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Dia } from "./tipos";

const CADA = 10_000, SIN_USO = 20 * 60_000;

// Trae los pedidos que cargan los demás. Pide solo los datos: si se recargara la página, con mala señal se perdería el pedido a medio cargar.
// Se detiene si nadie usa la pantalla, para no dejar la base despierta toda la noche.
export function useAlDia(inicial: Dia) {
  const router = useRouter();
  const [traido, setTraido] = useState<Dia>(), [aviso, setAviso] = useState<"" | "red" | "sesion">("");
  useEffect(() => {
    let ultimo = Date.now(), pidiendo = false, vivo = true;
    const pedir = async () => {
      if (pidiendo || document.hidden) return;
      pidiendo = true;
      try {
        const r = await fetch("/admin/buffet/datos", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (!vivo) return;
        if (r.status === 401) { setAviso("sesion"); return; }
        if (!r.ok) throw new Error(String(r.status));
        const dia: Dia | null = await r.json();
        if (!vivo) return;
        setAviso("");
        if (dia?.id === inicial.id) setTraido(dia); else router.refresh();   // otra persona lo cerró
      } catch { if (vivo) setAviso("red"); }
      finally { pidiendo = false; }
    };
    const uso = () => { const dormida = Date.now() - ultimo > SIN_USO; ultimo = Date.now(); if (dormida) void pedir(); };
    const volver = () => { if (!document.hidden) { ultimo = Date.now(); void pedir(); } };
    const reloj = setInterval(() => { if (Date.now() - ultimo < SIN_USO) void pedir(); }, CADA);
    addEventListener("pointerdown", uso); addEventListener("online", volver); document.addEventListener("visibilitychange", volver);
    return () => { vivo = false; clearInterval(reloj); removeEventListener("pointerdown", uso); removeEventListener("online", volver); document.removeEventListener("visibilitychange", volver); };
  }, [inicial.id, router]);
  return { dia: traido && traido.al > inicial.al ? traido : inicial, aviso };
}
