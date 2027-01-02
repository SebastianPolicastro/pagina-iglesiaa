"use client";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useAccion } from "@/app/admin/buffet/usarAccion";
import Acceso from "@/app/ui/Acceso";
import { Aviso } from "@/app/ui/Mensajes";
import { limpiarCodigo } from "@/lib/examen.mjs";
import { entrar } from "./actions";

// El código puede venir en el enlace, después del "#": el navegador no lo manda al servidor, así que no queda en registros ni estadísticas.
const alCambiar = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
const useEnlace = () => limpiarCodigo(useSyncExternalStore(alCambiar, () => location.hash, () => ""));

export default function Entrar() {
  const enlace = useEnlace(), [escrito, setEscrito] = useState<string | null>(null), { guardando, error, hacer } = useAccion();
  const enviar = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    hacer(() => entrar(String(f.get("nombre")), String(f.get("codigo"))), bien => { if (bien) { history.replaceState(null, "", "/examen"); location.reload(); } });
  };
  return <form className="formulario" onSubmit={enviar}>
    {error && <Aviso tono="error">{error}</Aviso>}
    <div className="campo"><label htmlFor="examen-nombre">Nombre y apellido</label><input id="examen-nombre" name="nombre" maxLength={80} autoComplete="name" autoCapitalize="words" required /></div>
    <div className="campo"><label htmlFor="examen-codigo">Código</label><input id="examen-codigo" className="examen-codigo" name="codigo" value={escrito ?? enlace} onChange={e => setEscrito(e.target.value)} maxLength={12} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} required /></div>
    <button className="btn" disabled={guardando}>{guardando ? "Entrando…" : "Entrar"}</button></form>;
}
// En un teléfono donde ya rindió otra persona, un enlace con otro código abre la entrada y no el examen anterior.
export function OtroCodigo({ actual, children }: { actual: string; children: ReactNode }) {
  const enlace = useEnlace();
  return enlace && enlace !== actual ? <Acceso titulo="Examen" bajada="El código te lo da quien te toma el examen."><Entrar /></Acceso> : children;
}
