import type { ReactNode } from "react";

// Apertura de las páginas interiores. `antes` va arriba del título; `children`, en la segunda columna.
export default function Encabezado({ titulo, bajada, antes, pie, className = "", children }: { titulo: string; bajada?: string; antes?: ReactNode; pie?: ReactNode; className?: string; children?: ReactNode }) {
  return <div className={`encabezado ${className}`}><div className="in">
    <div className="encabezado-texto">{antes}<h1>{titulo}</h1>{bajada && <p className="bajada">{bajada}</p>}{pie}</div>
    {children}
  </div></div>;
}
