"use client";
import { useState } from "react";
import { useAccion } from "@/app/admin/buffet/usarAccion";
import { Aviso } from "@/app/ui/Mensajes";
import { MAX_CODIGOS } from "@/lib/examen.mjs";
import { crearCodigos, marcarMandado } from "./actions";

export function Crear({ examen }: { examen: string }) {
  const { guardando, error, hacer } = useAccion();
  return <form className="codigos-crear" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); hacer(() => crearCodigos(examen, Number(f.get("cuantos")))); }}>
    <label htmlFor="codigos-cuantos">¿Cuántos códigos?</label>
    <input id="codigos-cuantos" name="cuantos" type="number" inputMode="numeric" min={1} max={MAX_CODIGOS} defaultValue={10} required />
    <button className="btn" disabled={guardando}>{guardando ? "Creando…" : "Crear"}</button>
    {error && <Aviso tono="error">{error}</Aviso>}</form>;
}

// En el celular abre el menú de compartir, con WhatsApp. En la computadora copia el mensaje.
export function Mandar({ id, codigo, examen, mandado }: { id: string; codigo: string; examen: string; mandado: boolean }) {
  const [copiado, setCopiado] = useState(false), { hacer } = useAccion();
  const mandar = async () => {
    const text = `Tu código para el examen “${examen}” es ${codigo}. Entrá acá: ${location.origin}/examen#${codigo}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setCopiado(true); } }
    catch { return; /* cerró el cuadro de compartir */ }
    hacer(() => marcarMandado(id));
  };
  return <button type="button" className={`btn chico${mandado ? " linea" : ""}`} onClick={mandar} aria-label={`Mandar el código ${codigo}`}><span role="status">{copiado ? "Copiado" : "Mandar"}</span></button>;
}
