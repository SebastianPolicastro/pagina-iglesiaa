import type { ReactNode } from "react";
import Icono from "./Icono";

export const ESPERA = "Hubo demasiados intentos. Esperá 15 minutos y probá de nuevo.";

export function Aviso({ tono, id, children }: { tono: "listo" | "error"; id?: string; children: ReactNode }) {
  return <p id={id} className={`aviso ${tono}`} role={tono === "error" ? "alert" : "status"}>
    <Icono nombre={tono === "error" ? "alerta" : "listo"} /><span>{children}</span></p>;
}

export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return <div className="vacio"><p className="vacio-titulo">{titulo}</p>{children}</div>;
}

export function Cargando({ titulo }: { titulo: string }) {
  return <div className="in seccion" role="status"><span className="oculto">Cargando {titulo}…</span>
    {[0, 1, 2].map(i => <div className="esqueleto" key={i} aria-hidden="true"><i /><i /></div>)}</div>;
}
