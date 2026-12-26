"use client";
import { useState } from "react";
import { billetes, pesos, precioSchema } from "@/lib/buffet.mjs";

// Cobro con cálculo del vuelto. Escribir con cuánto paga es opcional: sirve para no hacer la cuenta de memoria.
export default function Cobrar({ nombre, monto, guardando, alCobrar, alVolver }: { nombre: string; monto: number; guardando: boolean; alCobrar: (medio: "paidCash" | "paidTransfer") => void; alVolver: () => void }) {
  const [con, setCon] = useState("");
  const r = precioSchema.safeParse(con), entrega = con.trim() ? (r.success ? r.data : null) : undefined;
  const vuelto = entrega == null ? 0 : entrega - monto;
  return <div className="cobro">
    <h2>Cobrar a {nombre}</h2>
    <p className="cobro-monto">{pesos(monto)}</p>
    <div className="campo"><label htmlFor="cobro-con">¿Con cuánto paga? (opcional)</label>
      <input id="cobro-con" value={con} onChange={e => setCon(e.target.value)} inputMode="numeric" maxLength={12} autoComplete="off" />
      <div className="cobro-billetes" role="group" aria-label="Montos rápidos">{billetes(monto).map(b => <button key={b} type="button" aria-pressed={entrega === b} onClick={() => setCon(String(b))}>{pesos(b)}</button>)}</div></div>
    <p className="cobro-vuelto" role="status">{entrega === undefined ? "" : entrega === null ? "Escribí el monto sin centavos." : vuelto < 0 ? `Faltan ${pesos(-vuelto)}` : vuelto ? <>Vuelto: <b>{pesos(vuelto)}</b></> : "Paga justo."}</p>
    <div className="cobro-botones">
      <button type="button" className="btn" disabled={guardando || entrega === null || vuelto < 0} onClick={() => alCobrar("paidCash")}>Efectivo</button>
      <button type="button" className="btn" disabled={guardando} onClick={() => alCobrar("paidTransfer")}>Transferencia</button>
      <button type="button" className="btn linea" onClick={alVolver}>Volver</button></div>
  </div>;
}
