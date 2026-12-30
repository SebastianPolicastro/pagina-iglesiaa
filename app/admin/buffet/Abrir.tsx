"use client";
import { Aviso, Vacio } from "@/app/ui/Mensajes";
import { abrirBuffet, reabrirBuffet } from "./actions";
import { useAccion } from "./usarAccion";

// `reciente`: el que se cerró hace unas horas, por si fue sin querer.
export default function Abrir({ hayMenu, reciente }: { hayMenu: boolean; reciente: string | null }) {
  const { guardando, error, hacer } = useAccion();
  return <Vacio titulo="El buffet está cerrado.">
    {error && <Aviso tono="error">{error}</Aviso>}
    <div className="acciones">
      {reciente && <button className="btn" disabled={guardando} onClick={() => hacer(() => reabrirBuffet(reciente))}>Seguir con el que cerraste</button>}
      {hayMenu && <button className={`btn${reciente ? " linea" : ""}`} disabled={guardando} onClick={() => hacer(() => abrirBuffet(true))}>{reciente ? "Abrir otro con las mismas comidas" : "Abrir con las comidas de la última vez"}</button>}
      <button className={`btn${hayMenu ? " linea" : ""}`} disabled={guardando} onClick={() => hacer(() => abrirBuffet(false))}>{hayMenu ? "Empezar de cero" : "Abrir el buffet"}</button>
    </div>
  </Vacio>;
}
