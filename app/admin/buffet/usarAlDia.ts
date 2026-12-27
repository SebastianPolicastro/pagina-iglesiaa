"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Dia } from "./tipos";

const CADA = 3_000, SIN_USO = 20 * 60_000;

// Trae los pedidos que cargan los demás. Pide solo los datos: si se recargara la página, con mala señal se perdería el pedido a medio cargar.
// Se detiene si nadie usa la pantalla ni llegan cambios, y lo avisa, para no dejar la base despierta toda la noche.
export function useAlDia(inicial: Dia) {
  const router = useRouter();
  const [traido, setTraido] = useState<Dia>(), [aviso, setAviso] = useState<"" | "red" | "sesion" | "pausa">("");
  const dia = traido?.id === inicial.id && traido.rev > inicial.rev ? traido : inicial, tengo = useRef(dia.rev);
  useEffect(() => { tengo.current = dia.rev; }, [dia.rev]);
  useEffect(() => {
    let ultimo = Date.now(), pidiendo = false, vivo = true, fallas = 0;
    // Al volver a la pantalla se pide todo; el resto del tiempo, solo si cambió algo.
    const pedir = async (todo = false) => {
      if (pidiendo || document.hidden) return;
      pidiendo = true;
      try {
        const r = await fetch(`/admin/buffet/datos${todo ? "" : `?dia=${inicial.id}&rev=${tengo.current}`}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (!vivo) return;
        if (r.status === 401) { setAviso("sesion"); return; }
        if (!r.ok) throw new Error(String(r.status));
        const dia: Dia | null | undefined = r.status === 204 ? undefined : await r.json();
        if (!vivo) return;
        fallas = 0; setAviso("");
        if (dia === undefined) return;
        ultimo = Date.now();   // en la cocina se mira sin tocar: mientras lleguen pedidos, sigue
        // Una respuesta demorada nunca tapa a una más nueva.
        if (dia?.id === inicial.id) setTraido(t => t && t.id === dia.id && t.rev > dia.rev ? t : dia); else router.refresh();   // otra persona lo cerró
      } catch { if (vivo && ++fallas > 1) setAviso("red"); }
      finally { pidiendo = false; }
    };
    const uso = () => { const dormida = Date.now() - ultimo > SIN_USO; ultimo = Date.now(); if (dormida) void pedir(true); };
    const volver = () => { if (!document.hidden) { ultimo = Date.now(); void pedir(true); } };
    const reloj = setInterval(() => { if (Date.now() - ultimo < SIN_USO) void pedir(); else setAviso("pausa"); }, CADA);
    addEventListener("pointerdown", uso); addEventListener("online", volver); document.addEventListener("visibilitychange", volver);
    return () => { vivo = false; clearInterval(reloj); removeEventListener("pointerdown", uso); removeEventListener("online", volver); document.removeEventListener("visibilitychange", volver); };
  }, [inicial.id, router]);
  return { dia, aviso };
}
