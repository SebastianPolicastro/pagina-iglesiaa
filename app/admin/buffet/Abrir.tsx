"use client";
import { Aviso, Vacio } from "@/app/ui/Mensajes";
import { abrirBuffet, reabrirBuffet } from "./actions";
import { useAccion } from "./usarAccion";

// `deHoy`: el que se cerró hoy mismo, por si fue sin querer.
export default function Abrir({ hayMenu, deHoy }: { hayMenu: boolean; deHoy: string | null }) {
  const { guardando, error, hacer } = useAccion();
  return <Vacio titulo="El buffet está cerrado.">
    {error && <Aviso tono="error">{error}</Aviso>}
    <div className="acciones">
      {deHoy && <button className="btn" disabled={guardando} onClick={() => hacer(() => reabrirBuffet(deHoy))}>Seguir con el de hoy</button>}
      {hayMenu && <button className={`btn${deHoy ? " linea" : ""}`} disabled={guardando} onClick={() => hacer(() => abrirBuffet(true))}>{deHoy ? "Abrir otro con las mismas comidas" : "Abrir con las comidas de la última vez"}</button>}
      <button className={`btn${hayMenu ? " linea" : ""}`} disabled={guardando} onClick={() => hacer(() => abrirBuffet(false))}>{hayMenu ? "Empezar de cero" : "Abrir el buffet"}</button>
    </div>
  </Vacio>;
}
