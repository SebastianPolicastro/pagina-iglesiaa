"use client";
import { useSyncExternalStore } from "react";
import { entrarComoAyudante } from "@/app/admin/buffet/actions";
import { useAccion } from "@/app/admin/buffet/usarAccion";
import { Aviso } from "@/app/ui/Mensajes";

const alCambiar = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
export default function Entrar() {
  const codigo = useSyncExternalStore(alCambiar, () => location.hash.slice(1), () => "");
  const { guardando, error, hacer } = useAccion();
  return <div className="formulario">
    {error && <Aviso tono="error">{error}</Aviso>}
    {codigo ? <button className="btn" disabled={guardando} onClick={() => hacer(() => entrarComoAyudante(codigo), bien => { if (bien) location.replace("/buffet"); })}>{guardando ? "Entrando…" : "Entrar al buffet"}</button>
      : <p>Para entrar, escaneá el código que te muestra quien está a cargo del buffet.</p>}
  </div>;
}
