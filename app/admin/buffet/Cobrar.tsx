import { pesos } from "@/lib/buffet.mjs";

export default function Cobrar({ nombre, monto, guardando, alCobrar, alVolver }: { nombre: string; monto: number; guardando: boolean; alCobrar: (medio: "paidCash" | "paidTransfer") => void; alVolver: () => void }) {
  return <div className="cobro">
    <h2>Cobrar a {nombre}</h2>
    <p className="cobro-monto">{pesos(monto)}</p>
    <div className="cobro-botones">
      <button type="button" className="btn" disabled={guardando} onClick={() => alCobrar("paidCash")}>Efectivo</button>
      <button type="button" className="btn" disabled={guardando} onClick={() => alCobrar("paidTransfer")}>Transferencia</button>
      <button type="button" className="btn linea" onClick={alVolver}>Volver</button></div>
  </div>;
}
