import type { ReactNode } from "react";
import Puerta from "./Puerta";

// Pantalla de ingreso compartida por líderes y gestión.
export default function Acceso({ titulo, bajada, cerrada = false, children }: { titulo: string; bajada?: string; cerrada?: boolean; children?: ReactNode }) {
  return <section className="acceso">
    <div className="acceso-puerta"><Puerta luz={!cerrada} /></div>
    <div className="acceso-panel"><h1>{titulo}</h1>{bajada && <p className="suave">{bajada}</p>}{children}</div>
  </section>;
}
