import { pesos } from "@/lib/buffet.mjs";

// Sirve para cobrar y para devolver (monto negativo). En los dos casos se elige el medio, para que las cuentas cierren.
export default function Cobrar({ nombre, monto, alCobrar, alVolver }: { nombre: string; monto: number; alCobrar: (medio: "paidCash" | "paidTransfer") => void; alVolver: () => void }) {
  return <div className="cobro">
    <h2>{monto < 0 ? "Devolver" : "Cobrar"} a {nombre}</h2>
    <p className="cobro-monto">{pesos(Math.abs(monto))}</p>
    <div className="cobro-botones">
      <button type="button" className="btn" onClick={() => alCobrar("paidCash")}>Efectivo</button>
      <button type="button" className="btn" onClick={() => alCobrar("paidTransfer")}>Transferencia</button>
      <button type="button" className="btn linea" onClick={alVolver}>Volver</button></div>
  </div>;
}
